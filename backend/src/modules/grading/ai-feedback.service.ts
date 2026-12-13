import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { lockAccountWrites } from '../../shared/account-write-lock.js';
import { HttpError } from '../../utils/http.js';
import { readWritingTexts, type WritingTextRecord } from '../attempts/attempts.repository.js';
import { readWsSections } from '../attempts/attempts.schemas.js';
import { aiFeedbackModeSchema, aiFeedbackResponseSchema, aiFeedbackResultSchema, speakingTranscriptsSchema,
  isTranscriptScore, type AiFeedbackResponse, type SpeakingTranscripts } from './ai-feedback-contract.js';
import { claimGradingCredit } from './grading-credits.js';
import { assembleWritingTasks, type DownloadWritingImage, type WritingExamSection } from './writing-feedback-input.js';

export const aiFeedbackRequestSchema = z.object({
  mode: aiFeedbackModeSchema.optional(), retryFailedAt: z.string().datetime().optional(),
}).strict();
type Mode = z.infer<typeof aiFeedbackModeSchema>;
type Submitted = Exclude<AiFeedbackResponse, { status: 'NOT_REQUESTED' }>;
export type AiFeedbackJobUpdate = Submitted extends infer State ? State extends Submitted
  ? Omit<State, 'schemaVersion' | 'skillAttemptId' | 'jobId' | 'mode' | 'scope' | 'updatedAt' | 'previousTranscript'> : never : never;
type Attempt = { id: string; examSkillId: string; rubricRuleId: string | null; skill: 'WRITING' | 'SPEAKING';
  scope: unknown; sectionNumber: number | null; status: string; contentStatus: string; expiresAt: Date | null };
type Job = { id: string; skillAttemptId: string; examSkillId: string; rubricRuleId: string | null; mode: Mode; sections: number[];
  status: Submitted['status']; details: Record<string, unknown>; updatedAt: Date; revision: number; leaseUntil: Date | null;
  previousTranscript: unknown; transcriptRows: unknown };
type Client = Pick<typeof prisma, '$queryRaw' | '$executeRaw'>;

// Giữ số điểm khi xóa nội dung, kể cả bài lẻ và bản chép lời của lần chấm cũ.
export const retainedBandOnExpiry = Prisma.sql`COALESCE((
  SELECT jsonb_build_object('at', j.updated_at, 'overallBand', result->'overallBand',
    'groups', COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'sectionNumber', g->'sectionNumber', 'band', g->'band',
      'criteria', COALESCE((SELECT jsonb_agg(jsonb_build_object('code', c->'code', 'score', c->'score'))
        FROM jsonb_array_elements(g->'criteria') c), '[]'::jsonb)))
      FROM jsonb_array_elements(result->'groups') g), '[]'::jsonb))
  FROM (VALUES
    (1, CASE WHEN j.status IN ('COMPLETED','INSUFFICIENT_EVIDENCE') THEN j.details->'result' END),
    (2, j.previous_transcript->'result')
  ) AS candidates(priority, result)
  WHERE jsonb_typeof(result->'overallBand')='number'
    OR jsonb_path_exists(result, '$.groups[*].band ? (@.type() == "number")')
    OR jsonb_path_exists(result, '$.groups[*].criteria[*].score ? (@.type() == "number")')
  ORDER BY priority LIMIT 1
), j.retained_band)`;

const jobColumns = Prisma.sql`id, skill_attempt_id AS "skillAttemptId", exam_skill_id AS "examSkillId", rubric_rule_id AS "rubricRuleId",
  mode, sections, status, details, updated_at AS "updatedAt", revision, lease_until AS "leaseUntil",
  previous_transcript AS "previousTranscript", transcript_rows AS "transcriptRows"`;
const missing = () => new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Không tìm thấy lượt luyện.');
const expired = () => new HttpError(410, 'CONTENT_EXPIRED', 'Bài đã hết hạn lưu.');
const retryableWritingFailures = new Set<unknown>([
  'BUDGET_EXHAUSTED', 'PROVIDER_UNAVAILABLE', 'QUOTA_LIMIT', 'TEMPORARY_UNAVAILABLE', 'INVALID_PROVIDER_RESPONSE',
]);

async function findAttempt(client: Client, filter: Prisma.Sql, lock: 'read' | 'write') {
  const [attempt] = await client.$queryRaw<Attempt[]>`
    SELECT s.id, s.exam_skill_id AS "examSkillId", COALESCE(s.grading_rule_id,e.grading_rule_id) AS "rubricRuleId", e.skill,
      a.selected_scope AS scope, legacy.order_no AS "sectionNumber", s.status,
      s.content_status AS "contentStatus", s.content_expires_at AS "expiresAt"
    FROM public.skill_attempts s
      JOIN public.attempts a ON a.id=s.attempt_id
      JOIN public.users u ON u.id=a.user_id AND u.role='LEARNER' AND u.status='ACTIVE'
      JOIN public.exam_skills e ON e.id=s.exam_skill_id AND e.skill IN ('WRITING','SPEAKING')
      LEFT JOIN public.exam_sections legacy ON legacy.id=s.section_id AND legacy.exam_skill_id=s.exam_skill_id
    WHERE s.mode='PRACTICE' AND ${filter} ${lock === 'write' ? Prisma.sql`FOR UPDATE OF s` : Prisma.sql`FOR SHARE OF s`}`;
  return attempt;
}

async function findJob(client: Client, filter: Prisma.Sql) {
  const [job] = await client.$queryRaw<Job[]>`SELECT ${jobColumns} FROM public.ai_feedback_jobs WHERE ${filter}`;
  return job;
}

const jobMode = (attemptId: string, mode: Mode) => Prisma.sql`skill_attempt_id=${attemptId}::uuid AND mode=${mode}`;

function selectMode(attempt: Attempt, requested?: Mode): Mode {
  const writing = attempt.skill === 'WRITING';
  const mode = requested ?? (writing ? 'WRITING_TEXT' : 'SPEAKING_TRANSCRIPT');
  if (writing !== (mode === 'WRITING_TEXT')) {
    throw new HttpError(400, 'AI_FEEDBACK_MODE_INVALID', 'Chế độ chấm AI không phù hợp với kỹ năng của lượt làm.');
  }
  return mode;
}

function maxSection(mode: Mode) { return mode === 'WRITING_TEXT' ? 2 : 3; }

async function deriveSections(client: Client, attempt: Attempt, mode: Mode, texts?: WritingTextRecord[]) {
  if (mode === 'SPEAKING_RETRANSCRIPTION') {
    const [source] = await client.$queryRaw<{ sections: number[] }[]>`
      SELECT sections FROM public.ai_feedback_jobs
      WHERE skill_attempt_id=${attempt.id}::uuid AND exam_skill_id=${attempt.examSkillId}::uuid
        AND mode IN ('SPEAKING_TRANSCRIPT','SPEAKING_AUDIO','SPEAKING_AZURE') AND (
          (status IN ('COMPLETED','INSUFFICIENT_EVIDENCE') AND jsonb_typeof(details -> 'result')='object')
          OR jsonb_typeof(previous_transcript -> 'result')='object'
        )
        AND NOT EXISTS (SELECT 1 FROM public.ai_feedback_jobs fresh
          WHERE fresh.skill_attempt_id=${attempt.id}::uuid AND fresh.mode='SPEAKING_TRANSCRIPT' AND (
            fresh.status IN ('QUEUED','PROCESSING','RETRY_SCHEDULED') OR
            jsonb_path_exists(fresh.details, '$.transcripts[*].text') OR
            jsonb_path_exists(fresh.transcript_rows, '$[*].text')
          ))
      ORDER BY (mode='SPEAKING_TRANSCRIPT') DESC, updated_at DESC
      LIMIT 1`;
    if (!source) throw new HttpError(404, 'AI_FEEDBACK_RETRANSCRIPTION_UNAVAILABLE', 'Bài này chưa có kết quả cũ cần bổ sung bản chép lời.');
    return source.sections;
  }
  const stored = readWsSections(attempt.scope) ?? (attempt.sectionNumber === null ? null : [attempt.sectionNumber])
    ?? (mode === 'WRITING_TEXT' ? (texts ?? await readWritingTexts(client, attempt.id))
      .filter(row => row.text.trim()).map(row => Number(row.taskKey.slice(-1))) : []);
  const sections = [...new Set(stored)].sort((a, b) => a - b);
  if (!sections.length || sections.some(section => section < 1 || section > maxSection(mode))) {
    throw new HttpError(409, 'AI_FEEDBACK_SCOPE_UNAVAILABLE', 'Không xác định được phạm vi bài đã lưu.');
  }
  return sections;
}

function base(skillAttemptId: string, mode: Mode, sections: number[]) {
  return { schemaVersion: 1 as const, skillAttemptId, mode,
    scope: { kind: sections.length === maxSection(mode) ? 'FULL_SKILL' as const : 'SECTION' as const, sections } };
}

function response(job: Job, update?: Record<string, unknown>, updatedAt = job.updatedAt): Submitted {
  update ??= { ...job.details, status: job.status,
    ...(job.previousTranscript ? { previousTranscript: job.previousTranscript } : {}),
    ...(job.transcriptRows ? { transcripts: job.transcriptRows } : {}) };
  if (update.status === 'FAILED') {
    if (job.mode === 'WRITING_TEXT') update = { ...update, retryable: retryableWritingFailures.has(update.reason) };
    if (job.mode === 'SPEAKING_TRANSCRIPT') update = { ...update, retryable: update.reason === 'INVALID_PROVIDER_RESPONSE' };
  }
  return aiFeedbackResponseSchema.parse({ ...update, ...base(job.skillAttemptId, job.mode, job.sections),
    jobId: job.id, updatedAt: updatedAt.toISOString() }) as Submitted;
}

function contentAvailable(attempt: Attempt, now: Date) {
  return attempt.contentStatus === 'HELD' || (attempt.contentStatus === 'AVAILABLE' && !!attempt.expiresAt && attempt.expiresAt > now);
}

export async function readSpeakingFeedbackForTeacher(client: Client, attemptId: string, examSkillId: string,
  sections: number[], recordingIds: ReadonlySet<string>) {
  const rows = await client.$queryRaw<{
    mode: Mode; updatedAt: Date; result: unknown; transcripts: unknown; previousResult: unknown; previousTranscripts: unknown;
  }[]>`SELECT mode, updated_at AS "updatedAt", details->'result' AS result, COALESCE(transcript_rows, details->'transcripts') AS transcripts,
      previous_transcript->'result' AS "previousResult", previous_transcript->'transcripts' AS "previousTranscripts"
    FROM public.ai_feedback_jobs
    WHERE skill_attempt_id=${attemptId}::uuid AND exam_skill_id=${examSkillId}::uuid AND status<>'EXPIRED'
      AND mode IN ('SPEAKING_TRANSCRIPT','SPEAKING_RETRANSCRIPTION','SPEAKING_AUDIO')`;
  const current = rows.find(row => row.mode === 'SPEAKING_TRANSCRIPT');
  const restored = rows.find(row => row.mode === 'SPEAKING_RETRANSCRIPTION');
  const archived = rows.find(row => row.mode === 'SPEAKING_AUDIO');
  const byQuestion = new Map<string, SpeakingTranscripts[number]>();
  for (const rows of [archived?.previousTranscripts, restored?.transcripts, current?.transcripts]) {
    const parsed = speakingTranscriptsSchema.safeParse(rows);
    if (!parsed.success) continue;
    for (const row of parsed.data) {
      if (row.text && row.status === 'FINAL' && sections.includes(Number(row.questionId[1])) && recordingIds.has(row.questionId)) {
        byQuestion.set(row.questionId, row);
      }
    }
  }
  const source = current?.result ? current : archived;
  const parsed = aiFeedbackResultSchema.safeParse(current?.result ?? archived?.previousResult);
  const groups = parsed.success ? parsed.data.groups.filter(group => group.sectionNumber !== null && sections.includes(group.sectionNumber)) : [];
  // Cả phần đọc và phần điền điểm phải dùng cùng bản chép lời, kể cả bài cũ từng chấm gộp.
  const result = parsed.success && groups.length ? {
    summary: parsed.data.speaking ? 'Nhận xét từ bản chép lời của bài Speaking.' : parsed.data.summary,
    overallBand: null, nextSteps: parsed.data.speaking ? [] : parsed.data.nextSteps,
    groups: groups.map(group => ({
      sectionNumber: group.sectionNumber, band: null,
      ...(group.questionComments ? { questionComments: group.questionComments.filter(item => recordingIds.has(item.questionId)) } : {}),
      criteria: group.criteria.map(item => ({
        ...item, evidence: item.evidence.filter(entry => entry.kind === 'TRANSCRIPT_QUOTE' && recordingIds.has(entry.questionId)),
      })).filter(item => isTranscriptScore(item.code) ||
        (item.code === 'FLUENCY_COHERENCE' && !parsed.data.speaking && item.evidence.length)),
    })),
  } : null;
  const transcripts = [...recordingIds].flatMap(id => byQuestion.get(id) ?? []);
  const aiFeedback = result && source ? {
    mode: 'SPEAKING_TRANSCRIPT', updatedAt: source.updatedAt.toISOString(), overallBand: null, summary: result.summary, combined: false,
    groups: result.groups.map(group => ({ sectionNumber: group.sectionNumber, band: null,
      criteria: group.criteria.filter(item => isTranscriptScore(item.code)).map(({ code, score, comment }) => ({ code, score, comment })) })),
  } : null;
  return { aiFeedback, speakingReference: result || transcripts.length ? { result, transcripts } : undefined };
}

export async function readWritingFeedbackForTeacher(client: Client, attemptId: string, examSkillId: string) {
  const [row] = await client.$queryRaw<{ mode: Mode; result: unknown; updatedAt: Date }[]>`
    SELECT mode, details->'result' AS result, updated_at AS "updatedAt" FROM public.ai_feedback_jobs
    WHERE skill_attempt_id=${attemptId}::uuid AND exam_skill_id=${examSkillId}::uuid
      AND mode='WRITING_TEXT' AND status IN ('COMPLETED','INSUFFICIENT_EVIDENCE')
      AND jsonb_typeof(details->'result')='object'
    ORDER BY (status='COMPLETED') DESC, updated_at DESC LIMIT 1`;
  const parsed = aiFeedbackResultSchema.safeParse(row?.result);
  if (!row || !parsed.success) return null;
  const { overallBand, summary, groups } = parsed.data;
  return { mode: row.mode, updatedAt: row.updatedAt.toISOString(), overallBand, summary,
    combined: false, groups: groups.map(group => ({ sectionNumber: group.sectionNumber, band: group.band,
      criteria: group.criteria.map(({ code, score, comment }) => ({ code, score, comment })) })) };
}

export function createAiFeedbackService(db: typeof prisma = prisma, clock = () => new Date()) {
  const owned = (client: Client, userId: string, id: string, lock: 'read' | 'write') =>
    findAttempt(client, Prisma.sql`s.id=${id}::uuid AND a.user_id=${userId}::uuid`, lock);
  return {
    read(userId: string, attemptId: string, requestedMode?: Mode): Promise<AiFeedbackResponse> {
      return db.$transaction(async tx => {
        const attempt = await owned(tx, userId, attemptId, 'read');
        if (!attempt) throw missing();
        const mode = selectMode(attempt, requestedMode);
        const job = await findJob(tx, jobMode(attemptId, mode));
        const available = contentAvailable(attempt, clock());
        if (job) {
          if (job.examSkillId !== attempt.examSkillId) throw missing();
          if (available && job.status !== 'EXPIRED') return response(job);
          if (attempt.status !== 'COMPLETED') return response(job, { status: 'EXPIRED' });
          // Trước và sau khi worker dọn, chủ bài chỉ nhận các trường điểm đã lọc.
          const [row] = await tx.$queryRaw<{ scores: unknown }[]>`
            SELECT (${retainedBandOnExpiry}) - 'at' AS scores FROM public.ai_feedback_jobs j
            WHERE j.id=${job.id}::uuid AND j.skill_attempt_id=${attempt.id}::uuid`;
          return response(job, { status: 'EXPIRED', ...(row?.scores ? { retainedScores: row.scores } : {}) });
        }
        if (attempt.status !== 'COMPLETED') throw new HttpError(409, 'ATTEMPT_NOT_COMPLETED', 'Hãy hoàn thành và lưu bài trước khi gửi chấm AI.');
        if (!available) throw expired();
        return aiFeedbackResponseSchema.parse({ ...base(attempt.id, mode, await deriveSections(tx, attempt, mode)), status: 'NOT_REQUESTED', jobId: null });
      });
    },

    async prepareWritingInput(userId: string, attemptId: string, { download, signal }: {
      download?: DownloadWritingImage; signal?: AbortSignal;
    } = {}) {
      signal?.throwIfAborted();
      const snapshot = await db.$transaction(async tx => {
        const attempt = await owned(tx, userId, attemptId, 'read');
        if (attempt?.skill !== 'WRITING') throw missing();
        if (attempt.status !== 'COMPLETED') {
          throw new HttpError(409, 'ATTEMPT_NOT_COMPLETED', 'Hãy hoàn thành và lưu bài trước khi chuẩn bị đầu vào chấm AI.');
        }
        if (!contentAvailable(attempt, clock())) throw expired();
        const texts = await readWritingTexts(tx, attempt.id);
        const sections = await deriveSections(tx, attempt, 'WRITING_TEXT', texts);
        const job = await findJob(tx, jobMode(attempt.id, 'WRITING_TEXT'));
        if (job && (job.examSkillId !== attempt.examSkillId || job.mode !== 'WRITING_TEXT' ||
            job.status === 'EXPIRED' || job.sections.join(',') !== sections.join(','))) {
          throw new HttpError(409, 'AI_FEEDBACK_SCOPE_UNAVAILABLE', 'Phạm vi yêu cầu chấm Writing không khớp bài đã lưu.');
        }
        const exam = await tx.$queryRaw<WritingExamSection[]>`
          SELECT e.form, e.version_number AS "versionNumber", s.order_no, s.title, s.section_type, s.content, s.image_path
          FROM public.exam_skills e JOIN public.exam_sections s ON s.exam_skill_id=e.id
          WHERE e.id=${attempt.examSkillId}::uuid AND e.skill='WRITING' AND e.status IN ('PUBLISHED','HIDDEN','ARCHIVED')
            AND e.form IN ('ACADEMIC','GENERAL') AND s.order_no IN (1,2)
          ORDER BY s.order_no`;
        if (!exam.length || new Set(exam.map(section => section.order_no)).size !== exam.length) {
          throw new HttpError(409, 'AI_FEEDBACK_EXAM_UNAVAILABLE', 'Chưa xác định được nội dung phiên bản đề Writing đã làm.');
        }
        return { exam, sections, texts, examSkillId: attempt.examSkillId, rubricRuleId: job ? job.rubricRuleId : attempt.rubricRuleId };
      });
      const tasks = await assembleWritingTasks({ ...snapshot, download, signal });
      signal?.throwIfAborted();
      // Ảnh được đọc ngoài transaction, có thể mất quyền hoặc hết hạn trong lúc chờ kho lưu trữ.
      await db.$transaction(async tx => {
        const attempt = await owned(tx, userId, attemptId, 'read');
        if (attempt?.skill !== 'WRITING' || attempt.examSkillId !== snapshot.examSkillId || attempt.status !== 'COMPLETED') throw missing();
        if (!contentAvailable(attempt, clock())) throw expired();
        const texts = await readWritingTexts(tx, attempt.id);
        const sections = await deriveSections(tx, attempt, 'WRITING_TEXT', texts);
        if (sections.join(',') !== snapshot.sections.join(',') ||
            tasks.some(task => (texts.find(row => row.taskKey === task.taskKey)?.text ?? '') !== task.text)) {
          throw new HttpError(409, 'AI_FEEDBACK_INPUT_CHANGED', 'Bài Writing đã thay đổi trong lúc đọc dữ liệu.');
        }
      });
      signal?.throwIfAborted();
      const { form, versionNumber } = snapshot.exam[0];
      return { ...base(attemptId, 'WRITING_TEXT', snapshot.sections), examSkillId: snapshot.examSkillId,
        mode: 'WRITING_TEXT' as const, rubricRuleId: snapshot.rubricRuleId, versionNumber, form, tasks };
    },

    submit(userId: string, attemptId: string, requestedMode?: Mode, assertReady?: (mode: Mode, rubricRuleId: string | null) => void,
      retryFailedAt?: string) {
      return db.$transaction(async tx => {
        await lockAccountWrites(tx);
        // Khóa tài khoản trước lượt làm để các lượt khác nhau dùng chung giới hạn.
        const [owner] = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM public.users
          WHERE id=${userId}::uuid AND role='LEARNER' AND status='ACTIVE' FOR UPDATE`;
        if (!owner) throw missing();
        const attempt = await owned(tx, userId, attemptId, 'write');
        if (!attempt) throw missing();
        if (attempt.status !== 'COMPLETED') throw new HttpError(409, 'ATTEMPT_NOT_COMPLETED', 'Hãy hoàn thành và lưu bài trước khi gửi chấm AI.');
        const now = clock();
        if (!contentAvailable(attempt, now)) throw expired();
        const mode = selectMode(attempt, requestedMode);
        const last = await findJob(tx, jobMode(attemptId, mode));
        if (last && last.examSkillId !== attempt.examSkillId) throw missing();
        if (last) {
          const current = response(last);
          if ((mode !== 'WRITING_TEXT' && mode !== 'SPEAKING_TRANSCRIPT') ||
              current.status !== 'FAILED' || !current.retryable || current.updatedAt !== retryFailedAt) {
            return { created: false, response: current };
          }
          assertReady?.(mode, last.rubricRuleId);
          // Migration 36 permits cached transcripts in RETRY_SCHEDULED but not QUEUED.
          const cached = !!last.transcriptRows;
          const details = cached ? { reason: 'TEMPORARY_UNAVAILABLE', retryAt: now.toISOString() } : {};
          const [retry] = await tx.$queryRaw<Job[]>`
            UPDATE public.ai_feedback_jobs SET status=${cached ? 'RETRY_SCHEDULED' : 'QUEUED'},
              details=${JSON.stringify(details)}::jsonb, updated_at=${now}::timestamptz,
              run_count=0, revision=revision+1, lease_until=NULL WHERE id=${last.id}::uuid
            RETURNING ${jobColumns}`;
          return { created: false, response: response(retry) };
        }
        if (retryFailedAt) throw new HttpError(409, 'AI_FEEDBACK_RETRY_UNAVAILABLE', 'Chưa có yêu cầu lỗi để chấm lại.');
        const texts = mode === 'WRITING_TEXT' ? await readWritingTexts(tx, attempt.id) : undefined;
        const sections = await deriveSections(tx, attempt, mode, texts);
        const sectionArray = Prisma.sql`ARRAY[${Prisma.join(sections)}]::integer[]`;
        const [content] = texts ? [{ pending: false, usable: texts.some(row =>
          sections.includes(Number(row.taskKey.slice(-1))) && row.text.trim()) }]
          : await tx.$queryRaw<{ pending: boolean; usable: boolean }[]>`
            SELECT COALESCE(bool_or(c.recording_status='PENDING'),false) AS pending,
              COALESCE(bool_or(c.recording_status='UPLOADED' AND NULLIF(c.audio_path,'') IS NOT NULL),false) AS usable
            FROM public.submission_contents c JOIN public.exam_sections section ON section.id=c.section_id
            WHERE c.skill_attempt_id=${attemptId}::uuid AND section.exam_skill_id=${attempt.examSkillId}::uuid
              AND section.order_no=ANY(${sectionArray})`;
        if (content.pending) throw new HttpError(409, 'RECORDINGS_PENDING', 'Bản ghi chưa tải lên xong.');
        if (!content.usable) throw new HttpError(409, 'AI_FEEDBACK_CONTENT_MISSING', 'Bài chưa có nội dung đã lưu để chấm.');
        assertReady?.(mode, attempt.rubricRuleId);

        const usedCredit = mode === 'SPEAKING_RETRANSCRIPTION' ? null : await claimGradingCredit(tx, userId, now);
        const [job] = await tx.$queryRaw<Job[]>`
          INSERT INTO public.ai_feedback_jobs (skill_attempt_id, exam_skill_id, rubric_rule_id, mode, sections, created_at, updated_at, used_credit_id)
          VALUES (${attemptId}::uuid,${attempt.examSkillId}::uuid,${attempt.rubricRuleId}::uuid,${mode},${sectionArray},${now}::timestamptz,${now}::timestamptz,${usedCredit}::uuid)
          RETURNING ${jobColumns}`;
        return { created: true, response: response(job) };
      });
    },

    // Điểm ghi chỉ dành cho backend. Revision ngăn lần xử lý cũ ghi đè sau khi job đổi trạng thái.
    transition(jobId: string, expectedRevision: number, update: AiFeedbackJobUpdate, leaseOwnerId?: string) {
      return db.$transaction(async tx => {
        if (leaseOwnerId) {
          // Khóa chủ bài trước lượt làm, cùng thứ tự với luồng xóa tài khoản.
          const [owner] = await tx.$queryRaw<{ id: string }[]>`SELECT u.id FROM public.users u
            WHERE u.id=${leaseOwnerId}::uuid AND u.role='LEARNER' AND u.status='ACTIVE' FOR SHARE`;
          if (!owner) return null;
        }
        const ownerCheck = leaseOwnerId ? Prisma.sql`AND a.user_id=${leaseOwnerId}::uuid` : Prisma.empty;
        const attempt = await findAttempt(tx, Prisma.sql`EXISTS (SELECT 1 FROM public.ai_feedback_jobs j
          WHERE j.id=${jobId}::uuid AND j.skill_attempt_id=s.id) ${ownerCheck}`, 'write');
        if (!attempt || attempt.status !== 'COMPLETED') return null;
        const job = await findJob(tx, Prisma.sql`id=${jobId}::uuid`);
        if (!job || job.id !== jobId || job.revision !== expectedRevision || job.examSkillId !== attempt.examSkillId || job.status === 'EXPIRED') return null;
        const now = clock();
        if (leaseOwnerId && (!job.leaseUntil || job.leaseUntil <= now)) return null;
        const available = contentAvailable(attempt, now);
        const valid = update.status === 'EXPIRED' ? !available : available && (
          update.status === 'PROCESSING' ? job.status === 'QUEUED' || (job.status === 'RETRY_SCHEDULED' &&
            typeof job.details.retryAt === 'string' && Date.parse(job.details.retryAt) <= now.getTime()) : job.status === 'PROCESSING');
        if (!valid) return null;
        const next = response(job, update, now);
        if ('result' in next && next.result && job.rubricRuleId && next.result.versions.rubricRuleId !== job.rubricRuleId) {
          throw new HttpError(422, 'AI_FEEDBACK_RUBRIC_MISMATCH', 'Kết quả AI dùng sai quy tắc chấm của bài mẫu.');
        }
        const { schemaVersion, skillAttemptId, mode, scope, jobId: id, updatedAt, status, ...details } = next;
        const [saved] = await tx.$queryRaw<Job[]>`
          UPDATE public.ai_feedback_jobs AS j SET status=${status}, details=${JSON.stringify(details)}::jsonb,
            ${status === 'EXPIRED' ? Prisma.sql`retained_band=${retainedBandOnExpiry},` : Prisma.empty}
            previous_transcript=CASE WHEN ${status} IN ('COMPLETED','EXPIRED') THEN NULL ELSE previous_transcript END,
            transcript_rows=CASE WHEN ${status} IN ('COMPLETED','INSUFFICIENT_EVIDENCE','EXPIRED') THEN NULL ELSE transcript_rows END,
            updated_at=${now}::timestamptz, revision=revision+1, lease_until=NULL
          WHERE id=${jobId}::uuid AND revision=${expectedRevision} RETURNING ${jobColumns}`;
        return saved ? { revision: saved.revision, response: response(saved) } : null;
      });
    },
  };
}
