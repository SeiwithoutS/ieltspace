import { geminiFeedbackPilot } from '../../integrations/ai/gemini-feedback-pilot.js';
import { createGeminiSpeakingReviewer, SPEAKING_FEEDBACK_PROMPT_VERSION } from '../../integrations/ai/speaking-feedback.js';
import { createGeminiSpeakingRubricReviewer, speakingRubricCodes } from '../../integrations/ai/speaking-rubric.js';
import { supabaseRecordingStorage } from '../../integrations/storage/recording-storage.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http.js';
import { createAttemptsRepository } from '../attempts/attempts.repository.js';
import { createAttemptsService } from '../attempts/attempts.service.js';
import { createSavedSpeakingAudioReader } from '../attempts/speaking-audio-feedback.service.js';
import { assessSpeakingTranscript, createSpeakingTranscriptPreparation, reviewSpeakingTranscript, type TranscriptLimitation } from '../attempts/speaking-feedback.service.js';
import { calculateSpeakingBand, createSampleSpeakingRubric } from '../attempts/speaking-rubric.service.js';
import { createSavedSpeakingTranscriber } from '../attempts/speaking-transcript.service.js';
import type { AiFeedbackCriterion } from './ai-feedback-contract.js';
import type { ProcessAiFeedback } from './ai-feedback-queue.js';
import { pilotTranscriber } from './ai-feedback-pilot.js';

const combinedVersion = 'speaking-combined-v1';

export function createSpeakingFeedbackProcessor({ db = prisma, storage = supabaseRecordingStorage, fetchAudio = fetch,
  provider = pilotTranscriber, requestGemini = fetch, pilot = geminiFeedbackPilot, clock = () => new Date() } = {}): ProcessAiFeedback {
  const attempts = createAttemptsService({ repo: createAttemptsRepository(db), storage, clock });
  return async (job, assertLive, signal, publishTranscripts) => {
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

    if (job.mode === 'SPEAKING_TRANSCRIPT' || job.mode === 'SPEAKING_RETRANSCRIPTION') {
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
    }

    const versions = await loadVersions();
    pilot.assertConfigured();
    const audioReviewer = createGeminiSpeakingRubricReviewer(gemini, true);
    const transcriptReviewer = createGeminiSpeakingReviewer(gemini);
    const prepare = createSavedSpeakingAudioReader({ ...input, transcriber });
    const recheck: (() => Promise<void>)[] = [];
    let answers: { questionId: string; prompt: string; transcript: string }[] = [];
    const assess = createSampleSpeakingRubric({ attempts, reviewer: audioReviewer, audioOnly: true,
      prepare: async (...args) => {
        const clip = await prepare(...args);
        recheck.push(clip.recheck);
        if (clip.transcript) answers.push({ questionId: args[2], prompt: clip.saved.prompt, transcript: clip.transcript });
        return clip;
      },
    });
    const whole = job.sections.length === 3;
    const groups = [];
    const transcripts = [];
    let reviewed = false;
    for (const section of whole ? [undefined] : job.sections) {
      await assertLive();
      answers = [];
      const audio = await assess(job.userId, job.skillAttemptId, section);
      transcripts.push(...audio.transcripts);
      const requested = audio.coverage.filter(part => part.part === section || whole);
      const incomplete = audio.transcripts.some(row => row.status === 'UNAVAILABLE') || requested.some(part => !part.expected);
      const short = requested.some(part => answers.filter(answer => Number(answer.questionId[1]) === part.part)
        .reduce((count, answer) => count + (answer.transcript.match(/[a-z]+(?:'[a-z]+)*/gi)?.length ?? 0), 0) < part.minimumWords);
      const limitation: TranscriptLimitation | undefined = incomplete ? 'TRANSCRIPT_INCOMPLETE' : short ? 'INSUFFICIENT_LANGUAGE_SAMPLE' : undefined;
      const text = answers.length ? await reviewSpeakingTranscript(transcriptReviewer,
        { part: section ?? null, allowScores: !limitation, answers }, limitation) : [];
      reviewed ||= audio.model !== null || text.length > 0;
      const criteria = speakingRubricCodes.map(code => {
        const audioCriterion = audio.criteria.find(item => item.code === code);
        if (audioCriterion) return { code, score: audioCriterion.score,
          reason: audioCriterion.score === null ? 'AUDIO_UNUSABLE' as const : null,
          comment: audioCriterion.comment ?? 'Chưa đủ dẫn chứng từ bản ghi.',
          evidence: audioCriterion.evidence.map(({ kind, questionId, revision, startMs, endMs }) => ({
            kind, questionId, revision, startMs, endMs,
          })),
        };
        const textCriterion = text.find(item => item.code === code);
        return textCriterion ? { ...textCriterion, code } : { code, score: null,
          reason: 'TRANSCRIPT_INCOMPLETE' as const, comment: 'Chưa có bản chép lời để nhận xét.', evidence: [] };
      });
      groups.push({ sectionNumber: section ?? null, band: calculateSpeakingBand(criteria), criteria });
    }
    await Promise.all(recheck.map(check => check()));
    if (!reviewed) return { status: 'INSUFFICIENT_EVIDENCE', result: null, transcripts };
    return { status: groups.every(group => group.band !== null) ? 'COMPLETED' : 'INSUFFICIENT_EVIDENCE', transcripts, result: {
      overallBand: whole ? groups[0].band : null, nextSteps: [],
      summary: 'Gemini đánh giá bản chép lời và bản ghi trong hai phần riêng.',
      versions: { ...versions, promptVersion: combinedVersion, model: audioReviewer.model },
      speaking: { transcriptModel: transcriptReviewer.model, audioModel: audioReviewer.model },
      groups: whole ? groups.map(group => ({ ...group, band: null })) : groups,
    } };
  };
}
