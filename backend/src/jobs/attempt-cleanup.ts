import { prisma } from '../lib/prisma.js';
import { supabaseRecordingStorage } from '../integrations/storage/recording-storage.js';
import { createAttemptsRepository } from '../modules/attempts/attempts.repository.js';
import { cleanupAttemptContent } from '../modules/attempts/attempts.service.js';
import { startCleanupWorker } from './cleanup-worker.js';
import { STALE_IN_PROGRESS_HOURS } from '../modules/attempts/attempts.schemas.js';

// Đếm toàn bộ ứng viên, không giới hạn theo kích thước một lượt dọn.
export async function previewAttemptCleanup(db: Pick<typeof prisma, '$queryRaw'>, now = new Date()) {
  const stale = new Date(now.getTime() - STALE_IN_PROGRESS_HOURS * 3600_000);
  const [summary] = await db.$queryRaw<Array<{
    expired: number; abandoned: number; protectedAttempts: number; pendingFiles: number;
    audioFiles: number; recordedBytes: number; textRows: number; aiJobs: number;
  }>>`WITH ws AS (
    SELECT s.id, CASE
      WHEN s.content_status='HELD' OR EXISTS (SELECT 1 FROM public.grading_requests g
        WHERE g.skill_attempt_id=s.id AND g.status IN ('WAITING_ASSIGNMENT','ASSIGNED')) THEN 'protected'
      WHEN s.status='COMPLETED' AND (s.content_status='EXPIRED' OR
        (s.content_status='AVAILABLE' AND s.content_expires_at<=${now}::timestamptz)) THEN 'expired'
      WHEN s.status='IN_PROGRESS' AND s.content_status<>'HELD' AND s.started_at<=${stale}::timestamptz THEN 'abandoned'
    END AS reason
    FROM public.skill_attempts s JOIN public.exam_skills k ON k.id=s.exam_skill_id
    WHERE k.skill IN ('SPEAKING','WRITING')
  ), contents AS (
    SELECT c.audio_path,c.file_size,c.text_content IS NOT NULL AS has_text,c.recording_status,w.reason
    FROM public.submission_contents c JOIN ws w ON w.id=c.skill_attempt_id
  )
  SELECT count(*) FILTER (WHERE reason='protected')::int AS "protectedAttempts",
    count(*) FILTER (WHERE reason='expired')::int AS expired,
    count(*) FILTER (WHERE reason='abandoned')::int AS abandoned,
    (SELECT count(audio_path)::int FROM contents WHERE (reason IS NULL OR reason='protected') AND recording_status='DELETED') AS "pendingFiles",
    (SELECT count(audio_path)::int FROM contents WHERE reason IN ('expired','abandoned')) AS "audioFiles",
    (SELECT COALESCE(sum(file_size),0)::float8 FROM contents WHERE audio_path IS NOT NULL
      AND reason IN ('expired','abandoned')) AS "recordedBytes",
    (SELECT count(*)::int FROM contents WHERE reason IN ('expired','abandoned') AND has_text) AS "textRows",
    (SELECT count(*)::int FROM public.ai_feedback_jobs j JOIN ws w ON w.id=j.skill_attempt_id
      WHERE w.reason IN ('expired','abandoned') AND j.status<>'EXPIRED') AS "aiJobs"
  FROM ws`;
  return summary;
}

export function runAttemptCleanup() {
  return cleanupAttemptContent({ repo: createAttemptsRepository(prisma), storage: supabaseRecordingStorage });
}

/** Chạy lúc khởi động và mỗi giờ. Mỗi tiến trình chỉ xử lý một lượt dọn tại một thời điểm. */
export function startAttemptCleanupWorker(run = runAttemptCleanup, intervalMs = 3_600_000) {
  return startCleanupWorker(run, intervalMs, 'Attempt cleanup');
}
