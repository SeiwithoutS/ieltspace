import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { aiFeedbackResponseSchema } from '../dist/modules/grading/ai-feedback-contract.js';
import { calculateReview } from '../dist/modules/grading/review-rubric.js';
import { differences, mean } from './calibration-metrics.mjs';

const codes = task => [task === 1 ? 'TASK_ACHIEVEMENT' : 'TASK_RESPONSE',
  'COHERENCE_COHESION', 'LEXICAL_RESOURCE', 'GRAMMATICAL_RANGE_ACCURACY'];
const alias = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
const grade = z.number().min(0).max(9).multipleOf(0.5);
const teacherTask = task => z.object(Object.fromEntries(codes(task).map(code => [code, grade]))).strict();
const teacher = z.object({
  id: alias, task1: teacherTask(1).optional(), task2: teacherTask(2).optional(),
}).strict();
const sample = z.object({
  id: alias, form: z.enum(['ACADEMIC', 'GENERAL']), variant: z.boolean().default(false),
  teachers: z.array(teacher).max(2), response: aiFeedbackResponseSchema,
}).strict().superRefine(({ teachers, form, response }, context) => {
  const final = ['COMPLETED', 'INSUFFICIENT_EVIDENCE', 'FAILED'].includes(response.status);
  const formMatches = !('result' in response) || !response.result?.writing || response.result.writing.form === form;
  if (new Set(teachers.map(item => item.id)).size !== teachers.length || response.mode !== 'WRITING_TEXT' || !final || !formMatches) {
    context.addIssue({ code: 'custom', message: 'Writing samples require distinct raters and a final result for the same form.' });
  }
});

function teacherBand(groups) {
  if (!groups.length || groups.some(group => !group.criteria)) return null;
  const criteria = ['task', 'coherence', 'lexical', 'grammar'].map(id => ({
    id, name: id, description: null, weight: 1, minimum: 0, maximum: 9, step: 0.25,
  }));
  const scoreGroups = groups.map(({ task }) => ({ sectionId: String(task), number: task, weight: task }));
  const scores = groups.flatMap(({ task, criteria: grades }) => codes(task).map((code, index) => ({
    sectionId: String(task), criterionId: criteria[index].id, score: grades[code],
  })));
  return calculateReview(criteria, scoreGroups, scores, false);
}

function compare(row) {
  const { response, teachers } = row;
  const result = 'result' in response ? response.result : null;
  const tasks = response.scope.sections.map(task => {
    const key = `task${task}`;
    const [first, second] = teachers;
    const reference = first?.[key] && second?.[key] ? Object.fromEntries(codes(task)
      .map(code => [code, (first[key][code] + second[key][code]) / 2])) : null;
    const rated = result?.groups.find(group => group.sectionNumber === task);
    return {
      task, reference, referenceBand: teacherBand([{ task, criteria: reference }]), aiBand: rated?.band ?? null,
      scores: Object.fromEntries((rated?.criteria ?? []).map(item => [item.code, item.score])),
      insufficient: response.status !== 'FAILED' && (!rated || rated.criteria.some(item => item.score === null)),
    };
  });
  return { ...row, tasks, aiBand: result?.overallBand ?? null, metrics: result?.writing,
    referenceBand: tasks.length === 2 ? teacherBand(tasks.map(item => ({ task: item.task, criteria: item.reference }))) : null };
}

const overallBand = rows => differences(rows, row => row.referenceBand, row => row.aiBand);
function summarize(rows) {
  const full = rows.filter(row => row.tasks.length === 2);
  const evaluated = rows.filter(row => row.response.status !== 'FAILED');
  const latency = rows.flatMap(row => row.metrics?.latencyMs ?? []);
  const tokens = rows.flatMap(row => row.metrics?.totalTokens ?? []);
  return {
    samples: rows.length, withTwoTeachers: rows.filter(row => row.teachers.length === 2).length, fullAttempts: full.length,
    bandCoverage: mean(full.map(row => Number(row.aiBand !== null))), band: overallBand(full),
    insufficientRate: mean(evaluated.map(row => Number(row.tasks.some(task => task.insufficient)))),
    failed: rows.length - evaluated.length, latencyMs: { batches: latency.length, mean: mean(latency) },
    tokens: { batches: tokens.length, mean: mean(tokens) },
    tasks: Object.fromEntries([1, 2].map(task => {
      const selected = rows.flatMap(row => row.tasks.filter(item => item.task === task));
      return [task, { attempts: selected.length, bandCoverage: mean(selected.map(item => Number(item.aiBand !== null))),
        insufficient: selected.filter(item => item.insufficient).length,
        band: differences(selected, item => item.referenceBand, item => item.aiBand),
        criteria: Object.fromEntries(codes(task).map(code => [code,
          differences(selected, item => item.reference?.[code], item => item.scores[code])])) }];
    })),
  };
}

export function evaluateWriting(input) {
  const { kind, samples } = z.object({ kind: z.enum(['FIXTURE', 'MEASURED']), samples: z.array(sample).max(1000) }).strict().parse(input);
  if (new Set(samples.map(row => row.id)).size !== samples.length ||
      new Set(samples.map(row => row.response.skillAttemptId)).size !== samples.length) throw new Error('Writing sample IDs must be unique.');
  const rows = samples.map(compare);
  const independentBand = overallBand(rows.filter(row => !row.variant));
  return { kind, overall: summarize(rows), byForm: Object.fromEntries(['ACADEMIC', 'GENERAL'].map(form =>
    [form, summarize(rows.filter(row => row.form === form))])), independentBand,
    meetsBandThreshold: kind === 'MEASURED' && independentBand.pairs >= 30 && independentBand.mae <= 0.5 && independentBand.withinHalfBand >= 0.8 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const input = JSON.parse(await readFile(process.argv[2], 'utf8'));
    process.stdout.write(JSON.stringify(evaluateWriting(input), null, 2) + '\n');
  } catch {
    process.stderr.write('Invalid Writing calibration input. Check the documented sample format.\n');
    process.exitCode = 1;
  }
}
