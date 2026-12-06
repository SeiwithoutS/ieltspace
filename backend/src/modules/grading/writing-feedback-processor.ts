import { z } from 'zod';
import { env } from '../../config.js';
import { geminiFeedbackPilot } from '../../integrations/ai/gemini-feedback-pilot.js';
import { createGeminiFeedbackClient, speakingFeedbackModel } from '../../integrations/ai/speaking-feedback.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http.js';
import { WRITING_DEFAULT_MIN_WORDS } from '../attempts/attempts.schemas.js';
import type { AiFeedbackCriterion } from './ai-feedback-contract.js';
import type { ProcessAiFeedback } from './ai-feedback-queue.js';
import { createAiFeedbackService } from './ai-feedback.service.js';
import { aggregationSchema, calculateReview, roundingSchema, type Criterion, type ScoreGroup } from './review-rubric.js';
import type { DownloadWritingImage } from './writing-feedback-input.js';
import { writingFeedbackInstruction, writingFeedbackPromptVersion } from './writing-feedback-rubric.js';

const criterionCodes = (task: number) => [task === 1 ? 'TASK_ACHIEVEMENT' : 'TASK_RESPONSE',
  'COHERENCE_COHESION', 'LEXICAL_RESOURCE', 'GRAMMATICAL_RANGE_ACCURACY'] as const;
const invalidOutput = () => new HttpError(502, 'INVALID_FEEDBACK_RESPONSE', 'Phản hồi chấm Writing chưa có định dạng hoặc dẫn chứng hợp lệ.');
const invalidRubric = () => new HttpError(422, 'AI_FEEDBACK_RUBRIC_MISSING', 'Quy tắc chấm Writing của bài chưa dùng được.');
const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();

const criterionOutput = z.object({
  score: z.number().int().min(0).max(9).nullable(),
  comment: z.string().trim().min(1).max(1500),
  quotes: z.array(z.string().trim().min(1).max(500)).max(3),
}).strict();
const criterionJson = { type: 'object', additionalProperties: false, required: ['score', 'comment', 'quotes'], properties: {
  score: { type: ['integer', 'null'], minimum: 0, maximum: 9 },
  comment: { type: 'string' }, quotes: { type: 'array', items: { type: 'string' }, maxItems: 3 },
} };
const relevanceValues = ['ON_TOPIC', 'OFF_TOPIC', 'UNCERTAIN'] as const;

async function loadRubric(db: Pick<typeof prisma, '$queryRaw'>, ruleId: string | null, sections: number[]) {
  if (!ruleId) throw invalidRubric();
  const [rule] = await db.$queryRaw<{ version: number; scope: string; aggregation: unknown; rounding: unknown }[]>`
    SELECT version, assessment_scope AS scope, aggregation_rules AS aggregation, rounding_rules AS rounding
    FROM public.grading_rules WHERE id=${ruleId}::uuid AND skill='WRITING'`;
  if (!rule) throw invalidRubric();
  const aggregation = aggregationSchema.safeParse(rule.aggregation);
  if (!aggregation.success || !roundingSchema.safeParse(rule.rounding).success ||
      (sections.length === 2 && rule.scope !== 'FULL_SKILL')) throw invalidRubric();
  const criteria = await db.$queryRaw<(Criterion & { order: number })[]>`
    SELECT id,name,description,weight::float8 AS weight,min_score::float8 AS minimum,max_score::float8 AS maximum,
      score_step::float8 AS step,order_no AS "order" FROM public.rubric_criteria WHERE grading_rule_id=${ruleId}::uuid ORDER BY order_no`;
  if (criteria.length !== 4 || criteria.some((item, index) => item.order !== index + 1)) throw invalidRubric();
  const groups: ScoreGroup[] = sections.map(number => ({ sectionId: String(number), number,
    weight: sections.length === 2 ? aggregation.data.tasks?.find(task => task.order === number)?.weight ?? 0 : 1 }));
  if (sections.length === 2 && (!groups[0].weight || groups[1].weight !== 2 * groups[0].weight)) throw invalidRubric();
  return { id: ruleId, version: rule.version, criteria, groups };
}

const unavailableComments = {
  MISSING_RESPONSE: 'Task này chưa có bài viết để nhận xét.',
  MISSING_PROMPT: 'Phiên bản đề đã lưu thiếu câu hỏi của Task này.',
  MISSING_TASK_IMAGE: 'Cần ảnh đề để đối chiếu số liệu và ý chính của Task 1 Academic.',
  OFF_TOPIC: 'Bài chưa đáp ứng đúng trọng tâm yêu cầu của đề.',
  INSUFFICIENT_CRITERION_EVIDENCE: 'Chưa đủ dẫn chứng để ước tính điểm.',
} as const;

export function createWritingFeedbackProcessor({ db = prisma, download, requestGemini = fetch, pilot = geminiFeedbackPilot,
  clock = () => new Date() }: {
  db?: typeof prisma; download?: DownloadWritingImage; requestGemini?: typeof fetch; pilot?: typeof geminiFeedbackPilot; clock?: () => Date;
} = {}): ProcessAiFeedback<'WRITING_TEXT'> {
  const jobs = createAiFeedbackService(db, clock);
  return async (job, assertLive, signal) => {
    const started = performance.now();
    const model = env.GEMINI_WRITING_FEEDBACK_MODEL || speakingFeedbackModel;
    await assertLive();
    const input = await jobs.prepareWritingInput(job.userId, job.skillAttemptId, { signal, download });
    if (input.examSkillId !== job.examSkillId || input.rubricRuleId !== job.rubricRuleId ||
        input.scope.sections.join(',') !== job.sections.join(',')) {
      throw new HttpError(409, 'AI_FEEDBACK_INPUT_CHANGED', 'Dữ liệu Writing không còn khớp với job đã lưu.');
    }
    const rubric = await loadRubric(db, job.rubricRuleId, job.sections);
    const request: typeof fetch = async (url, options) => {
      await assertLive();
      return requestGemini(url, { ...options, signal: options?.signal ? AbortSignal.any([signal, options.signal]) : signal });
    };
    const gemini = createGeminiFeedbackClient({ model, skill: 'Writing', pilot, request });
    const nextSteps: string[] = [];
    let totalTokens: number | null = 0;
    const groups: { sectionNumber: number; criteria: AiFeedbackCriterion[] }[] = [];

    for (const task of input.tasks) {
      const codes = criterionCodes(task.number);
      const unavailable = !task.wordCount ? 'MISSING_RESPONSE' : task.issues.includes('MISSING_PROMPT') ? 'MISSING_PROMPT' : null;
      if (unavailable) {
        groups.push({ sectionNumber: task.number, criteria: codes.map(code => ({
          code, score: null, reason: unavailable, comment: unavailableComments[unavailable], evidence: [],
        })) });
        continue;
      }
      const minWords = WRITING_DEFAULT_MIN_WORDS[task.taskKey];
      const short = task.wordCount < minWords;
      const missingImage = task.issues.includes('MISSING_TASK_IMAGE');
      const criteriaJson = Object.fromEntries(codes.map(code => [code, criterionJson]));
      const responseSchema = {
        type: 'object', additionalProperties: false, required: ['relevance', 'criteria', 'nextSteps'],
        properties: {
          relevance: { type: 'string', enum: relevanceValues },
          criteria: { type: 'object', additionalProperties: false, required: codes, properties: criteriaJson },
          nextSteps: { type: 'array', items: { type: 'string' }, maxItems: 2 },
        },
      };
      await assertLive();
      const { output, usage } = await gemini.generate(writingFeedbackInstruction(input.form, task.number), [
        { text: JSON.stringify({ form: input.form, task: task.number, prompt: task.prompt, essayType: task.essayType,
          answer: task.text, wordCount: task.wordCount, minWords, allowScores: !short,
          blockedCriterion: missingImage ? 'TASK_ACHIEVEMENT' : null }) },
        ...(task.image ? [{ inlineData: { mimeType: task.image.mimeType, data: task.image.bytes.toString('base64') } }] : []),
      ], responseSchema);
      const parsed = z.object({
        relevance: z.enum(relevanceValues),
        criteria: z.object(Object.fromEntries(codes.map(code => [code, criterionOutput]))).strict(),
        nextSteps: z.array(z.string().trim().min(1).max(500)).max(2),
      }).strict().safeParse(output);
      if (!parsed.success) throw invalidOutput();

      const source = normalize(task.text);
      let unsupported = false;
      const criteria = codes.map((code, index): AiFeedbackCriterion => {
        const rated = parsed.data.criteria[code];
        if (index === 0 && missingImage) return { code, score: null, reason: 'MISSING_TASK_IMAGE',
          comment: unavailableComments.MISSING_TASK_IMAGE, evidence: [] };
        const evidence = [...new Set(rated.quotes)].map(quote => ({ kind: 'WRITING_QUOTE' as const, sectionNumber: task.number, quote }));
        const reason = index === 0 && parsed.data.relevance === 'OFF_TOPIC' ? 'OFF_TOPIC'
          : index === 0 && parsed.data.relevance === 'UNCERTAIN' ? 'INSUFFICIENT_CRITERION_EVIDENCE'
            : short ? 'INSUFFICIENT_LANGUAGE_SAMPLE' : rated.score === null ? 'INSUFFICIENT_CRITERION_EVIDENCE' : null;
        if (rated.quotes.some(quote => !source.includes(normalize(quote))) || (reason === null && !evidence.length)) {
          unsupported = true;
          return { code, score: null, reason: reason ?? 'INSUFFICIENT_CRITERION_EVIDENCE',
            comment: 'Chưa xác minh được dẫn chứng cho tiêu chí này trong bài nộp.', evidence: [] };
        }
        return { code, score: reason ? null : rated.score, reason, comment: rated.comment, evidence };
      });
      groups.push({ sectionNumber: task.number, criteria });
      if (!unsupported) nextSteps.push(...parsed.data.nextSteps.map(step => `Task ${task.number} · ${step}`));
      totalTokens = totalTokens !== null && usage.totalTokens !== null ? totalTokens + usage.totalTokens : null;
    }

    function band(scoringGroups: ScoreGroup[]) {
      const scores = groups.filter(group => scoringGroups.some(item => item.number === group.sectionNumber)).flatMap(group =>
        group.criteria.flatMap((criterion, index) => criterion.score === null ? [] : [
          { sectionId: String(group.sectionNumber), criterionId: rubric.criteria[index].id, score: criterion.score },
        ]));
      try { return calculateReview(rubric.criteria, scoringGroups, scores, false); }
      catch { throw invalidOutput(); }
    }
    const withBands = groups.map((group, index) => ({ ...group, band: band([rubric.groups[index]]) }));
    const completed = withBands.every(group => group.band !== null);
    return {
      status: completed ? 'COMPLETED' : 'INSUFFICIENT_EVIDENCE',
      result: {
        groups: withBands, overallBand: job.sections.length === 2 && completed ? band(rubric.groups) : null,
        summary: completed ? 'Đã có điểm tham khảo cho các Task đã chọn.' : 'Mức điểm còn trống ở những tiêu chí chưa đủ căn cứ.',
        nextSteps, versions: { rubricRuleId: rubric.id, rubricVersion: rubric.version, promptVersion: writingFeedbackPromptVersion, provider: 'GEMINI', model: gemini.model },
        writing: { form: input.form, examVersion: input.versionNumber, latencyMs: Math.round(performance.now() - started), totalTokens },
      },
    };
  };
}
