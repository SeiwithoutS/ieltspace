import { z } from 'zod';
import { speakingAudioCodes, speakingRubricCodes, speakingRubricVersion, type SpeakingRubricReviewer } from '../../integrations/ai/speaking-rubric.js';
import { invalidSpeakingFeedback } from '../../integrations/ai/speaking-feedback.js';
import { HttpError } from '../../utils/http.js';
import { calculateReview } from '../grading/review-rubric.js';
import type { createAttemptsService } from './attempts.service.js';
import type { createSampleSpeakingAudioFeedback } from './speaking-audio-feedback.service.js';
import { staleRecording } from './speaking-transcript.service.js';

const part = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export const sampleSpeakingRubricInput = z.object({ part: part.optional() }).strict();
type Part = z.infer<typeof part>;
type Attempts = Pick<ReturnType<typeof createAttemptsService>, 'getAttempt' | 'getSpeakingContent'>;
type Audio = Awaited<ReturnType<ReturnType<typeof createSampleSpeakingAudioFeedback>['prepare']>>;
const minimumWords = { 1: 30, 2: 50, 3: 30 } as const;
const allParts = [1, 2, 3] as const;
const maxBytes = 8 * 1024 * 1024;
const maxMs = 480_000;
const maxRecordings = 24;
const scoringCriteria = speakingRubricCodes.map(code => ({ id: code, name: code, description: null, weight: 1, minimum: 0, maximum: 9, step: 1 }));
const scoringGroup = [{ sectionId: null, number: null, weight: 1 }];
const sampleLimit = () => new HttpError(422, 'RUBRIC_SAMPLE_LIMIT', 'Phạm vi mẫu vượt giới hạn 24 bản ghi, 8 MB hoặc 8 phút.');
const criterionSchema = z.object({ score: z.number().int().min(1).max(9).nullable(), comment: z.string().trim().min(1).max(1500),
  evidence: z.array(z.object({ questionId: z.string(), windowId: z.number().int().positive(), note: z.string().trim().max(500) }).strict()).max(3) }).strict();
const providerOutput = z.object({ FLUENCY_COHERENCE: criterionSchema, LEXICAL_RESOURCE: criterionSchema,
  GRAMMATICAL_RANGE_ACCURACY: criterionSchema, PRONUNCIATION: criterionSchema }).strict();
const audioOutput = providerOutput.pick({ FLUENCY_COHERENCE: true, PRONUNCIATION: true });

export function calculateSpeakingBand(criteria: { code: (typeof speakingRubricCodes)[number]; score: number | null }[]) {
  const scores = criteria.flatMap(item => item.score === null ? [] : [{ sectionId: null, criterionId: item.code, score: item.score }]);
  return calculateReview(scoringCriteria, scoringGroup, scores, false);
}

export function createSampleSpeakingRubric({ attempts, prepare, reviewer, audioOnly = false }: {
  attempts: Attempts;
  prepare: ReturnType<typeof createSampleSpeakingAudioFeedback>['prepare'];
  reviewer: SpeakingRubricReviewer;
  audioOnly?: boolean;
}) {
  const codes = audioOnly ? speakingAudioCodes : speakingRubricCodes;
  return async (userId: string, attemptId: string, section?: Part) => {
    const requestedParts = section ? [section] : [...allParts];
    const readAttempt = async () => {
      const attempt = await attempts.getAttempt(userId, attemptId);
      if (attempt.skill !== 'SPEAKING' || attempt.mode !== 'PRACTICE') throw new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Không tìm thấy lượt luyện Speaking.');
      if (attempt.status !== 'COMPLETED') throw new HttpError(409, 'ATTEMPT_NOT_COMPLETED', 'Cần lưu lượt luyện trước khi chấm thử.');
      if (attempt.contentStatus !== 'HELD' && (attempt.contentStatus !== 'AVAILABLE' || !attempt.contentExpiresAt)) {
        throw new HttpError(410, 'CONTENT_EXPIRED', 'Nội dung đã hết hạn lưu.');
      }
      if (section && attempt.sections && !attempt.sections.includes(section)) throw new HttpError(404, 'PART_NOT_FOUND', 'Part không thuộc lượt luyện này.');
      return attempt;
    };
    const attempt = await readAttempt();
    const exam = await attempts.getSpeakingContent(attempt.examSkillId, { userId, id: attemptId });
    const partCoverage = requestedParts.map(part => {
      const content = exam.parts[part - 1];
      const prompts = (content?.kind === 'qs' ? content.questions : [content?.cue.text ?? '']).filter(text => text.trim());
      const questionIds = prompts.map((_, index) => `p${part}q${index}`);
      return { part, questionIds, selected: !attempt.sections || attempt.sections.includes(part) };
    });
    const selectRows = (current: typeof attempt) => current.recordings.filter(row => partCoverage.some(part =>
      part.selected && row.partIndex === part.part - 1 && part.questionIds.includes(row.questionId)));
    const rows = selectRows(attempt);
    if (rows.some(row => row.status === 'PENDING')) throw new HttpError(409, 'RECORDING_NOT_UPLOADED', 'Phạm vi chấm còn bản ghi chưa tải lên xong.');
    const uploaded = rows.filter(row => row.status === 'UPLOADED')
      .sort((left, right) => left.partIndex - right.partIndex || Number(left.questionId.slice(3)) - Number(right.questionId.slice(3)));
    if (uploaded.length > maxRecordings || uploaded.reduce((sum, row) => sum + row.size, 0) > maxBytes ||
        uploaded.reduce((sum, row) => sum + row.durationMs, 0) > maxMs) throw sampleLimit();

    const prepared = new Map<string, Audio>();
    const unusable = new Set<string>();
    let measuredDuration = 0;
    for (const row of uploaded) {
      try {
        const audio = await prepare(userId, attemptId, row.questionId, row.revision ?? null);
        if (audio.saved.examSkillId !== attempt.examSkillId || audio.saved.part !== row.partIndex + 1) throw staleRecording();
        measuredDuration += audio.durationMs;
        if (measuredDuration > maxMs) throw sampleLimit();
        prepared.set(row.questionId, audio);
      } catch (error) {
        if (!(error instanceof HttpError) || error.status !== 422 || error.code === 'RUBRIC_SAMPLE_LIMIT') throw error;
        unusable.add(row.questionId);
      }
    }
    const signature = (current: typeof attempt) => JSON.stringify([current.examSkillId, current.sections,
      selectRows(current).map(row => JSON.stringify(row)).sort()]);
    const recheck = async () => {
      if (signature(await readAttempt()) !== signature(attempt)) throw staleRecording();
      await Promise.all([...prepared.values()].map(audio => audio.recheck()));
    };
    await recheck();

    const clips = [...prepared].flatMap(([questionId, audio]) => audio.transcript && audio.windows.length ? [{ questionId,
      part: audio.saved.part, prompt: audio.saved.prompt, transcript: audio.transcript, windows: audio.windows,
      audio: audio.audio, mimeType: audio.mimeType, durationMs: audio.durationMs }] : []);
    const coverage = partCoverage.map(({ part, questionIds, selected }) => {
      const usable = clips.filter(clip => clip.part === part);
      const words = usable.reduce((count, clip) => count + clip.windows.filter(window => window.type === 'SPEECH')
        .reduce((sum, window) => sum + (window.text.match(/[a-z]+(?:'[a-z]+)*/gi)?.length ?? 0), 0), 0);
      const missingQuestions = questionIds.filter(id => !rows.some(row => row.questionId === id));
      const unusableQuestions = questionIds.filter(id => unusable.has(id) || (prepared.has(id) && !usable.some(clip => clip.questionId === id)));
      const reason = !selected ? 'PART_NOT_SELECTED' : !questionIds.length ? 'PART_HAS_NO_QUESTIONS'
        : missingQuestions.length ? 'MISSING_RECORDINGS' : unusableQuestions.length || usable.length !== questionIds.length ? 'UNUSABLE_AUDIO'
        : words < minimumWords[part] ? 'SAMPLE_TOO_SHORT' : null;
      return { part, expected: questionIds.length, usable: usable.length, words, minimumWords: minimumWords[part], missingQuestions, unusableQuestions, reason };
    });

    const transcripts = partCoverage.flatMap(({ questionIds }) => questionIds.map(questionId => ({
      questionId, source: prepared.has(questionId) ? 'GROQ_WHISPER' as const : null,
      status: prepared.get(questionId)?.transcript ? 'FINAL' as const : 'UNAVAILABLE' as const,
    })));
    const base = { schemaVersion: 1 as const, skillAttemptId: attemptId, examSkillId: attempt.examSkillId, mode: 'SPEAKING_AUDIO' as const,
      section: section ?? null, coverage, transcripts, rubricVersion: speakingRubricVersion };
    if (!clips.length) return { ...base, status: 'INSUFFICIENT_EVIDENCE' as const, overallBand: null, sectionBand: null, model: null,
      criteria: codes.map(code => ({ code, score: null, reason: 'PART_COVERAGE' as const, comment: null, evidence: [] })) };
    const allowScores = coverage.every(part => part.reason === null);
    const { output } = await reviewer.review(requestedParts, allowScores, clips);
    const parsed = (audioOnly ? audioOutput : providerOutput).safeParse(output);
    if (!parsed.success) throw invalidSpeakingFeedback();
    const rated: Partial<z.infer<typeof providerOutput>> = parsed.data;
    const criteria = codes.map(code => {
      const item = rated[code];
      if (!item) throw invalidSpeakingFeedback();
      const language = code === 'LEXICAL_RESOURCE' || code === 'GRAMMATICAL_RANGE_ACCURACY';
      const evidence = item.evidence.map(({ questionId, windowId, note }) => {
        const audio = prepared.get(questionId);
        const window = audio?.windows[windowId - 1];
        if (!audio?.transcript || !window || (!language && !note) || (window.type === 'PAUSE' && code !== 'FLUENCY_COHERENCE')) throw invalidSpeakingFeedback();
        return { kind: 'AUDIO_RANGE' as const, questionId, part: audio.saved.part, revision: audio.saved.revision,
          startMs: window.startMs, endMs: window.endMs, note: language ? '' : note, ...(language ? { quote: window.text } : {}) };
      });
      const parts = new Set(evidence.map(range => range.part));
      const score = allowScores && requestedParts.every(part => parts.has(part)) ? item.score : null;
      return { code, score, reason: score !== null ? null : !allowScores ? 'PART_COVERAGE' as const : 'CRITERION_EVIDENCE' as const,
        comment: evidence.length ? item.comment : null, evidence };
    });
    await recheck();
    const band = calculateSpeakingBand(criteria);
    return { ...base, status: band === null ? 'INSUFFICIENT_EVIDENCE' as const : 'COMPLETED' as const,
      overallBand: section ? null : band, sectionBand: section ? band : null, model: reviewer.model, criteria };
  };
}
