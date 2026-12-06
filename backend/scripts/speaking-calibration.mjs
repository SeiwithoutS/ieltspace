import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';
import { differences, mean } from './calibration-metrics.mjs';

const codes = ['FLUENCY_COHERENCE', 'LEXICAL_RESOURCE', 'GRAMMATICAL_RANGE_ACCURACY', 'PRONUNCIATION'];
const band = z.number().min(0).max(9).multipleOf(0.5);
const scores = z.object(Object.fromEntries(codes.map(code => [code, band.nullable().optional()]))).strict();
const review = z.object({ band: band.nullable(), criteria: scores }).strict();
const evaluation = review.extend({
  status: z.enum(['SCORED', 'INSUFFICIENT_EVIDENCE', 'ERROR']),
  latencyMs: z.number().nonnegative().optional(),
}).strict();
const item = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,40}$/),
  variant: z.boolean().default(false),
  accent: z.enum(['VIETNAMESE', 'OTHER', 'UNKNOWN']),
  microphone: z.enum(['REAL', 'VIRTUAL', 'UNKNOWN']),
  noise: z.enum(['QUIET', 'BACKGROUND', 'UNKNOWN']),
  teacher: review.nullable(),
  audio: evaluation,
  transcript: evaluation.nullable(),
  usage: z.object({
    groqRequests: z.number().int().nonnegative(), groqAudioSeconds: z.number().nonnegative(),
    geminiRequests: z.number().int().nonnegative(), geminiTokens: z.number().int().nonnegative(),
    costUsd: z.number().nonnegative().optional(),
  }).strict().optional(),
  transcription: z.array(z.object({
    reference: z.string().min(1).max(3000), hypothesis: z.string().max(3000),
  }).strict()).max(24).optional(),
}).strict().superRefine((row, ctx) => {
  if (row.transcript?.band != null || row.transcript?.criteria.PRONUNCIATION != null || row.transcript?.criteria.FLUENCY_COHERENCE != null) {
    ctx.addIssue({ code: 'custom', message: 'Transcript scores only vocabulary and grammar.' });
  }
  if (row.audio.band !== null && (row.audio.status !== 'SCORED' || codes.some(code => row.audio.criteria[code] == null))) {
    ctx.addIssue({ code: 'custom', message: 'An audio band requires four scores.' });
  }
  if ([row.audio, row.transcript].some(result => result?.status === 'ERROR' && Object.values(result.criteria).some(score => score != null))) {
    ctx.addIssue({ code: 'custom', message: 'An error cannot carry criterion scores.' });
  }
});

const words = value => value.toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g) ?? [];
function editDistance(reference, hypothesis) {
  let previous = Array.from({ length: hypothesis.length + 1 }, (_, index) => index);
  for (let i = 1; i <= reference.length; i++) {
    const current = [i];
    for (let j = 1; j <= hypothesis.length; j++) {
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + Number(reference[i - 1] !== hypothesis[j - 1]));
    }
    previous = current;
  }
  return previous[hypothesis.length];
}

const round = value => Math.round(value * 10_000) / 10_000;

function summarize(rows) {
  let substitutionsInsertionsDeletions = 0, referenceWords = 0;
  for (const row of rows) for (const clip of row.transcription ?? []) {
    const reference = words(clip.reference);
    if (!reference.length) continue;
    referenceWords += reference.length;
    substitutionsInsertionsDeletions += editDistance(reference, words(clip.hypothesis));
  }
  const bandStats = differences(rows, row => row.teacher?.band, row => row.audio.band);
  const countStatuses = mode => Object.fromEntries(['SCORED', 'INSUFFICIENT_EVIDENCE', 'ERROR', 'NOT_RUN']
    .map(status => [status, rows.filter(row => (row[mode]?.status ?? 'NOT_RUN') === status).length]));
  const audioBands = rows.filter(row => row.audio.band !== null).length;
  const referenceBands = rows.filter(row => row.teacher?.band != null).length;
  const sumUsage = field => {
    const values = rows.flatMap(row => row.usage?.[field] ?? []);
    return values.length ? round(values.reduce((total, value) => total + value, 0)) : null;
  };
  return { samples: rows.length, referenceBands, audioBands, audioBandCoverage: rows.length ? round(audioBands / rows.length) : null,
    audioStatus: countStatuses('audio'), transcriptStatus: countStatuses('transcript'), band: bandStats,
    criteria: Object.fromEntries(codes.map(code => [code, {
      audio: differences(rows, row => row.teacher?.criteria[code], row => row.audio.criteria[code]),
      transcript: differences(rows, row => row.teacher?.criteria[code], row => row.transcript?.criteria[code]),
    }])),
    transcription: { referenceWords, edits: substitutionsInsertionsDeletions,
      wer: referenceWords ? round(substitutionsInsertionsDeletions / referenceWords) : null },
    latencyMs: { audioMean: mean(rows.flatMap(row => row.audio.latencyMs ?? [])),
      transcriptMean: mean(rows.flatMap(row => row.transcript?.latencyMs ?? [])) },
    usage: Object.fromEntries(['groqRequests', 'groqAudioSeconds', 'geminiRequests', 'geminiTokens', 'costUsd']
      .map(field => [field, sumUsage(field)])) };
}

export function evaluateSpeaking(input) {
  const { kind, samples } = z.object({ kind: z.enum(['FIXTURE', 'MEASURED']), samples: z.array(item).max(1000) }).strict().parse(input);
  if (new Set(samples.map(row => row.id)).size !== samples.length) throw new Error('Sample IDs must be unique.');
  const overall = summarize(samples);
  const breakdown = Object.fromEntries(['accent', 'microphone', 'noise'].map(field => [field, Object.fromEntries(
    [...new Set(samples.map(row => row[field]))].map(label => [label, summarize(samples.filter(row => row[field] === label))]),
  )]));
  const independentBand = differences(samples.filter(row => !row.variant), row => row.teacher?.band, row => row.audio.band);
  return { kind, overall, breakdown, independentBand, meetsBandThreshold: kind === 'MEASURED' && independentBand.pairs >= 30 &&
    independentBand.mae <= 0.5 && independentBand.withinHalfBand >= 0.8 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const input = JSON.parse(await readFile(process.argv[2], 'utf8'));
    process.stdout.write(JSON.stringify(evaluateSpeaking(input), null, 2) + '\n');
  } catch {
    process.stderr.write('Invalid calibration input. Use the documented JSON schema and sample identifiers.\n');
    process.exitCode = 1;
  }
}
