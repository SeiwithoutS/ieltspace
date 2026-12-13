import { z } from 'zod';
import { invalidSpeakingFeedback, SPEAKING_FEEDBACK_PROMPT_VERSION, type SpeakingFeedbackReviewer,
  type SpeakingReviewInput } from '../../integrations/ai/speaking-feedback.js';
import { HttpError } from '../../utils/http.js';
import type { AiFeedbackCriterion, SpeakingTranscripts } from '../grading/ai-feedback-contract.js';
import type { createAttemptsService } from './attempts.service.js';
import { matchesSavedSpeakingRecording, type createSavedSpeakingTranscriber } from './speaking-transcript.service.js';

export const sampleSpeakingFeedbackInput = z.object({}).strict();
type Attempts = Pick<ReturnType<typeof createAttemptsService>, 'getAttempt' | 'getSpeakingContent' | 'getSavedSpeakingRecording'>;

const comment = z.object({
  comment: z.string().trim().min(1).max(1500),
  evidence: z.array(z.object({ questionId: z.string(), quote: z.string().trim().min(1).max(500) }).strict()).min(1).max(3),
}).strict();
const score = comment.extend({ score: z.number().int().min(0).max(9).nullable() });
const providerOutput = z.object({ lexical: score, grammar: score, coherence: comment,
  questionComments: z.record(z.string().trim().min(1).max(1500)).optional() }).strict();
const normalize = (value: string) => value.replace(/\s+/g, ' ');
const stale = () => new HttpError(409, 'RECORDING_REVISION_CHANGED', 'Bản ghi đã thay đổi. Hãy tải lại thông tin bài.');
export type TranscriptLimitation = 'TRANSCRIPT_INCOMPLETE' | 'INSUFFICIENT_LANGUAGE_SAMPLE';

export async function reviewSpeakingTranscript(reviewer: SpeakingFeedbackReviewer,
  input: SpeakingReviewInput, limitation?: TranscriptLimitation) {
  if (input.answers.reduce((length, answer) => length + answer.transcript.length + answer.prompt.length, 0) > 40_000) {
    throw new HttpError(422, 'TRANSCRIPT_TOO_LARGE', 'Nội dung vượt giới hạn nhận xét bản chép lời.');
  }
  const response = providerOutput.safeParse(await reviewer.review(input));
  if (!response.success) throw invalidSpeakingFeedback();
  const byQuestion = new Map(input.answers.map(answer => [answer.questionId, normalize(answer.transcript)]));
  const evidence = (value: z.infer<typeof comment>) => value.evidence.map(entry => {
    if (!byQuestion.get(entry.questionId)?.includes(normalize(entry.quote))) throw invalidSpeakingFeedback();
    return { kind: 'TRANSCRIPT_QUOTE' as const, ...entry };
  });
  const scored = (code: AiFeedbackCriterion['code'], value: z.infer<typeof score>): AiFeedbackCriterion => {
    const quotes = evidence(value);
    const coversParts = input.part !== null || new Set(quotes.map(quote => quote.questionId[1])).size === 3;
    const estimate = input.allowScores && coversParts ? value.score : null;
    return { code, score: estimate, reason: estimate === null ? limitation ?? 'INSUFFICIENT_CRITERION_EVIDENCE' : null,
      comment: value.comment, evidence: quotes };
  };
  const { lexical, grammar, coherence, questionComments } = response.data;
  const multiple = input.part !== null && input.answers.length > 1;
  if (multiple && (!questionComments || Object.keys(questionComments).length !== byQuestion.size ||
      input.answers.some(({ questionId }) => !questionComments[questionId]))) throw invalidSpeakingFeedback();
  const criteria = [
    { code: 'FLUENCY_COHERENCE', score: null, reason: 'AUDIO_REQUIRED', comment: coherence.comment, evidence: evidence(coherence) },
    scored('LEXICAL_RESOURCE', lexical),
    scored('GRAMMATICAL_RANGE_ACCURACY', grammar),
    { code: 'PRONUNCIATION', score: null, reason: 'AUDIO_REQUIRED', comment: 'Cần nghe bản ghi để nhận xét phát âm.', evidence: [] },
  ] satisfies AiFeedbackCriterion[];
  return { criteria, ...(multiple && questionComments ? { questionComments: input.answers.map(({ questionId }) =>
    ({ questionId, comment: questionComments[questionId] })) } : {}) };
}

export function createSpeakingTranscriptPreparation({ attempts, transcribe }: {
  attempts: Attempts;
  transcribe: ReturnType<typeof createSavedSpeakingTranscriber>;
}) {
  return async (userId: string, attemptId: string, part: number, cached: SpeakingTranscripts = []) => {
    const readAttempt = async () => {
      const attempt = await attempts.getAttempt(userId, attemptId);
      if (attempt.skill !== 'SPEAKING' || attempt.mode !== 'PRACTICE') {
        throw new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Không tìm thấy lượt làm bài.');
      }
      if (attempt.status !== 'COMPLETED') {
        throw new HttpError(409, 'ATTEMPT_NOT_COMPLETED', 'Cần lưu lượt luyện trước khi nhận xét.');
      }
      if (attempt.contentStatus !== 'HELD' && (attempt.contentStatus !== 'AVAILABLE' || !attempt.contentExpiresAt)) {
        throw new HttpError(410, 'CONTENT_EXPIRED', 'Nội dung đã hết hạn lưu.');
      }
      if (attempt.sections && !attempt.sections.includes(part)) {
        throw new HttpError(404, 'PART_NOT_FOUND', 'Không tìm thấy Part trong phạm vi lượt luyện.');
      }
      return attempt;
    };

    const attempt = await readAttempt();
    const content = await attempts.getSpeakingContent(attempt.examSkillId, { userId, id: attemptId });
    const section = content.parts[part - 1];
    const prompts = (section?.kind === 'qs' ? section.questions : [section?.cue.text ?? '']).filter(text => text.trim());
    if (!prompts.length) throw new HttpError(404, 'PART_NOT_FOUND', 'Không tìm thấy câu hỏi trong Part này.');

    const selected = attempt.recordings.filter(row => row.partIndex === part - 1);
    const readSaved = (row: typeof selected[number]) => attempts.getSavedSpeakingRecording(userId, attemptId, row.questionId, row.revision ?? null);
    const saved = await Promise.all(selected.map(async row => ({ row, snapshot: await readSaved(row) })));

    const transcripts: Pick<Awaited<ReturnType<typeof transcribe>>, 'questionId' | 'prompt' | 'revision' | 'source' | 'status' | 'text'>[] = [];
    for (const { row, snapshot } of saved) {
      const existing = cached.find(item => item.questionId === row.questionId && item.revision === snapshot.revision && item.text);
      transcripts.push(existing?.text ? {
        questionId: row.questionId, prompt: snapshot.prompt, revision: snapshot.revision,
        source: 'GROQ_WHISPER', status: 'FINAL', text: existing.text,
      } : await transcribe(userId, attemptId, row.questionId, { revision: snapshot.revision }));
    }
    const recheck = async () => {
      const current = await readAttempt();
      const currentPart = current.recordings.filter(row => row.partIndex === part - 1);
      if (current.examSkillId !== attempt.examSkillId || currentPart.length !== saved.length) throw stale();
      await Promise.all(saved.map(async ({ row, snapshot }) => {
        if (!matchesSavedSpeakingRecording(snapshot, await readSaved(row))) throw stale();
      }));
    };
    await recheck();

    const answers = transcripts.flatMap(({ questionId, prompt, text }) => text && /\p{L}/u.test(text)
      ? [{ questionId, prompt, transcript: text }] : [])
      .sort((left, right) => Number(left.questionId.slice(3)) - Number(right.questionId.slice(3)));
    const wordCount = answers.reduce((count, answer) => count + (answer.transcript.match(/[a-z]+(?:'[a-z]+)*/gi)?.length ?? 0), 0);
    const warnings: TranscriptLimitation[] = [];
    if (answers.length < prompts.length) warnings.push('TRANSCRIPT_INCOMPLETE');
    // Pilot threshold for criterion estimates. It is not an IELTS rule.
    if (wordCount < 30) warnings.push('INSUFFICIENT_LANGUAGE_SAMPLE');
    const base = {
      schemaVersion: 1 as const, mode: 'SPEAKING_TRANSCRIPT' as const, skillAttemptId: attemptId, examSkillId: attempt.examSkillId,
      scope: { kind: 'SECTION' as const, sections: [part] }, overallBand: null, warnings,
      coverage: { expectedQuestions: prompts.length, transcribedQuestions: answers.length, wordCount,
        recordings: transcripts.map(({ questionId, revision, source, status }) => ({ questionId, revision, source, status })) },
      transcripts: prompts.map((_, index) => {
        const questionId = `p${part}q${index}`;
        const row = transcripts.find(entry => entry.questionId === questionId);
        return { questionId, source: row?.source ?? null, status: row?.status ?? 'UNAVAILABLE' as const,
          ...(row?.text ? { text: row.text, revision: row.revision } : {}) };
      }),
    };
    return { base, answers, recheck };
  };
}

export async function assessSpeakingTranscript(prepared: Awaited<ReturnType<ReturnType<typeof createSpeakingTranscriptPreparation>>>,
  reviewer: SpeakingFeedbackReviewer) {
  const { base, answers, recheck } = prepared;
  if (!answers.length) return { status: 'INSUFFICIENT_EVIDENCE' as const, group: null, versions: null };
  const review = await reviewSpeakingTranscript(reviewer, { part: base.scope.sections[0], allowScores: !base.warnings.length, answers }, base.warnings[0]);
  await recheck();
  return { status: review.criteria[1].score !== null && review.criteria[2].score !== null ? 'COMPLETED' as const : 'INSUFFICIENT_EVIDENCE' as const,
    group: { sectionNumber: base.scope.sections[0], band: null, ...review },
    versions: { promptVersion: SPEAKING_FEEDBACK_PROMPT_VERSION, provider: 'GEMINI', model: reviewer.model } };
}

export function createSampleSpeakingFeedback({ reviewer, ...input }: Parameters<typeof createSpeakingTranscriptPreparation>[0] &
  { reviewer: SpeakingFeedbackReviewer }) {
  const prepare = createSpeakingTranscriptPreparation(input);
  return async (userId: string, attemptId: string, part: number) => {
    const prepared = await prepare(userId, attemptId, part);
    const { base } = prepared;
    return { ...base, transcripts: base.transcripts.map(({ questionId, source, status }) => ({ questionId, source, status })),
      ...await assessSpeakingTranscript(prepared, reviewer) };
  };
}
