import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateWriting } from '../scripts/writing-calibration.mjs';
import { writing } from './fixtures/ai-feedback.mjs';

const criterionSet = { COHERENCE_COHESION: 6, LEXICAL_RESOURCE: 6, GRAMMATICAL_RANGE_ACCURACY: 6 };
const teachers = ['teacher-a', 'teacher-b'].map(id => ({
  id, task1: { TASK_ACHIEVEMENT: 6, ...criterionSet }, task2: { TASK_RESPONSE: 6, ...criterionSet },
}));
const sample = { id: 'fixture-academic', form: 'ACADEMIC', teachers, response: {
  ...writing, result: { ...writing.result, writing: { form: 'ACADEMIC', examVersion: 1, latencyMs: 40, totalTokens: 50 } },
} };
const { result: _result, ...status } = writing;
const partial = { ...sample, id: 'fixture-general', form: 'GENERAL', teachers: [],
  response: { ...status, skillAttemptId: '55555555-5555-4555-8555-555555555555', status: 'INSUFFICIENT_EVIDENCE', result: null } };

test('Writing calibration reports two-rater consensus and Writing coverage by form and Task', () => {
  const result = evaluateWriting({ kind: 'FIXTURE', samples: [sample, partial] });
  assert.equal(result.overall.withTwoTeachers, 1);
  assert.equal(result.overall.band.mae, 0.5);
  assert.equal(result.overall.bandCoverage, 0.5);
  assert.equal(result.byForm.ACADEMIC.tasks[2].criteria.TASK_RESPONSE.mae, 1);
  assert.equal(result.byForm.GENERAL.tasks[1].insufficient, 1);
  assert.equal(result.byForm.GENERAL.band.pairs, 0);
  assert.deepEqual(result.overall.latencyMs, { batches: 1, mean: 40 });
  assert.deepEqual(result.overall.tokens, { batches: 1, mean: 50 });
  assert.equal(result.meetsBandThreshold, false);
  assert.ok(!JSON.stringify(result).includes('teacher-a'));
});

test('Writing calibration requires distinct raters and independent jobs for the release threshold', () => {
  assert.throws(() => evaluateWriting({ kind: 'FIXTURE', samples: [{ ...sample, teachers: [teachers[0], teachers[0]] }] }),
    /distinct raters/);
  assert.throws(() => evaluateWriting({ kind: 'FIXTURE', samples: [sample, { ...sample, id: 'duplicate' }] }), /unique/);
  const thirty = Array.from({ length: 30 }, (_, index) => ({ ...sample, id: `check-${index}`,
    response: { ...sample.response, skillAttemptId: `11111111-1111-4111-8111-${String(index).padStart(12, '0')}` } }));
  assert.equal(evaluateWriting({ kind: 'FIXTURE', samples: thirty }).meetsBandThreshold, false);
  assert.equal(evaluateWriting({ kind: 'MEASURED', samples: thirty }).meetsBandThreshold, true);
  assert.equal(evaluateWriting({ kind: 'MEASURED', samples: [{ ...thirty[0], variant: true }, ...thirty.slice(1)] }).meetsBandThreshold, false);
});
