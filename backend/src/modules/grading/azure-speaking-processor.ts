import { assessAzureSpeaking } from '../../integrations/ai/azure-speaking-assessment.js';
import { supabaseRecordingStorage } from '../../integrations/storage/recording-storage.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http.js';
import { createAttemptsService } from '../attempts/attempts.service.js';
import { createAttemptsRepository } from '../attempts/attempts.repository.js';
import { matchesSavedSpeakingRecording, readSavedSpeakingAudio, signSavedSpeakingAudio, staleRecording } from '../attempts/speaking-transcript.service.js';
import type { ProcessAiFeedback } from './ai-feedback-queue.js';
import type { z } from 'zod';
import type { azureAudioClipSchema } from './ai-feedback-contract.js';

export function createAzureSpeakingProcessor({ db = prisma, storage = supabaseRecordingStorage,
  fetchAudio = fetch, assess = assessAzureSpeaking, clock = () => new Date() } = {}): ProcessAiFeedback<'SPEAKING_AZURE'> {
  const attempts = createAttemptsService({ repo: createAttemptsRepository(db), storage, clock });
  return async (job, assertLive, signal) => {
    const attempt = await attempts.getAttempt(job.userId, job.skillAttemptId);
    const [rubric] = await db.$queryRaw<{ id: string; version: number }[]>`
      SELECT id, version FROM public.grading_rules WHERE id=${job.rubricRuleId}::uuid AND skill='SPEAKING'`;
    if (attempt.examSkillId !== job.examSkillId || !rubric) {
      throw new HttpError(422, 'AI_FEEDBACK_RUBRIC_MISSING', 'Bài chưa có quy tắc chấm Speaking.');
    }
    const rows = attempt.recordings.filter(row => job.sections.some(part => row.partIndex + 1 === part) && row.status === 'UPLOADED');
    if (rows.length > 24 || rows.reduce((total, row) => total + row.durationMs, 0) > 480_000 ||
        rows.reduce((total, row) => total + row.size, 0) > 8 * 1024 * 1024) {
      throw new HttpError(422, 'AZURE_AUDIO_JOB_LIMIT', 'Phạm vi chấm vượt giới hạn 24 bản ghi, 8 MB hoặc 8 phút.');
    }
    const clips: z.infer<typeof azureAudioClipSchema>[] = [];
    for (const row of rows) {
      await assertLive();
      const revision = row.revision ?? null;
      const read = () => attempts.getSavedSpeakingRecording(job.userId, job.skillAttemptId, row.questionId, revision);
      const saved = await read();
      const mime = saved.recording.mimeType;
      if (!mime || !Number.isSafeInteger(row.size) || row.size < 1 || row.durationMs > 180_000) continue;
      const url = await signSavedSpeakingAudio(saved, storage, clock());
      try {
        const audio = await readSavedSpeakingAudio((url, init) => fetchAudio(url, {
          ...init, signal: init?.signal ? AbortSignal.any([signal, init.signal]) : signal,
        }), url, saved.recording.size, mime);
        const verify = async () => {
          await assertLive();
          if (!matchesSavedSpeakingRecording(saved, await read())) throw staleRecording();
        };
        const score = await assess(audio, verify, signal);
        await verify();
        if (score) clips.push({ questionId: row.questionId, revision, ...score });
      } catch (error) {
        if (!(error instanceof HttpError) || error.status !== 422) throw error;
      }
    }
    if (!clips.length) return { status: 'INSUFFICIENT_EVIDENCE', result: null };
    return {
      status: clips.length === rows.length && job.sections.every(part => clips.some(clip => Number(clip.questionId[1]) === part))
        ? 'COMPLETED' : 'INSUFFICIENT_EVIDENCE',
      result: { overallBand: null, groups: [], summary: 'Azure đánh giá độ chính xác phát âm và độ trôi chảy trên thang 100.',
        nextSteps: [], versions: { provider: 'AZURE', model: 'Pronunciation Assessment (en-US)',
          promptVersion: 'azure-speaking-accuracy-fluency-v1', rubricVersion: rubric.version, rubricRuleId: rubric.id },
        azureAudio: { clips } },
    };
  };
}
