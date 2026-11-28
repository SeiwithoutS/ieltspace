import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import type { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http.js';
import { readLrSkill, scoreLrAttempt } from './lr-attempts.service.js';
import type { GradingQuestion } from './lr-grading.js';

type Db = typeof prisma;
type Tx = Prisma.TransactionClient;
export type LrSkill = 'LISTENING' | 'READING';
type AnswerMap = Record<string, string>;

export const startLrSchema = z.object({
  clientAttemptId: z.string().uuid(),
  examSkillId: z.string().uuid(),
  mode: z.enum(['REAL', 'PRACTICE']),
  sections: z.array(z.number().int().positive()).max(4),
  limitMinutes: z.number().int().min(1).max(60).nullable(),
}).strict();

export const saveLrSchema = z.object({
  changes: z.record(z.string().regex(/^[1-9]\d{0,2}$/), z.object({
    previous: z.string().max(200),
    value: z.string().max(200),
  }).strict()),
}).strict();

type StartInput = z.infer<typeof startLrSchema>;
type Changes = z.infer<typeof saveLrSchema>['changes'];

type Session = {
  id: string;
  attemptId: string;
  examId: string;
  examSkillId: string;
  skill: LrSkill;
  mode: 'REAL' | 'PRACTICE';
  status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
  sections: number[];
  startedAt: Date;
  deadlineAt: Date | null;
};

function notFound() {
  return new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Không tìm thấy lượt làm bài.');
}

async function serverTime(tx: Tx): Promise<Date> {
  const [row] = await tx.$queryRaw<Array<{ now: Date }>>`SELECT clock_timestamp() AS now`;
  return row.now;
}

async function lockSession(tx: Tx, userId: string, id: string) {
  const [row] = await tx.$queryRaw<Session[]>`
    SELECT sa.id, a.id AS "attemptId", a.exam_id AS "examId", sa.exam_skill_id AS "examSkillId",
      k.skill, sa.mode, sa.status, a.selected_scope->'sections' AS sections,
      sa.started_at AS "startedAt", sa.deadline_at AS "deadlineAt"
    FROM public.skill_attempts sa
    JOIN public.attempts a ON a.id = sa.attempt_id
    JOIN public.exam_skills k ON k.id = sa.exam_skill_id
    WHERE sa.id = ${id}::uuid AND a.user_id = ${userId}::uuid AND k.skill IN ('LISTENING', 'READING')
      AND a.selected_scope @> '{"lrSession":true}'::jsonb
    FOR UPDATE OF sa`;
  if (!row) throw notFound();
  return row;
}

function view({ attemptId: _attemptId, ...row }: Session, now: Date, answers: AnswerMap = {}, conflicts: number[] = []) {
  return { ...row, serverNow: now.toISOString(), answers, conflicts };
}

async function readAnswers(tx: Tx, id: string, questions: GradingQuestion[]): Promise<AnswerMap> {
  const rows = await tx.$queryRaw<Array<{ questionId: string; data: { values: string[] } }>>`
    SELECT question_id AS "questionId", answer_data AS data FROM public.attempt_answers
    WHERE skill_attempt_id = ${id}::uuid`;
  const byId = new Map(questions.map(question => [question.id, question]));
  const answers: AnswerMap = {};
  for (const row of rows) {
    const question = byId.get(row.questionId);
    if (!question || !Array.isArray(row.data.values)) continue;
    row.data.values.forEach((value, index) => {
      if (typeof value === 'string' && question.from + index <= question.to && value) answers[question.from + index] = value;
    });
  }
  return answers;
}

async function findStarted(tx: Tx, userId: string, input: StartInput) {
  const [attempt] = await tx.$queryRaw<Array<{ id: string; isSession: boolean; examSkillId: string; mode: string }>>`
    SELECT sa.id, a.selected_scope @> '{"lrSession":true}'::jsonb AS "isSession", sa.exam_skill_id AS "examSkillId", sa.mode
    FROM public.attempts a LEFT JOIN public.skill_attempts sa ON sa.attempt_id = a.id
    WHERE a.user_id = ${userId}::uuid AND a.client_attempt_id = ${input.clientAttemptId}::uuid`;
  if (!attempt) return null;
  if (!attempt.isSession || attempt.examSkillId !== input.examSkillId || attempt.mode !== input.mode)
    throw new HttpError(409, 'CLIENT_ATTEMPT_ID_CONFLICT', 'Mã lượt làm đã được dùng cho lượt khác.');
  return lockSession(tx, userId, attempt.id);
}

export function createLrSessions(db: Db, clock?: () => Date) {
  const nowAt = (tx: Tx) => clock?.() ?? serverTime(tx);

  async function process(tx: Tx, row: Session, now: Date, action: 'read' | 'save' | 'complete' | 'deadline', changes: Changes = {}) {
    if (row.status !== 'IN_PROGRESS') return view(row, now);
    const overdue = row.deadlineAt !== null && now >= row.deadlineAt;
    if (action === 'deadline' && !overdue)
      throw new HttpError(409, 'ATTEMPT_TIME_REMAINING', 'Máy chủ đang chờ hết thời gian làm bài.');
    const { skill, questions } = await readLrSkill(tx, row.examSkillId);
    const scope = questions.filter(question => row.sections.includes(question.sectionOrderNo));
    const answers = await readAnswers(tx, row.id, scope);
    if (overdue || action === 'complete') {
      const completedAt = overdue ? row.deadlineAt! : now;
      const seconds = Math.max(0, Math.floor((completedAt.getTime() - row.startedAt.getTime()) / 1000));
      const score = await scoreLrAttempt(tx, row.id, skill.band_scale_id, row.mode === 'REAL', scope, answers, completedAt);
      await tx.$executeRaw`
        UPDATE public.skill_attempts SET status = 'COMPLETED', completed_at = ${completedAt}, duration_seconds = ${seconds},
          correct_count = ${score.correct}, total_questions = ${score.total}, accuracy = ${score.accuracy},
          band_score = ${score.band}, band_scale_id = ${score.scaleId}::uuid WHERE id = ${row.id}::uuid`;
      await tx.$executeRaw`
        UPDATE public.attempts SET status = 'COMPLETED', completed_at = ${completedAt} WHERE id = ${row.attemptId}::uuid`;
      return view({ ...row, status: 'COMPLETED' }, now);
    }

    const conflicts = [];
    if (action === 'save') {
      const byNumber = new Map<number, GradingQuestion>();
      for (const question of scope) {
        for (let n = question.from; n <= question.to; n++) byNumber.set(n, question);
      }
      const touched = new Set<GradingQuestion>();
      for (const [key, change] of Object.entries(changes)) {
        const number = Number(key);
        const question = byNumber.get(number);
        if (!question) throw new HttpError(400, 'INVALID_QUESTION', 'Có câu hỏi nằm ngoài phạm vi lượt làm.');
        const current = answers[key] ?? '';
        if (current === change.value) continue; // Retry khi lần lưu trước đã thành công.
        if (current !== change.previous) {
          conflicts.push(number);
          continue;
        }
        if (change.value) answers[key] = change.value;
        else delete answers[key];
        touched.add(question);
      }
      if (touched.size) {
        const saved = [...touched].map(question => ({
          id: question.id,
          data: { values: Array.from({ length: question.to - question.from + 1 }, (_, i) => answers[question.from + i] ?? '') },
        }));
        await tx.$executeRaw`
          INSERT INTO public.attempt_answers (skill_attempt_id, question_id, answer_data, updated_at)
          SELECT ${row.id}::uuid, entry.id, entry.data, ${now}
          FROM jsonb_to_recordset(${JSON.stringify(saved)}::jsonb) AS entry(id uuid, data jsonb)
          ON CONFLICT (skill_attempt_id, question_id) DO UPDATE SET answer_data = excluded.answer_data, updated_at = excluded.updated_at`;
      }
    }
    return view(row, now, answers, conflicts);
  }

  function run(userId: string, id: string, action: 'read' | 'save' | 'complete' | 'deadline', changes?: Changes) {
    return db.$transaction(async tx => {
      const row = await lockSession(tx, userId, id);
      return process(tx, row, await nowAt(tx), action, changes);
    });
  }

  return {
    start(userId: string, input: StartInput) {
      return db.$transaction(async tx => {
        const retry = await findStarted(tx, userId, input);
        if (retry) return { created: false, session: await process(tx, retry, await nowAt(tx), 'read') };

        const published = await tx.exam_skills.findFirst({
          where: { id: input.examSkillId, skill: { in: ['LISTENING', 'READING'] }, status: 'PUBLISHED', exam: { exam_set: { status: 'PUBLISHED' } } },
          select: { id: true },
        });
        if (!published) throw new HttpError(404, 'EXAM_SKILL_NOT_FOUND', 'Đề không tồn tại hoặc chưa được đăng.');
        const { skill, questions } = await readLrSkill(tx, input.examSkillId);
        const real = input.mode === 'REAL';
        const sections = skill.sections.filter(section => real || input.sections.includes(section.order_no));
        if (!real && (!sections.length || sections.length !== new Set(input.sections).size ||
            (skill.skill === 'LISTENING' && sections.length !== 1))) {
          throw new HttpError(400, 'INVALID_SECTION', 'Phần đã chọn không hợp lệ.');
        }
        const scope = sections.map(section => section.order_no);
        const total = questions.filter(question => scope.includes(question.sectionOrderNo))
          .reduce((sum, question) => sum + question.to - question.from + 1, 0);
        if (!total) throw new HttpError(400, 'INVALID_SECTION', 'Phần đã chọn chưa có câu hỏi.');
        const limit = real ? (skill.skill === 'READING' ? 60 : 30) : input.limitMinutes;
        if (!real && limit !== null && (skill.skill !== 'READING' || ![10, 15, 20].some(level => level * sections.length === limit)))
          throw new HttpError(400, 'INVALID_TIME_LIMIT', 'Mức thời gian không hợp lệ.');
        const now = await nowAt(tx);
        const deadline = limit === null ? null : new Date(now.getTime() + limit * 60_000);
        const [attempt] = await tx.$queryRaw<Array<{ id: string }>>`
          INSERT INTO public.attempts (user_id, exam_id, attempt_type, selected_scope, started_at, client_attempt_id)
          VALUES (${userId}::uuid, ${skill.exam_id}::uuid, ${real ? 'FULL_SKILL' : 'SECTION'},
            ${JSON.stringify({ sections: scope, lrSession: true })}::jsonb, ${now}, ${input.clientAttemptId}::uuid)
          ON CONFLICT (user_id, client_attempt_id) DO NOTHING RETURNING id`;
        if (!attempt) {
          const existing = await findStarted(tx, userId, input);
          if (!existing) throw notFound();
          return { created: false, session: await process(tx, existing, await nowAt(tx), 'read') };
        }
        const sectionId = !real && sections.length === 1 ? sections[0].id : null;
        const [created] = await tx.$queryRaw<Array<{ id: string }>>`
          INSERT INTO public.skill_attempts (attempt_id, exam_skill_id, section_id, started_at, deadline_at, mode, time_limit_minutes, total_questions)
          VALUES (${attempt.id}::uuid, ${skill.id}::uuid, ${sectionId}::uuid, ${now}, ${deadline},
            ${input.mode}, ${limit}::integer, ${total}::integer) RETURNING id`;
        return { created: true, session: view(await lockSession(tx, userId, created.id), await nowAt(tx)) };
      });
    },
    read: (userId: string, id: string) => run(userId, id, 'read'),
    save: (userId: string, id: string, changes: Changes) => run(userId, id, 'save', changes),
    complete: (userId: string, id: string, timedOut = false) => run(userId, id, timedOut ? 'deadline' : 'complete'),
    async finalizeExpired() {
      const now = clock?.() ?? await serverTime(db);
      const due = await db.$queryRaw<Array<{ id: string; userId: string }>>`
        SELECT sa.id, a.user_id AS "userId" FROM public.skill_attempts sa
        JOIN public.attempts a ON a.id = sa.attempt_id
        WHERE sa.status = 'IN_PROGRESS' AND sa.deadline_at <= ${now}
          AND a.selected_scope @> '{"lrSession":true}'::jsonb
        ORDER BY sa.deadline_at, sa.id LIMIT 100`;
      let failed = 0;
      for (const row of due) {
        try {
          await db.$transaction(async tx => {
            const attempt = await lockSession(tx, row.userId, row.id);
            await process(tx, attempt, await nowAt(tx), 'read');
          });
        } catch (error) {
          if (!(error instanceof HttpError && error.status === 404)) failed++;
        }
      }
      return { failed };
    },
  };
}
