import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http.js';
import { createAiFeedbackService, type AiFeedbackJobUpdate } from './ai-feedback.service.js';
import { speakingTranscriptsSchema, type AiFeedbackResponse, type SpeakingTranscripts } from './ai-feedback-contract.js';

const maxRuns = 3;
const executionMs = 120_000;
const azureExecutionMs = 600_000;
// Chấm Speaking gộp: phiên âm, chấm bản chép lời và chấm bản ghi âm trong một job.
const speakingExecutionMs = 360_000;
const leaseReserveMs = 30_000;
const maxCleanup = 100;
const cutoff = (now: Date, ms: number) => new Date(now.getTime() + ms);
const source = Prisma.sql`public.skill_attempts s JOIN public.attempts a ON a.id=s.attempt_id JOIN public.users u ON u.id=a.user_id`;
const available = (now: Date) => Prisma.sql`s.status='COMPLETED' AND s.mode='PRACTICE' AND u.role='LEARNER' AND u.status='ACTIVE'
  AND (s.content_status='HELD' OR (s.content_status='AVAILABLE' AND s.content_expires_at>${now}::timestamptz))`;

type Mode = AiFeedbackResponse['mode'];
type Claim<M extends Mode = Mode> = { id: string; skillAttemptId: string; examSkillId: string; rubricRuleId: string | null; userId: string;
  mode: M; sections: (1 | 2 | 3)[]; revision: number; runs: number; transcriptRows?: SpeakingTranscripts | null };
type Completion = Extract<AiFeedbackJobUpdate, { status: 'COMPLETED' | 'INSUFFICIENT_EVIDENCE' }>;
export type ProcessAiFeedback<M extends Mode = Mode> = (job: Claim<M>, assertLive: () => Promise<void>, signal: AbortSignal,
  publishTranscripts?: (rows: SpeakingTranscripts) => Promise<void>) => Promise<Completion>;

function failure(error: unknown, runs: number, now: Date): AiFeedbackJobUpdate {
  const provider = error instanceof HttpError ? error : undefined;
  if (error instanceof ZodError || provider?.code === 'INVALID_FEEDBACK_RESPONSE' || provider?.code === 'AI_FEEDBACK_RUBRIC_MISMATCH') {
    return { status: 'FAILED', reason: 'INVALID_PROVIDER_RESPONSE', retryable: false };
  }
  if (provider?.code === 'FEEDBACK_QUOTA_EXHAUSTED') return { status: 'FAILED', reason: 'QUOTA_LIMIT', retryable: false };
  if (provider?.code === 'FEEDBACK_PROVIDER_UNAVAILABLE' || provider?.code === 'FEEDBACK_MODEL_UNAVAILABLE') {
    return { status: 'FAILED', reason: 'PROVIDER_UNAVAILABLE', retryable: false };
  }
  if (provider && provider.statusCode < 500 && provider.statusCode !== 429) {
    return { status: 'FAILED', reason: 'INPUT_UNAVAILABLE', retryable: false };
  }
  const quota = provider?.statusCode === 429;
  const reason = quota ? 'QUOTA_LIMIT' : 'TEMPORARY_UNAVAILABLE';
  if (runs >= maxRuns) return { status: 'FAILED', reason, retryable: false };
  const details = provider?.details as { retryAt?: string } | undefined;
  const scheduled = quota && details?.retryAt ? Date.parse(details.retryAt) : NaN;
  const backoff = cutoff(now, (quota ? 60_000 : 15_000) * 2 ** (runs - 1));
  return { status: 'RETRY_SCHEDULED', reason, retryAt: new Date(Math.max(scheduled || 0, backoff.getTime())).toISOString() };
}

export function createAiFeedbackQueue({ db = prisma, sampleIds, process, clock = () => new Date(),
  timeoutMs, acceptsJobs = () => true, writingEnabled = false, azureOnly = false }: {
  db?: typeof prisma; sampleIds?: string[]; process: ProcessAiFeedback; clock?: () => Date; timeoutMs?: number;
  acceptsJobs?: () => boolean; writingEnabled?: boolean; azureOnly?: boolean;
}) {
  const jobs = createAiFeedbackService(db, clock);
  const allowed = sampleIds && [...new Set(sampleIds)].map(id => Prisma.sql`${id}::uuid`);
  const sampleFilter = allowed?.length ? Prisma.sql`AND j.skill_attempt_id IN (${Prisma.join(allowed)})` : Prisma.empty;
  const processable = azureOnly ? Prisma.sql`j.mode='SPEAKING_AZURE'`
    : Prisma.sql`(j.mode IN ('SPEAKING_TRANSCRIPT','SPEAKING_AUDIO','SPEAKING_AZURE','SPEAKING_RETRANSCRIPTION') OR (${writingEnabled} AND j.mode='WRITING_TEXT'))`;

  async function expire() {
    const now = clock();
    return db.$executeRaw`WITH expired AS (
      SELECT j.id FROM ${source} JOIN public.ai_feedback_jobs j ON s.id=j.skill_attempt_id
      WHERE j.status<>'EXPIRED' AND (u.status='DELETED' OR s.status='ABANDONED' OR s.content_status IN ('DELETED','EXPIRED')
        OR (s.content_status='AVAILABLE' AND (s.content_expires_at IS NULL OR s.content_expires_at<=${now}::timestamptz)))
      ORDER BY j.id LIMIT ${maxCleanup} FOR UPDATE OF j SKIP LOCKED
    ) UPDATE public.ai_feedback_jobs j SET status='EXPIRED',
      -- Giữ band tổng, band từng phần và điểm từng tiêu chí (không nhận xét, dẫn chứng, nội dung) để band trung bình không mất.
      retained_band=CASE WHEN j.status='COMPLETED' AND jsonb_typeof(j.details->'result'->'overallBand')='number' THEN jsonb_build_object(
        'at', j.updated_at, 'overallBand', j.details->'result'->'overallBand',
        'groups', COALESCE((SELECT jsonb_agg(jsonb_build_object('sectionNumber', g->'sectionNumber', 'band', g->'band',
          'criteria', COALESCE((SELECT jsonb_agg(jsonb_build_object('code', c->'code', 'score', c->'score'))
            FROM jsonb_array_elements(g->'criteria') c), '[]'::jsonb))) FROM jsonb_array_elements(j.details->'result'->'groups') g), '[]'::jsonb))
        ELSE j.retained_band END,
      details='{}'::jsonb, previous_transcript=NULL, transcript_rows=NULL, updated_at=${now}::timestamptz,
      revision=j.revision+1, lease_until=NULL FROM expired WHERE j.id=expired.id`;
  }

  async function claim() {
    const now = clock();
    // Lần chạy cuối bị dừng giữa chừng vẫn kết thúc theo đúng giới hạn thay vì chờ mãi.
    await db.$executeRaw`UPDATE public.ai_feedback_jobs j SET status='FAILED',
      details='{"reason":"TEMPORARY_UNAVAILABLE","retryable":false}'::jsonb,
      updated_at=${now}::timestamptz, revision=revision+1, lease_until=NULL
      WHERE ${processable} ${sampleFilter} AND status='PROCESSING'
        AND run_count>=${maxRuns} AND lease_until<=${now}::timestamptz`;
    const [job] = await db.$queryRaw<Claim[]>`WITH ready AS (
      SELECT j.id, a.user_id FROM ${source} JOIN public.ai_feedback_jobs j ON s.id=j.skill_attempt_id
      WHERE ${processable} ${sampleFilter}
        AND j.exam_skill_id=s.exam_skill_id AND j.run_count<${maxRuns} AND ${available(now)} AND (
          j.status='QUEUED' OR (j.status='RETRY_SCHEDULED' AND (j.details->>'retryAt')::timestamptz<=${now}::timestamptz)
          OR (j.status='PROCESSING' AND (j.lease_until IS NULL OR j.lease_until<=${now}::timestamptz)))
      ORDER BY j.created_at,j.id LIMIT 1 FOR UPDATE OF j SKIP LOCKED
    ) UPDATE public.ai_feedback_jobs j SET status='PROCESSING', details='{}'::jsonb, updated_at=${now}::timestamptz,
      revision=j.revision+1, run_count=j.run_count+1,
      lease_until=CASE WHEN j.mode='SPEAKING_AZURE' THEN ${cutoff(now, azureExecutionMs + leaseReserveMs)}::timestamptz
        WHEN j.mode='SPEAKING_TRANSCRIPT' THEN ${cutoff(now, speakingExecutionMs + leaseReserveMs)}::timestamptz
        ELSE ${cutoff(now, executionMs + leaseReserveMs)}::timestamptz END
      FROM ready WHERE j.id=ready.id RETURNING j.id, j.skill_attempt_id AS "skillAttemptId", j.exam_skill_id AS "examSkillId",
        j.rubric_rule_id AS "rubricRuleId", j.mode, j.sections, j.revision, j.run_count AS runs, ready.user_id AS "userId",
        j.transcript_rows AS "transcriptRows"`;
    return job;
  }

  async function runOnce() {
    await expire();
    if (allowed?.length === 0 || !acceptsJobs()) return { failed: 0 };
    const job = await claim();
    if (!job) return { failed: 0 };

    const controller = new AbortController();
    const timedOut = new HttpError(503, 'FEEDBACK_JOB_TIMEOUT', 'Tác vụ chấm AI quá thời gian.');
    const inactive = () => new HttpError(410, 'AI_FEEDBACK_JOB_INACTIVE', 'Tác vụ không còn quyền xử lý bài.');
    const currentJob = (now: Date) => Prisma.sql`j.id=${job.id}::uuid AND j.revision=${job.revision} AND j.status='PROCESSING'
      AND j.lease_until>${now}::timestamptz AND s.id=j.skill_attempt_id
      AND a.user_id=${job.userId}::uuid AND s.exam_skill_id=j.exam_skill_id AND ${available(now)}`;
    const assertLive = async () => {
      controller.signal.throwIfAborted();
      const now = clock();
      const [active] = await db.$queryRaw<{ id: string }[]>`SELECT j.id
        FROM ${source}, public.ai_feedback_jobs j WHERE ${currentJob(now)}`;
      if (!active) throw inactive();
      if (!acceptsJobs()) throw new HttpError(503, 'AI_FEEDBACK_PILOT_DISABLED', 'Tính năng chấm AI đang tạm dừng.');
      controller.signal.throwIfAborted();
    };
    const publishTranscripts = async (rows: SpeakingTranscripts) => {
      controller.signal.throwIfAborted();
      const now = clock();
      const saved = await db.$executeRaw`UPDATE public.ai_feedback_jobs j
        SET transcript_rows=${JSON.stringify(speakingTranscriptsSchema.parse(rows))}::jsonb, updated_at=${now}::timestamptz
        FROM ${source} WHERE j.mode='SPEAKING_TRANSCRIPT' AND ${currentJob(now)}`;
      if (!saved) throw inactive();
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await assertLive();
      const result = await Promise.race([process(job, assertLive, controller.signal, publishTranscripts), new Promise<never>((_, reject) => {
        timer = setTimeout(() => { controller.abort(timedOut); reject(timedOut); },
          timeoutMs ?? (job.mode === 'SPEAKING_AZURE' ? azureExecutionMs : job.mode === 'SPEAKING_TRANSCRIPT' ? speakingExecutionMs : executionMs));
      })]);
      await assertLive();
      if (!await jobs.transition(job.id, job.revision, result, job.userId)) await expire();
    } catch (error) {
      if (error instanceof HttpError && error.statusCode === 410) await expire();
      else if (!await jobs.transition(job.id, job.revision, failure(error, job.runs, clock()), job.userId)) await expire();
    } finally {
      clearTimeout(timer);
      controller.abort();
    }
    return { failed: 0 };
  }

  return { runOnce };
}
