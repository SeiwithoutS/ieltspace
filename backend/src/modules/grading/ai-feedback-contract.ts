import { z } from 'zod';

const id = z.string().uuid();
const time = z.string().datetime();
const text = z.string().trim().min(1).max(4000);
const band = z.number().min(0).max(9).multipleOf(0.5).nullable();
export const aiFeedbackModeSchema = z.enum(['WRITING_TEXT', 'SPEAKING_TRANSCRIPT', 'SPEAKING_AUDIO', 'SPEAKING_AZURE', 'SPEAKING_RETRANSCRIPTION']);
const questionId = z.string().regex(/^p[1-3]q\d+$/);
const revision = z.number().int().positive().max(Number.MAX_SAFE_INTEGER).nullable();
export const speakingTranscriptsSchema = z.array(z.object({
  questionId, source: z.literal('GROQ_WHISPER').nullable(), status: z.enum(['FINAL', 'UNAVAILABLE']),
  revision: revision.optional(), text: z.string().trim().min(1).max(40_000).optional(),
}).strict());
export type SpeakingTranscripts = z.infer<typeof speakingTranscriptsSchema>;
const transcripts = speakingTranscriptsSchema.optional();
const sectionNumber = z.number().int().min(1).max(3);
const writingCriteria = ['TASK_ACHIEVEMENT', 'TASK_RESPONSE', 'COHERENCE_COHESION', 'LEXICAL_RESOURCE', 'GRAMMATICAL_RANGE_ACCURACY'] as const;
const transcriptScores = ['LEXICAL_RESOURCE', 'GRAMMATICAL_RANGE_ACCURACY'] as const;
const speakingCriteria = ['FLUENCY_COHERENCE', ...transcriptScores, 'PRONUNCIATION'] as const;

export function isTranscriptScore(code: CriterionCode) {
  return transcriptScores.some(expected => expected === code);
}

export function hasTranscriptScores(criteria: readonly AiFeedbackCriterion[]) {
  return transcriptScores.every(code => criteria.some(item => item.code === code && typeof item.score === 'number'));
}

const evidence = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('WRITING_QUOTE'), sectionNumber, quote: text }).strict(),
  z.object({ kind: z.literal('TRANSCRIPT_QUOTE'), questionId, quote: text }).strict(),
  z.object({ kind: z.literal('AUDIO_RANGE'), questionId, revision: revision.optional(),
    startMs: z.number().int().nonnegative(), endMs: z.number().int().positive() }).strict(),
]);

export const aiFeedbackCriterionSchema = z.object({
  code: z.enum([...writingCriteria, 'FLUENCY_COHERENCE', 'PRONUNCIATION']),
  score: z.number().int().min(0).max(9).nullable(),
  reason: z.enum(['MISSING_RESPONSE', 'MISSING_PROMPT', 'MISSING_TASK_IMAGE', 'OFF_TOPIC', 'INSUFFICIENT_CRITERION_EVIDENCE',
    'TRANSCRIPT_INCOMPLETE', 'INSUFFICIENT_LANGUAGE_SAMPLE', 'AUDIO_REQUIRED', 'AUDIO_UNUSABLE']).nullable(),
  comment: text,
  evidence: z.array(evidence).max(4),
}).strict();
export type AiFeedbackCriterion = z.infer<typeof aiFeedbackCriterionSchema>;
type CriterionCode = AiFeedbackCriterion['code'];
const audioCriterion = (code: CriterionCode) => code === 'PRONUNCIATION' || code === 'FLUENCY_COHERENCE';

export const azureAudioClipSchema = z.object({
  questionId, revision, pronunciation: z.number().min(0).max(100), fluency: z.number().min(0).max(100),
  startMs: z.number().int().nonnegative(), endMs: z.number().int().positive(),
}).strict().refine(clip => clip.endMs > clip.startMs, 'Invalid recording range');

const result = z.object({
  overallBand: band,
  groups: z.array(z.object({ sectionNumber: sectionNumber.nullable(), band, criteria: z.array(aiFeedbackCriterionSchema).length(4),
    questionComments: z.array(z.object({ questionId, comment: text }).strict()).min(1).optional(),
  }).strict()).max(3),
  summary: text,
  nextSteps: z.array(text).max(5),
  versions: z.object({ rubricRuleId: id, rubricVersion: z.number().int().positive(), promptVersion: text, provider: text, model: text }).strict(),
  speaking: z.object({ transcriptModel: text, audioModel: text }).strict().optional(),
  azureAudio: z.object({ clips: z.array(azureAudioClipSchema).min(1) }).strict().optional(),
  writing: z.object({
    form: z.enum(['ACADEMIC', 'GENERAL']), examVersion: z.number().int().positive(),
    latencyMs: z.number().int().nonnegative(), totalTokens: z.number().int().nonnegative().nullable(),
  }).strict().optional(),
}).strict();
export { result as aiFeedbackResultSchema };

const base = z.object({
  schemaVersion: z.literal(1), skillAttemptId: id, mode: aiFeedbackModeSchema,
  scope: z.object({ kind: z.enum(['FULL_SKILL', 'SECTION']), sections: z.array(sectionNumber).min(1).max(3) }).strict(),
});
const job = base.extend({ jobId: id, updatedAt: time });
const retainedScores = z.object({
  overallBand: band,
  groups: z.array(z.object({
    sectionNumber: sectionNumber.nullable(), band,
    criteria: z.array(aiFeedbackCriterionSchema.pick({ code: true, score: true })).max(4),
  }).strict()).max(3),
}).strict();
export const retainedFeedbackSchema = result.pick({ overallBand: true, groups: true, summary: true, nextSteps: true })
  .refine(value => value.groups.length > 0 && value.groups.every(group =>
    group.criteria.every(item => item.evidence.every(entry => entry.kind !== 'AUDIO_RANGE'))));
const activeJob = job.extend({ previousTranscript: z.object({ result, transcripts }).strict().optional() });

export const aiFeedbackResponseSchema = z.discriminatedUnion('status', [
  base.extend({ status: z.literal('NOT_REQUESTED'), jobId: z.null() }).strict(),
  activeJob.extend({ status: z.literal('QUEUED') }).strict(),
  activeJob.extend({ status: z.literal('PROCESSING'), transcripts }).strict(),
  activeJob.extend({ status: z.literal('RETRY_SCHEDULED'), reason: z.enum(['QUOTA_LIMIT', 'TEMPORARY_UNAVAILABLE']), retryAt: time, transcripts }).strict(),
  activeJob.extend({ status: z.literal('FAILED'), reason: z.enum(['TEMPORARY_UNAVAILABLE', 'INPUT_UNAVAILABLE', 'INVALID_PROVIDER_RESPONSE',
    'BUDGET_EXHAUSTED', 'PROVIDER_UNAVAILABLE', 'QUOTA_LIMIT']), retryable: z.boolean(), transcripts }).strict(),
  job.extend({ status: z.literal('EXPIRED'), retainedScores: retainedScores.optional(), retainedFeedback: retainedFeedbackSchema.optional() }).strict(),
  job.extend({ status: z.literal('COMPLETED'), result: result.nullable(), transcripts }).strict(),
  activeJob.extend({ status: z.literal('INSUFFICIENT_EVIDENCE'), result: result.nullable(), transcripts }).strict(),
]).superRefine((response, ctx) => {
  const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });
  const writing = response.mode === 'WRITING_TEXT';
  const transcript = response.mode === 'SPEAKING_TRANSCRIPT';
  const retranscription = response.mode === 'SPEAKING_RETRANSCRIPTION';
  const scope = response.scope.sections;
  const count = writing ? 2 : 3;
  const full = response.scope.kind === 'FULL_SKILL';
  if ('previousTranscript' in response && response.previousTranscript && response.mode !== 'SPEAKING_AUDIO') {
    issue(['previousTranscript'], 'Previous transcript feedback requires audio mode.');
  }
  if (scope.some((section, index) => section > count || (index > 0 && section <= scope[index - 1])) || full !== (scope.length === count)) {
    issue(['scope'], 'Sections must be in scope, unique, ordered and match the declared scope.');
  }
  const rows = 'transcripts' in response ? response.transcripts : undefined;
  if (rows && ((response.mode !== 'SPEAKING_AUDIO' && !transcript && !retranscription) || (!('result' in response) && !transcript) ||
      new Set(rows.map(row => row.questionId)).size !== rows.length || rows.some(row =>
        !scope.includes(Number(row.questionId[1])) || (row.status === 'FINAL' && row.source === null) ||
        (row.text !== undefined && ((!transcript && !retranscription) || row.status !== 'FINAL' || row.revision === undefined))))) {
    issue(['transcripts'], 'Transcript sources must belong to distinct Speaking questions in scope.');
  }
  if (!('result' in response)) return;
  if (retranscription) {
    if (response.result !== null || !rows?.length ||
        (response.status === 'COMPLETED') !== rows.some(row => !!row.text)) {
      issue(['result'], 'Retranscription returns saved text without a grading result.');
    }
    return;
  }
  if (response.status === 'COMPLETED' && !response.result) issue(['result'], 'Completed feedback requires a result.');
  if (!response.result) return;
  const azure = response.result.azureAudio;
  if (response.mode === 'SPEAKING_AZURE') {
    if (!azure || response.result.groups.length || response.result.overallBand !== null || response.result.writing ||
        response.result.speaking || response.transcripts || response.result.versions.provider !== 'AZURE' ||
        new Set(azure.clips.map(clip => clip.questionId)).size !== azure.clips.length ||
        azure.clips.some(clip => !scope.includes(Number(clip.questionId[1])))) {
      issue(['result'], 'Azure audio stores only in-scope provider scores on the original scale.');
    }
    return;
  }
  if (azure) issue(['result', 'azureAudio'], 'Azure metrics require Azure Audio mode.');
  const { overallBand, groups } = response.result;
  if (!writing && response.result.writing) issue(['result', 'writing'], 'Writing metadata requires Writing mode.');
  const combined = !!response.result.speaking;
  if (combined && !transcript && response.mode !== 'SPEAKING_AUDIO') issue(['result', 'speaking'], 'Combined metadata requires Speaking mode.');
  // Kết quả cũ có thể chứa cả điểm bản ghi trong job SPEAKING_TRANSCRIPT.
  const transcriptOnly = transcript && !combined;
  const wholeSpeaking = full && response.mode === 'SPEAKING_AUDIO';
  const expectedGroups = wholeSpeaking ? [null] : scope;
  if (groups.length !== expectedGroups.length || groups.some((group, index) => group.sectionNumber !== expectedGroups[index])) {
    issue(['result', 'groups'], 'Result groups must match the assessed scope.');
  }
  const complete = groups.every(group => group.criteria.every(item => item.score !== null));
  const enoughEvidence = groups.every(group => group.criteria.every(item => item.score !== null || (transcriptOnly && audioCriterion(item.code))));
  if ((response.status === 'COMPLETED') !== enoughEvidence) issue(['status'], 'Completion requires evidence for all criteria scored by the mode.');
  if ((overallBand !== null) !== (full && complete && !transcriptOnly && response.status === 'COMPLETED')) {
    issue(['result', 'overallBand'], 'A full band requires a completed full-skill assessment with all criteria.');
  }
  groups.forEach((group, index) => {
    const groupPath = ['result', 'groups', index];
    if (group.questionComments) {
      const answers = rows?.filter(row => Number(row.questionId[1]) === group.sectionNumber && row.text && /\p{L}/u.test(row.text));
      const ids = new Set(group.questionComments.map(item => item.questionId));
      if (!transcriptOnly || !answers || ids.size !== group.questionComments.length ||
          answers.length !== ids.size || answers.some(answer => !ids.has(answer.questionId))) {
        issue([...groupPath, 'questionComments'], 'Comments must match the transcribed answers in this Part.');
      }
    }
    const expectedCriteria: readonly CriterionCode[] = writing
      ? writingCriteria.filter(code => code !== (group.sectionNumber === 1 ? 'TASK_RESPONSE' : 'TASK_ACHIEVEMENT'))
      : speakingCriteria;
    const codes = new Set(group.criteria.map(item => item.code));
    if (expectedCriteria.some(code => !codes.has(code))) issue([...groupPath, 'criteria'], 'Expected one score per rubric criterion.');
    const groupComplete = group.criteria.every(item => item.score !== null);
    if ((group.band !== null) !== (groupComplete && !transcriptOnly && !wholeSpeaking)) issue([...groupPath, 'band'], 'A section band requires a complete section rubric.');
    group.criteria.forEach((item, scoreIndex) => {
      const path = [...groupPath, 'criteria', scoreIndex];
      if ((item.score === null) !== (item.reason !== null)) issue(path, 'An unscored criterion requires a reason.');
      if (item.score !== null && !item.evidence.length) issue([...path, 'evidence'], 'A score requires evidence.');
      if (transcriptOnly && audioCriterion(item.code) && (item.score !== null || (item.reason !== 'AUDIO_REQUIRED' && item.reason !== 'AUDIO_UNUSABLE'))) {
        issue(path, 'Transcript-only feedback cannot score these audio criteria.');
      }
      item.evidence.forEach((entry, evidenceIndex) => {
        const section = entry.kind === 'WRITING_QUOTE' ? entry.sectionNumber : Number(entry.questionId[1]);
        if (writing !== (entry.kind === 'WRITING_QUOTE') || !scope.includes(section) ||
            (group.sectionNumber !== null && group.sectionNumber !== section) ||
            (combined && entry.kind !== (audioCriterion(item.code) ? 'AUDIO_RANGE' : 'TRANSCRIPT_QUOTE')) ||
            (entry.kind === 'AUDIO_RANGE' && (transcriptOnly || entry.endMs <= entry.startMs))) {
          issue([...path, 'evidence', evidenceIndex], 'Evidence must belong to the assessed source and section.');
        }
      });
    });
  });
});

export type AiFeedbackResponse = z.infer<typeof aiFeedbackResponseSchema>;
