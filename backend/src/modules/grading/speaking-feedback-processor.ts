import { geminiFeedbackPilot } from '../../integrations/ai/gemini-feedback-pilot.js';
import { createGeminiSpeakingReviewer, SPEAKING_FEEDBACK_PROMPT_VERSION } from '../../integrations/ai/speaking-feedback.js';
import { speakingRubricCodes } from '../../integrations/ai/speaking-rubric.js';
import { supabaseRecordingStorage } from '../../integrations/storage/recording-storage.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http.js';
import { createAttemptsRepository } from '../attempts/attempts.repository.js';
import { createAttemptsService } from '../attempts/attempts.service.js';
import { assessSpeakingTranscript, createSpeakingTranscriptPreparation } from '../attempts/speaking-feedback.service.js';
import { createSavedSpeakingTranscriber } from '../attempts/speaking-transcript.service.js';
import type { ProcessAiFeedback } from './ai-feedback-queue.js';
import { pilotTranscriber } from './ai-feedback-pilot.js';

export function createSpeakingFeedbackProcessor({ db = prisma, storage = supabaseRecordingStorage, fetchAudio = fetch,
  provider = pilotTranscriber, requestGemini = fetch, pilot = geminiFeedbackPilot, clock = () => new Date() } = {}): ProcessAiFeedback {
  const attempts = createAttemptsService({ repo: createAttemptsRepository(db), storage, clock });
  return async (job, assertLive, signal, publishTranscripts) => {
    if (job.mode !== 'SPEAKING_TRANSCRIPT' && job.mode !== 'SPEAKING_RETRANSCRIPTION') {
      throw new HttpError(409, 'AI_FEEDBACK_MODE_RETIRED', 'Bản ghi âm được gửi cho giáo viên chấm.');
    }
    const loadVersions = async () => {
      const [rubric] = await db.$queryRaw<{ id: string; version: number }[]>`
        SELECT id, version FROM public.grading_rules WHERE id=${job.rubricRuleId}::uuid AND skill='SPEAKING'`;
      if (!rubric) throw new HttpError(422, 'AI_FEEDBACK_RUBRIC_MISSING', 'Bài chưa có quy tắc chấm Speaking.');
      return { rubricRuleId: rubric.id, rubricVersion: rubric.version, provider: 'GEMINI' };
    };
    const protectFetch = (request: typeof fetch): typeof fetch => async (input, init) => {
      await assertLive();
      return request(input, { ...init, signal: init?.signal ? AbortSignal.any([signal, init.signal]) : signal });
    };
    const sampleStorage = { async createDownloadUrl(path: string, ttl: number) {
      await assertLive();
      return storage.createDownloadUrl(path, ttl);
    } };
    const transcriber: typeof provider = { async transcribe(audio, name, deadline, options) {
      await assertLive();
      return provider.transcribe(audio, name, deadline ? AbortSignal.any([signal, deadline]) : signal, options);
    } };
    const input = { attempts, storage: sampleStorage, fetchAudio: protectFetch(fetchAudio), clock };
    const gemini = { pilot, request: protectFetch(requestGemini) };

    const versions = job.mode === 'SPEAKING_TRANSCRIPT' ? await loadVersions() : null;
    const prepare = createSpeakingTranscriptPreparation({ attempts,
      transcribe: createSavedSpeakingTranscriber({ ...input, provider: transcriber }) });
    const prepared = [];
    for (const part of job.sections) {
      await assertLive();
      prepared.push(await prepare(job.userId, job.skillAttemptId, part, job.transcriptRows ?? []));
    }
    const transcripts = prepared.flatMap(item => item.base.transcripts);
    if (!versions) {
      await Promise.all(prepared.map(item => item.recheck()));
      return { status: transcripts.some(row => !!row.text) ? 'COMPLETED' : 'INSUFFICIENT_EVIDENCE', result: null, transcripts };
    }
    const reviewer = createGeminiSpeakingReviewer(gemini);
    await publishTranscripts?.(transcripts);
    if (prepared.every(item => !item.answers.length)) return { status: 'INSUFFICIENT_EVIDENCE', result: null, transcripts };
    pilot.assertConfigured();
    const results = [];
    for (const item of prepared) {
      await assertLive();
      results.push(await assessSpeakingTranscript(item, reviewer));
    }
    await Promise.all(prepared.map(item => item.recheck()));
    const complete = results.every(result => result.status === 'COMPLETED');
    return { status: complete ? 'COMPLETED' : 'INSUFFICIENT_EVIDENCE', transcripts, result: {
      overallBand: null, nextSteps: [], summary: 'Nhận xét từ bản chép lời của bài Speaking.',
      versions: { ...versions, promptVersion: SPEAKING_FEEDBACK_PROMPT_VERSION, model: reviewer.model },
      groups: results.map((result, index) => result.group ?? { sectionNumber: job.sections[index], band: null,
        criteria: speakingRubricCodes.map(code => ({ code, score: null, reason: code === 'PRONUNCIATION' || code === 'FLUENCY_COHERENCE'
          ? 'AUDIO_REQUIRED' as const : 'TRANSCRIPT_INCOMPLETE' as const, comment: 'Chưa có dẫn chứng cho tiêu chí này.', evidence: [] })) }),
    } };
  };
}
