import { createAiFeedbackQueue } from '../modules/grading/ai-feedback-queue.js';
import { createSpeakingFeedbackProcessor } from '../modules/grading/speaking-feedback-processor.js';
import { createWritingFeedbackProcessor } from '../modules/grading/writing-feedback-processor.js';
import { startCleanupWorker } from './cleanup-worker.js';

export function startAiFeedbackWorker() {
  const speaking = createSpeakingFeedbackProcessor();
  const writing = createWritingFeedbackProcessor();
  const queue = createAiFeedbackQueue({ writingEnabled: true,
    process(job, assertLive, signal, publishTranscripts) {
      if (job.mode === 'WRITING_TEXT') return writing({ ...job, mode: job.mode }, assertLive, signal);
      return speaking(job, assertLive, signal, publishTranscripts);
    } });
  return startCleanupWorker(queue.runOnce, 5_000, 'AI feedback');
}
