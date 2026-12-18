import { Prisma } from '@prisma/client';
import { effectiveContentStatus, readWsSections } from '../attempts/attempts.schemas.js';
import { z } from 'zod';
import type { prisma } from '../../lib/prisma.js';

const oneDay = 86_400_000;

type ProgressRow = {
  today: string;
  nextDayAt: Date;
  goal: { overall: number | null; listening: number | null; reading: number | null; writing: number | null; speaking: number | null; dailySessions: number } | null;
  todaySessions: number;
  todayGoalSessions: number;
  checkinDates: string[];
  flashcards: { sessions: number; reviewedWords: number; forgottenWords: number };
};

export function summarizeCheckInDays(today: string, dates: string[]) {
  const checkins = new Set(dates.filter(date => date <= today));
  const end = Date.parse(`${today}T00:00:00Z`);
  const monday = end - ((new Date(end).getUTCDay() + 6) % 7) * oneDay;
  const checkInDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday + index * oneDay).toISOString().slice(0, 10);
    return { date, checkedIn: checkins.has(date) };
  });
  let longest = 0;
  let run = 0;
  let previous = -Infinity;
  for (const date of [...checkins].sort()) {
    const time = Date.parse(`${date}T00:00:00Z`);
    run = time - previous === oneDay ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = time;
  }
  return {
    checkedInToday: checkins.has(today),
    currentStreak: end - previous <= oneDay ? run : 0,
    longestStreak: longest,
    checkInDays,
  };
}

// Lượt cũ thiếu mode vẫn có thể xác định phạm vi qua loại lượt và khóa phần.
const fullSkillScope = Prisma.sql`a.attempt_type IN ('FULL_EXAM','FULL_SKILL')
  AND sa.section_id IS NULL AND sa.question_group_id IS NULL`;
const fullTestForGoal = Prisma.sql`${fullSkillScope} AND sa.mode IS DISTINCT FROM 'PRACTICE'`;

export async function readLearningProgress(db: typeof prisma, userId: string) {
  const [row] = await db.$queryRaw<ProgressRow[]>`WITH calendar AS (
      SELECT statement_timestamp() AS measured_at, (statement_timestamp() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS today
    ), today_activities AS (
      SELECT 1 FROM public.learning_activities, calendar
      WHERE user_id=${userId}::uuid AND activity_type='FLASHCARD' AND activity_date=today AND completed_at <= measured_at
      UNION ALL
      SELECT 1 FROM public.attempts, calendar
      WHERE user_id=${userId}::uuid AND status='COMPLETED' AND completed_at <= measured_at
        AND completed_at >= (today::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
    ), today_goal_attempts AS (
      SELECT a.id FROM public.attempts a CROSS JOIN calendar
      WHERE a.user_id=${userId}::uuid AND a.status='COMPLETED' AND a.completed_at <= measured_at
        AND a.completed_at >= (today::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
        AND EXISTS (
          SELECT 1 FROM public.skill_attempts sa
          WHERE sa.attempt_id=a.id AND sa.status='COMPLETED'
            AND sa.completed_at <= measured_at AND ${fullTestForGoal}
        )
    ), flashcards AS (
      SELECT id, completed_at FROM public.flashcard_sessions, calendar
      WHERE user_id=${userId}::uuid AND completed_at <= measured_at
    ), latest_reviews AS (
      SELECT DISTINCT ON (i.vocabulary_id) i.vocabulary_id,i.self_rating
      FROM flashcards f JOIN public.flashcard_session_items i ON i.session_id=f.id
      WHERE i.is_reviewed AND i.self_rating IS NOT NULL
      ORDER BY i.vocabulary_id,coalesce(i.reviewed_at, f.completed_at) DESC,f.completed_at DESC,f.id DESC
    ) SELECT today::text AS today, ((today + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh') AS "nextDayAt",
      (SELECT jsonb_build_object('overall',overall_target,'listening',listening_target,'reading',reading_target,
        'writing',writing_target,'speaking',speaking_target,'dailySessions',daily_session_target)
        FROM public.study_goals WHERE user_id=${userId}::uuid AND effective_from <= measured_at
        ORDER BY effective_from DESC,id DESC LIMIT 1) AS goal,
      (SELECT count(*)::int FROM today_activities) AS "todaySessions",
      (SELECT count(*)::int FROM today_goal_attempts) AS "todayGoalSessions",
      coalesce((SELECT jsonb_agg(checkin_date::text) FROM public.learner_checkins
        WHERE user_id=${userId}::uuid AND checkin_date <= today),'[]') AS "checkinDates",
      (SELECT jsonb_build_object('sessions',(SELECT count(*) FROM flashcards),'reviewedWords',count(*),
        'forgottenWords',count(*) FILTER (WHERE self_rating='NOT_REMEMBERED')) FROM latest_reviews) AS flashcards
      FROM calendar`;
  return { today: row.today, nextDayAt: row.nextDayAt, goal: row.goal, flashcards: row.flashcards,
    todaySessions: row.todaySessions, todayGoalSessions: row.todayGoalSessions,
    ...summarizeCheckInDays(row.today, row.checkinDates) };
}

export const historyQuery = z.object({
  kind: z.enum(['all', 'band', 'practice', 'recent']).default('all'),
  group: z.enum(['LR', 'WS']).optional(),
  skill: z.enum(['LISTENING', 'READING', 'WRITING', 'SPEAKING']).optional(),
  before: z.string().uuid().optional(),
  limit: z.string().regex(/^[0-9]{1,2}$/).transform(Number).pipe(z.number().int().min(1).max(25)).optional(),
}).strict();

export const dashboardQuery = z.object({ days: z.enum(['7', '30']).default('7').transform(Number) }).strict();
export const activityCalendarQuery = z.object({
  year: z.string().regex(/^(19|20|21)\d{2}$/).transform(Number).optional(),
}).strict();

type ActivityCalendarRow = {
  startDate: string;
  endDate: string;
  years: number[];
  days: { date: string; practice: number; flashcards: number }[];
};

export async function readLearnerActivityCalendar(db: typeof prisma, userId: string, year?: number) {
  const selectedYear = year ?? null;
  const [row] = await db.$queryRaw<ActivityCalendarRow[]>`WITH calendar AS (
      SELECT statement_timestamp() AS measured_at,
        (statement_timestamp() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS today
    ), bounds AS (
      SELECT *, coalesce(make_date(${selectedYear}::int, 1, 1), today - 364) AS first_day,
        least(make_date(${selectedYear}::int, 12, 31), today) AS last_day FROM calendar
    ), activity_dates AS (
      SELECT (a.completed_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day, 'practice' AS kind
      FROM public.attempts a CROSS JOIN calendar
      WHERE a.user_id=${userId}::uuid AND a.status='COMPLETED' AND a.completed_at <= measured_at
      UNION ALL
      SELECT la.activity_date AS day, 'flashcards' AS kind FROM public.learning_activities la CROSS JOIN calendar
      WHERE la.user_id=${userId}::uuid AND la.activity_type='FLASHCARD' AND la.completed_at <= measured_at
    ), available_years AS (
      SELECT extract(year FROM today)::int AS year FROM calendar
      UNION
      SELECT extract(year FROM day)::int FROM activity_dates
    ), daily AS (
      SELECT day AS date, count(*) FILTER (WHERE kind='practice')::int AS practice,
        count(*) FILTER (WHERE kind='flashcards')::int AS flashcards
      FROM activity_dates CROSS JOIN bounds WHERE day BETWEEN first_day AND last_day GROUP BY day
    ) SELECT first_day::text AS "startDate", last_day::text AS "endDate",
      (SELECT jsonb_agg(year ORDER BY year DESC) FROM available_years WHERE year BETWEEN 1900 AND 2199) AS years,
      coalesce((SELECT jsonb_agg(to_jsonb(d) ORDER BY d.date) FROM daily d), '[]') AS days
      FROM bounds WHERE first_day <= last_day`;
  return row;
}

const publishedBandAt = Prisma.sql`(SELECT max(rv.published_at)
  FROM public.grading_requests gr JOIN public.grading_reviews rv ON rv.grading_request_id=gr.id
  WHERE gr.skill_attempt_id=sa.id AND gr.status='COMPLETED' AND rv.status='PUBLISHED'
    AND rv.published_at <= statement_timestamp())`;

// Lượt W/S chọn một phần cũng được lưu là FULL_SKILL. Lượt cũ có thể chưa có wsSections.
const wholeBandScope = Prisma.sql`(${fullSkillScope} AND (
  a.selected_scope->'wsSections' IS NULL OR sk.skill NOT IN ('WRITING','SPEAKING')
  OR a.selected_scope->'wsSections' @> CASE WHEN sk.skill='WRITING' THEN '[1,2]'::jsonb ELSE '[1,2,3]'::jsonb END
))`;

// Chỉ lấy band phần cho bài lẻ. bandCounts loại các bài này khỏi thống kê toàn kỹ năng.
const aiBandLateral = Prisma.sql`LEFT JOIN LATERAL (
  SELECT COALESCE((j.retained_band->>'at')::timestamptz, j.updated_at) AS at,
    score.value::float8 AS band
  FROM public.ai_feedback_jobs j
  CROSS JOIN LATERAL (SELECT COALESCE(j.details->'result', j.retained_band) AS result) saved
  CROSS JOIN LATERAL (SELECT CASE WHEN ${wholeBandScope} THEN saved.result->'overallBand'
    WHEN jsonb_array_length(saved.result->'groups')=1
      AND (a.selected_scope->'wsSections' IS NULL
        OR a.selected_scope->'wsSections' = jsonb_build_array(saved.result->'groups'->0->'sectionNumber'))
    THEN saved.result->'groups'->0->'band' END AS value) score
  WHERE j.skill_attempt_id=sa.id AND j.exam_skill_id=sa.exam_skill_id AND j.status IN ('COMPLETED','EXPIRED')
    AND j.mode IN ('WRITING_TEXT','SPEAKING_TRANSCRIPT','SPEAKING_AUDIO')
    AND jsonb_typeof(score.value)='number'
  ORDER BY (j.status='COMPLETED') DESC, COALESCE((j.retained_band->>'at')::timestamptz, j.updated_at) DESC LIMIT 1
) ai ON sk.skill IN ('WRITING','SPEAKING')`;
// Một band cho mỗi bài W/S: Giáo viên đã công bố (nếu có band) hoặc AI. L/R dùng band đã lưu.
const wsBand = Prisma.sql`CASE WHEN sk.skill IN ('LISTENING','READING') OR pub.at IS NOT NULL
  THEN sa.band_score::float8 ELSE ai.band END`;
const wsBandAt = Prisma.sql`CASE WHEN sk.skill IN ('LISTENING','READING') THEN sa.completed_at ELSE coalesce(pub.at, ai.at) END`;
// Thống kê band chỉ nhận lượt Thi thật đủ phạm vi. Lịch sử vẫn giữ điểm Practice.
const bandCounts = Prisma.sql`(sa.mode = 'REAL' AND ${wholeBandScope}
  AND (sk.skill IN ('WRITING','SPEAKING') OR sa.total_questions = 40))`;

type DashboardRow = {
  practice: number;
  flashcards: number;
  reviewedWords: number;
  days: { date: string; practice: number; flashcards: number }[];
  skills: Record<string, number>;
  latestBands: Record<string, { band: number; date: string }>;
  bandHistory: Record<string, { recent: number[]; count: number; total: number }>;
};

export type SkillBandAverage = { average: number; count: number; latest: number; previous: number | null };

// Hai điểm gần nhất xếp theo thời điểm có kết quả. Tổng và số bài bao gồm cả lịch sử hợp lệ.
export function summarizeBands(bands: number[], totals?: { count: number; total: number }): SkillBandAverage | null {
  const valid = bands.filter(band => Number.isFinite(band) && band >= 0 && band <= 9);
  if (!valid.length) return null;
  const count = totals?.count ?? valid.length;
  const sum = totals?.total ?? valid.reduce((total, band) => total + band, 0);
  return {
    average: Math.round((sum / count) * 100) / 100,
    count,
    latest: valid[0],
    previous: valid.length > 1 ? valid[1] : null,
  };
}

const bandSkills = ['LISTENING', 'READING', 'WRITING', 'SPEAKING'] as const;

export function buildBandAverages(history: DashboardRow['bandHistory'] | null | undefined) {
  const result: Partial<Record<(typeof bandSkills)[number], SkillBandAverage>> = {};
  for (const skill of bandSkills) {
    const scores = history?.[skill];
    if (!scores) continue;
    const summary = summarizeBands(scores.recent, scores);
    if (summary) result[skill] = summary;
  }
  return result;
}

export async function readLearnerDashboard(db: typeof prisma, userId: string, days: number) {
  const [row] = await db.$queryRaw<DashboardRow[]>`WITH calendar AS (
      SELECT statement_timestamp() AS measured_at,
        (statement_timestamp() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS today
    ), bounds AS (
      SELECT *, today - (${days}::int - 1) AS first_day FROM calendar
    ), practice AS (
      SELECT a.id, a.exam_id, (a.completed_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day
      FROM public.attempts a CROSS JOIN bounds
      WHERE a.user_id=${userId}::uuid AND a.status='COMPLETED'
        AND a.completed_at BETWEEN (first_day::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh') AND measured_at
    ), flashcards AS (
      SELECT f.id, (f.completed_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day
      FROM public.flashcard_sessions f CROSS JOIN bounds
      WHERE f.user_id=${userId}::uuid
        AND f.completed_at BETWEEN (first_day::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh') AND measured_at
    ), practice_days AS (
      SELECT day, count(*)::int AS total FROM practice GROUP BY day
    ), flashcard_days AS (
      SELECT day, count(*)::int AS total FROM flashcards GROUP BY day
    ), daily AS (
      SELECT (first_day + g.day_offset)::text AS date, coalesce(p.total,0) AS practice, coalesce(f.total,0) AS flashcards
      FROM bounds CROSS JOIN generate_series(0, today - first_day) AS g(day_offset)
      LEFT JOIN practice_days p ON p.day = first_day + g.day_offset
      LEFT JOIN flashcard_days f ON f.day = first_day + g.day_offset
    ), skills AS (
      SELECT sk.skill, count(*)::int AS total
      FROM practice p JOIN public.skill_attempts sa ON sa.attempt_id=p.id
      JOIN public.exam_skills sk ON sk.id=sa.exam_skill_id AND sk.exam_id=p.exam_id
      WHERE sa.status='COMPLETED' AND sa.completed_at <= statement_timestamp()
      GROUP BY sk.skill
    ), ranked_bands AS (
      SELECT sk.skill, score.band, score.scored_at,
        row_number() OVER (PARTITION BY sk.skill ORDER BY score.scored_at DESC, sa.completed_at DESC, sa.id DESC) AS position
      FROM public.attempts a JOIN public.skill_attempts sa ON sa.attempt_id=a.id
      JOIN public.exam_skills sk ON sk.id=sa.exam_skill_id AND sk.exam_id=a.exam_id
      CROSS JOIN bounds
      CROSS JOIN LATERAL (SELECT CASE WHEN sk.skill IN ('WRITING','SPEAKING') THEN ${publishedBandAt} END AS at) pub
      ${aiBandLateral}
      CROSS JOIN LATERAL (SELECT ${wsBandAt} AS scored_at, ${wsBand} AS band) score
      WHERE a.user_id=${userId}::uuid AND a.status='COMPLETED' AND sa.status='COMPLETED'
        AND sa.completed_at <= measured_at AND score.band BETWEEN 0 AND 9 AND ${bandCounts}
        AND score.scored_at <= measured_at
    ), band_history AS (
      SELECT skill, max(scored_at) AS latest_at, max(band) FILTER (WHERE position=1) AS latest,
        jsonb_build_object('count', count(*), 'total', sum(band),
          'recent', jsonb_agg(band ORDER BY position) FILTER (WHERE position<=2)) AS bands
      FROM ranked_bands GROUP BY skill
    ) SELECT (SELECT count(*)::int FROM practice) AS practice,
      (SELECT count(*)::int FROM flashcards) AS flashcards,
      (SELECT count(DISTINCT i.vocabulary_id)::int FROM flashcards f JOIN public.flashcard_session_items i
        ON i.session_id=f.id WHERE i.is_reviewed) AS "reviewedWords",
      (SELECT jsonb_agg(to_jsonb(d) ORDER BY d.date) FROM daily d) AS days,
      coalesce((SELECT jsonb_object_agg(skill, total) FROM skills), '{}') AS skills,
      coalesce((SELECT jsonb_object_agg(skill, jsonb_build_object('band', latest,
        'date', (latest_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text))
        FROM band_history CROSS JOIN bounds WHERE latest_at >= first_day::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'), '{}') AS "latestBands",
      coalesce((SELECT jsonb_object_agg(skill, bands) FROM band_history), '{}') AS "bandHistory"`;
  const { bandHistory, ...dashboard } = row;
  return { ...dashboard, bandAverages: buildBandAverages(bandHistory) };
}

type HistoryRow = { id: string; title: string; completedAt: Date; skill: string; form: string | null;
  scope: string; band: number | null; accuracy: number | null; correct: number | null; total: number | null;
  contentStatus?: string | null; contentExpiresAt?: Date | null; gradingStatus?: string | null;
  bandSource?: string | null; gradingId?: string | null; gradingCancelReason?: string | null; gradingDeadlineAt?: Date | null; published?: boolean | null;
  recordingCount?: number | null; attemptMode?: string | null; selectedScope?: unknown };

const contentStatuses = ['AVAILABLE', 'HELD', 'EXPIRED', 'DELETED'];
const gradingStatuses = ['WAITING_ASSIGNMENT', 'ASSIGNED', 'COMPLETED', 'CANCELLED'];

// Kỹ năng LR giữ nguyên các trường cũ; Writing/Speaking được thêm trường nội dung và trạng thái chấm.
export function shapeResultItem(row: HistoryRow, now: Date = new Date()) {
  const { bandSource, contentStatus, contentExpiresAt, gradingStatus, gradingId, gradingCancelReason, gradingDeadlineAt, published,
    recordingCount, attemptMode, selectedScope, ...base } = row;
  if (row.skill !== 'WRITING' && row.skill !== 'SPEAKING') return base;
  const expiresAt = contentExpiresAt ? new Date(contentExpiresAt) : null;
  const known = contentStatus && contentStatuses.includes(contentStatus) ? contentStatus : null;
  const effective = effectiveContentStatus(known, expiresAt, now);
  const status = gradingStatus && gradingStatuses.includes(gradingStatus) ? gradingStatus : null;
  return {
    ...base,
    contentStatus: effective,
    contentExpiresAt: effective === 'HELD' ? null : expiresAt?.toISOString() ?? null,
    sections: readWsSections(selectedScope),
    grading: {
      id: gradingId ?? null,
      status,
      cancelReason: status === 'CANCELLED' ? gradingCancelReason ?? null : null,
      assignmentDeadlineAt: status && gradingDeadlineAt ? new Date(gradingDeadlineAt).toISOString() : null,
    },
    published: published === true,
    bandSource: base.band === null ? null : bandSource === 'TEACHER' || bandSource === 'AI' ? bandSource : null,
    recordingCount: row.skill === 'SPEAKING' ? Number(recordingCount ?? 0) : 0,
    attemptMode: attemptMode === 'REAL' || attemptMode === 'PRACTICE' ? attemptMode : null,
  };
}

export async function readLearnerResults(db: typeof prisma, userId: string, query: z.infer<typeof historyQuery>) {
  const limit = query.limit ?? 15;
  const groupFilter = query.group === 'LR' ? Prisma.sql`AND sk.skill IN ('LISTENING','READING')`
    : query.group === 'WS' ? Prisma.sql`AND sk.skill IN ('WRITING','SPEAKING')` : Prisma.empty;
  const scoreFilter = query.kind === 'band' ? Prisma.sql`band IS NOT NULL`
    : query.kind === 'practice' ? Prisma.sql`accuracy IS NOT NULL`
    : query.kind === 'recent' ? Prisma.sql`(band IS NOT NULL OR accuracy IS NOT NULL OR skill = 'SPEAKING')`
    // "all" không lọc nhóm (lịch sử ở Hồ sơ): Writing/Speaking hiện cả khi chưa chấm hoặc chưa công bố, như tab WS.
    : query.group ? Prisma.sql`true` : Prisma.sql`(band IS NOT NULL OR accuracy IS NOT NULL OR skill IN ('WRITING','SPEAKING'))`;
  const scoreScope = query.kind === 'all'
    ? Prisma.sql`(${fullSkillScope} OR sk.skill IN ('WRITING','SPEAKING'))`
    : wholeBandScope;
  const rows = await db.$queryRaw<HistoryRow[]>`WITH results AS (
      SELECT sa.id, concat_ws(' · ',es.name,e.title) AS title,sa.completed_at,sk.skill,sk.form,a.attempt_type AS scope,
        CASE WHEN ${scoreScope} THEN CASE WHEN sk.skill IN ('LISTENING','READING') THEN
            CASE WHEN sa.band_score BETWEEN 0 AND 9 THEN sa.band_score::float8 END
          WHEN pub.at IS NOT NULL THEN CASE WHEN pub.band BETWEEN 0 AND 9 THEN pub.band::float8 END
          ELSE ai.band END END AS band,
        CASE WHEN sk.skill IN ('WRITING','SPEAKING') AND ${scoreScope} THEN
          CASE WHEN pub.at IS NOT NULL THEN 'TEACHER' WHEN ai.band IS NOT NULL THEN 'AI' END END AS "bandSource",
        CASE WHEN a.attempt_type IN ('SECTION','QUESTION_GROUP') AND sk.skill IN ('LISTENING','READING')
          AND sa.accuracy BETWEEN 0 AND 100 THEN sa.accuracy::float8 END AS accuracy,
        CASE WHEN sk.skill IN ('LISTENING','READING') THEN sa.correct_count END AS correct,
        CASE WHEN sk.skill IN ('LISTENING','READING') THEN sa.total_questions END AS total,
        sa.content_status AS "contentStatus", sa.content_expires_at AS "contentExpiresAt",
        lg.id AS "gradingId", lg.status AS "gradingStatus", lg.cancel_reason AS "gradingCancelReason", lg.assignment_deadline AS "gradingDeadlineAt",
        (pub.at IS NOT NULL) AS published,
        CASE WHEN sk.skill='SPEAKING' THEN (SELECT count(*)::int FROM public.submission_contents sc
          WHERE sc.skill_attempt_id=sa.id AND sc.recording_status='UPLOADED') END AS "recordingCount",
        sa.mode AS "attemptMode", CASE WHEN a.selected_scope->'wsSections' IS NULL AND pub.part IS NOT NULL
          THEN jsonb_build_object('wsSections', jsonb_build_array(pub.part)) ELSE a.selected_scope END AS "selectedScope"
      FROM public.attempts a JOIN public.skill_attempts sa ON sa.attempt_id=a.id
      JOIN public.exam_skills sk ON sk.id=sa.exam_skill_id AND sk.exam_id=a.exam_id
      JOIN public.exams e ON e.id=a.exam_id JOIN public.exam_sets es ON es.id=e.exam_set_id
      LEFT JOIN LATERAL (
        SELECT rv.published_at AS at, section.part,
          COALESCE(sa.band_score, CASE WHEN ${query.kind === 'all'} AND section.part IS NOT NULL
            AND (a.selected_scope->'wsSections' IS NULL OR a.selected_scope->'wsSections'=jsonb_build_array(section.part))
            THEN rv.overall_score END) AS band
        FROM public.grading_requests gr JOIN public.grading_reviews rv ON rv.grading_request_id=gr.id
        LEFT JOIN LATERAL (
          SELECT min(sec.order_no) AS part FROM public.grading_scores gs
          JOIN public.exam_sections sec ON sec.id=gs.section_id AND sec.exam_skill_id=sa.exam_skill_id
          WHERE gs.grading_review_id=rv.id HAVING count(DISTINCT sec.id)=1
        ) section ON sa.band_score IS NULL
        WHERE gr.skill_attempt_id=sa.id AND gr.status='COMPLETED' AND rv.status='PUBLISHED'
          AND rv.published_at<=statement_timestamp()
        ORDER BY rv.published_at DESC,rv.id DESC LIMIT 1
      ) pub ON sk.skill IN ('WRITING','SPEAKING')
      ${aiBandLateral}
      LEFT JOIN LATERAL (SELECT g.id,g.status,g.cancel_reason,g.assignment_deadline FROM public.grading_requests g
        WHERE g.skill_attempt_id=sa.id ORDER BY (g.status<>'CANCELLED') DESC,g.requested_at DESC,g.id DESC LIMIT 1) lg ON sk.skill IN ('WRITING','SPEAKING')
      WHERE a.user_id=${userId}::uuid AND a.status='COMPLETED' AND sa.status='COMPLETED'
        AND sa.completed_at <= statement_timestamp()
        ${groupFilter}
        ${query.skill ? Prisma.sql`AND sk.skill=${query.skill}` : Prisma.empty}
    ) SELECT id,title,completed_at AS "completedAt",skill,form,scope,band,"bandSource",accuracy,correct,total,
        "contentStatus","contentExpiresAt","gradingId","gradingStatus","gradingCancelReason","gradingDeadlineAt",published,
        "recordingCount","attemptMode","selectedScope"
      FROM results r WHERE ${scoreFilter}
      ${query.before ? Prisma.sql`AND (r.completed_at,r.id) < (SELECT completed_at,id FROM results WHERE id=${query.before}::uuid AND ${scoreFilter})` : Prisma.empty}
      ORDER BY completed_at DESC,id DESC LIMIT ${limit + 1}::int`;
  const now = new Date();
  return { items: rows.slice(0, limit).map(row => shapeResultItem(row, now)), nextCursor: rows.length > limit ? rows[limit - 1].id : null };
}
