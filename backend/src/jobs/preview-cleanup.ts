import { prisma } from '../lib/prisma.js';
import { previewSampleMedia } from '../modules/samples/sample-assets.service.js';
import { previewVocabularyImages } from '../modules/vocabulary/image-assets.js';
import { previewAttemptCleanup } from './attempt-cleanup.js';

try {
  if (process.argv.length !== 2) throw new Error('Unexpected arguments');
  const counts = await prisma.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY`;
    const attempts = await previewAttemptCleanup(tx);
    const samples = await previewSampleMedia(tx);
    const images = await previewVocabularyImages(tx);
    return { attempts, sampleMedia: samples.candidates, vocabularyImages: images.candidates };
  }, { timeout: 20_000 });
  console.log(JSON.stringify({ mode: 'preview', ...counts }));
} catch {
  console.error('Cleanup preview failed.');
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
