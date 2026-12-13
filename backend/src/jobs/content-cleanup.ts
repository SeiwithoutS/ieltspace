import { startAttemptCleanupWorker } from './attempt-cleanup.js';
import { startSampleMediaCleanupWorker } from './sample-media-cleanup.js';
import { startVocabularyImageCleanupWorker } from './vocabulary-image-cleanup.js';

const workers = {
  ATTEMPT_CLEANUP_WORKER_ENABLED: startAttemptCleanupWorker,
  SAMPLE_MEDIA_CLEANUP_WORKER_ENABLED: startSampleMediaCleanupWorker,
  VOCABULARY_IMAGE_CLEANUP_WORKER_ENABLED: startVocabularyImageCleanupWorker,
};

type Flag = keyof typeof workers;

export function startContentCleanup(settings: Record<Flag, boolean>, start: Record<Flag, () => () => Promise<void>> = workers) {
  const flags = Object.keys(workers) as Flag[];
  const enabled = flags.filter(flag => settings[flag]);
  console.info('Content cleanup workers:', enabled.join(', ') || 'disabled');
  const stops = enabled.map(flag => start[flag]());
  return () => Promise.allSettled(stops.map(stop => stop()));
}
