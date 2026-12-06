import { app } from './app.js';
import { env } from './config/env.js';
import { env as settings } from './config.js';
import { runNotificationDispatch } from './jobs/notification-dispatch.js';
import { startAttemptCleanupWorker } from './jobs/attempt-cleanup.js';
import { startSampleMediaCleanupWorker } from './jobs/sample-media-cleanup.js';
import { startVocabularyImageCleanupWorker } from './jobs/vocabulary-image-cleanup.js';
import { runGradingDispatch } from './jobs/grading-dispatch.js';
import { startCleanupWorker } from './jobs/cleanup-worker.js';
import { startAiFeedbackWorker } from './jobs/ai-feedback-worker.js';
import { createLrSessions } from './modules/attempts/lr-sessions.service.js';
import { prisma } from './lib/prisma.js';
let dispatching = false;
let gradingDispatch: Promise<void> | undefined;
function grade() {
  if (closing || gradingDispatch) return;
  gradingDispatch = runGradingDispatch().catch(() => console.error('Grading dispatch could not finish. The worker will retry.'))
    .finally(() => { gradingDispatch = undefined; });
}
async function dispatch() {
  if (dispatching || closing) return;
  dispatching = true;
  try { await runNotificationDispatch(); }
  catch { console.error('Notification dispatch failed. Pending items remain queued.'); }
  finally { dispatching = false; }
}
let closing = false;
let stopLrFinalization: ReturnType<typeof startCleanupWorker> | undefined;
let stopAttemptCleanup: ReturnType<typeof startAttemptCleanupWorker> | undefined;
let stopSampleMediaCleanup: ReturnType<typeof startSampleMediaCleanupWorker> | undefined;
let stopVocabularyImageCleanup: ReturnType<typeof startVocabularyImageCleanupWorker> | undefined;
let stopAiFeedback: ReturnType<typeof startAiFeedbackWorker>;
const server = app.listen(env.port, () => {
  console.log(`Backend: http://localhost:${env.port}/api`);
  if (!closing) stopLrFinalization = startCleanupWorker(createLrSessions(prisma).finalizeExpired, 5_000, 'LR attempt finalization');
  if (settings.NOTIFICATION_WORKER_ENABLED) void dispatch();
  if (settings.GRADING_WORKER_ENABLED) grade();
  if (settings.ATTEMPT_CLEANUP_WORKER_ENABLED && !closing) stopAttemptCleanup = startAttemptCleanupWorker();
  if (settings.SAMPLE_MEDIA_CLEANUP_WORKER_ENABLED && !closing) stopSampleMediaCleanup = startSampleMediaCleanupWorker();
  if (settings.VOCABULARY_IMAGE_CLEANUP_WORKER_ENABLED && !closing) stopVocabularyImageCleanup = startVocabularyImageCleanupWorker();
  if (!closing) stopAiFeedback = startAiFeedbackWorker();
});
const dispatchTimer = settings.NOTIFICATION_WORKER_ENABLED ? setInterval(() => void dispatch(), 30_000).unref() : undefined;
const gradingTimer = settings.GRADING_WORKER_ENABLED ? setInterval(grade, 30_000).unref() : undefined;
const shutdown = () => {
  if (closing) return;
  closing = true;
  clearInterval(dispatchTimer);
  clearInterval(gradingTimer);
  server.close(() => {
    void Promise.allSettled([
      stopLrFinalization?.(), stopAttemptCleanup?.(), stopSampleMediaCleanup?.(), stopVocabularyImageCleanup?.(), stopAiFeedback?.(), gradingDispatch,
    ]).then(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
