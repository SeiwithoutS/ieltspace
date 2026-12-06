import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateSpeaking } from '../scripts/speaking-calibration.mjs';

const criteria = { FLUENCY_COHERENCE: 6, LEXICAL_RESOURCE: 7, GRAMMATICAL_RANGE_ACCURACY: 6, PRONUNCIATION: 6 };
const reference = { band: 6.5, criteria };
const quiet = {
  id: 'fixture-quiet', accent: 'UNKNOWN', microphone: 'VIRTUAL', noise: 'QUIET', teacher: reference,
  audio: { status: 'SCORED', band: 7, criteria, latencyMs: 400 },
  transcript: { status: 'SCORED', band: null, criteria: { LEXICAL_RESOURCE: 6, GRAMMATICAL_RANGE_ACCURACY: 6 }, latencyMs: 200 },
  transcription: [{ reference: 'A quiet coastal city.', hypothesis: 'a quiet city' }],
  usage: { groqRequests: 1, geminiRequests: 2, groqAudioSeconds: 8.74, geminiTokens: 250, costUsd: 0 },
};
const noisy = { ...quiet, id: 'fixture-noisy', noise: 'BACKGROUND', variant: true, usage: undefined,
  audio: { status: 'INSUFFICIENT_EVIDENCE', band: null, criteria: {} }, transcript: null,
  transcription: [{ reference: 'A quiet coastal city.', hypothesis: '' }] };

test('Speaking calibration uses paired scores, counts no-band cases and computes weighted WER', () => {
  const report = evaluateSpeaking({ kind: 'FIXTURE', samples: [quiet, noisy] });
  assert.deepEqual(report.overall.band, { pairs: 1, mae: 0.5, bias: 0.5, withinHalfBand: 1, withinOneBand: 1 });
  assert.equal(report.overall.audioBandCoverage, 0.5);
  assert.equal(report.overall.audioStatus.INSUFFICIENT_EVIDENCE, 1);
  assert.equal(report.overall.transcriptStatus.NOT_RUN, 1);
  assert.deepEqual(report.overall.transcription, { referenceWords: 8, edits: 5, wer: 0.625 });
  assert.equal(report.overall.criteria.LEXICAL_RESOURCE.transcript.mae, 1);
  assert.equal(report.overall.criteria.PRONUNCIATION.transcript.mae, null);
  assert.equal(report.breakdown.noise.BACKGROUND.band.pairs, 0);
  assert.deepEqual(report.overall.usage, { groqRequests: 1, groqAudioSeconds: 8.74, geminiRequests: 2, geminiTokens: 250, costUsd: 0 });
  assert.ok(!JSON.stringify(report).includes('coastal'));
  assert.equal(report.meetsBandThreshold, false);
});

test('Speaking calibration rejects duplicate cases and unsupported transcript scores', () => {
  assert.throws(() => evaluateSpeaking({ kind: 'FIXTURE', samples: [quiet, quiet] }), /unique/);
  assert.throws(() => evaluateSpeaking({ kind: 'FIXTURE', samples: [{
    ...quiet, transcript: { ...quiet.transcript, criteria: { PRONUNCIATION: 7 } },
  }] }), /vocabulary and grammar/);
  const thirty = Array.from({ length: 30 }, (_, i) => ({ ...quiet, id: `case-${i}` }));
  assert.equal(evaluateSpeaking({ kind: 'FIXTURE', samples: thirty }).meetsBandThreshold, false);
  assert.equal(evaluateSpeaking({ kind: 'MEASURED', samples: thirty }).meetsBandThreshold, true);
  const repeated = [...thirty.slice(0, 29), { ...thirty[29], variant: true }];
  assert.equal(evaluateSpeaking({ kind: 'MEASURED', samples: repeated }).meetsBandThreshold, false);
});
