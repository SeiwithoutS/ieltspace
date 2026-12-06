import { createAiFeedbackQueue } from '../modules/grading/ai-feedback-queue.js';
import { createSpeakingFeedbackProcessor } from '../modules/grading/speaking-feedback-processor.js';
import { createWritingFeedbackProcessor } from '../modules/grading/writing-feedback-processor.js';
import { createAzureSpeakingProcessor } from '../modules/grading/azure-speaking-processor.js';
import { HttpError } from '../utils/http.js';
import { startCleanupWorker } from './cleanup-worker.js';

export function startAiFeedbackWorker() {
  const speaking = createSpeakingFeedbackProcessor();
  const writing = createWritingFeedbackProcessor();
  const azure = createAzureSpeakingProcessor();
  const queue = createAiFeedbackQueue({ writingEnabled: true,
    process(job, assertLive, signal, publishTranscripts) {
      if (job.mode === 'WRITING_TEXT') return writing({ ...job, mode: job.mode }, assertLive, signal);
      if (job.mode === 'SPEAKING_AUDIO') throw new HttpError(409, 'AI_FEEDBACK_MODE_RETIRED', 'Hai phần chấm Speaking đã được tách riêng.');
      return speaking(job, assertLive, signal, publishTranscripts);
    } });
  const azureQueue = createAiFeedbackQueue({ azureOnly: true, process: (job, assertLive, signal) =>
    azure({ ...job, mode: 'SPEAKING_AZURE' }, assertLive, signal) });
  const stop = startCleanupWorker(queue.runOnce, 5_000, 'AI feedback');
  const stopAzure = startCleanupWorker(azureQueue.runOnce, 5_000, 'Azure speaking feedback');
  return async () => { await Promise.all([stop(), stopAzure()]); };
}
