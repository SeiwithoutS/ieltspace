import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aiFeedbackResponseSchema as schema } from '../dist/modules/grading/ai-feedback-contract.js';
import { calculateSpeakingBand } from '../dist/modules/attempts/speaking-rubric.service.js';
import { jobStates, speaking, speakingAudio, writing } from './fixtures/ai-feedback.mjs';

test('chấp nhận mẫu Writing hai Task, Speaking transcript và các trạng thái job', () => {
  for (const example of [writing, speaking, speakingAudio, ...jobStates]) assert.deepEqual(schema.parse(example), example);
});

test('Writing thiếu ảnh chỉ giữ band của Task có đủ bằng chứng', () => {
  const example = structuredClone(writing);
  example.status = 'INSUFFICIENT_EVIDENCE';
  example.result.overallBand = null;
  example.result.groups[0].band = null;
  Object.assign(example.result.groups[0].criteria[0], { score: null, reason: 'MISSING_TASK_IMAGE', evidence: [] });
  assert.ok(schema.safeParse(example).success);
  example.result.overallBand = 6.5;
  assert.equal(schema.safeParse(example).success, false);
});

test('không nhận điểm phát âm và band toàn kỹ năng từ transcript', () => {
  const bad = structuredClone(speaking);
  Object.assign(bad.result.groups[0].criteria[3], { score: 6, reason: null });
  bad.result.overallBand = 6;
  const failure = schema.safeParse(bad);
  assert.equal(failure.success, false);
  assert.deepEqual(failure.error.issues.map(issue => issue.path), [
    ['result', 'overallBand'], ['result', 'groups', 0, 'criteria', 3, 'evidence'], ['result', 'groups', 0, 'criteria', 3],
  ]);
});

test('từ chối bằng chứng thuộc câu khác Part, sai rubric và điểm lệch bước', () => {
  const badSpeaking = structuredClone(speaking);
  badSpeaking.result.groups[0].criteria[1].evidence[0].questionId = 'p2q0';
  assert.equal(schema.safeParse(badSpeaking).success, false);
  const badWriting = structuredClone(writing);
  badWriting.result.groups[1].criteria[0].code = 'TASK_ACHIEVEMENT';
  assert.equal(schema.safeParse(badWriting).success, false);
  assert.equal(schema.safeParse({ ...writing, result: { ...writing.result, overallBand: 6.3 } }).success, false);
});

test('trạng thái hết hạn không mang nội dung, trạng thái retry phải có thời điểm', () => {
  assert.equal(schema.safeParse({ ...writing, status: 'EXPIRED' }).success, false);
  assert.equal(schema.safeParse({ ...jobStates[0], status: 'RETRY_SCHEDULED', reason: 'QUOTA_LIMIT' }).success, false);
});

test('bằng chứng audio có mốc hợp lệ và band Speaking đủ ba Part chỉ nằm ở overallBand', () => {
  const wrongRange = structuredClone(speakingAudio);
  wrongRange.result.groups[0].criteria[0].evidence[0].endMs = 1000;
  assert.equal(schema.safeParse(wrongRange).success, false);
  const duplicateBand = structuredClone(speakingAudio);
  duplicateBand.result.groups[0].band = 6.5;
  assert.equal(schema.safeParse(duplicateBand).success, false);
});

test('giữ nguồn theo câu và revision của audio, vẫn nhận kết quả cũ', () => {
  const updated = structuredClone(speakingAudio);
  updated.transcripts = [{ questionId: 'p1q0', source: 'GROQ_WHISPER', status: 'FINAL' }];
  const range = updated.result.groups[0].criteria[0].evidence[0];
  range.revision = 2;
  assert.deepEqual(schema.parse(updated), updated);
  range.revision = 0;
  assert.equal(schema.safeParse(updated).success, false);
  range.revision = null;
  assert.deepEqual(schema.parse(updated), updated);
  updated.transcripts.push(updated.transcripts[0]);
  assert.equal(schema.safeParse(updated).success, false);
  assert.equal(schema.safeParse(speakingAudio).success, true);
});

test('gộp band Speaking từ hai tiêu chí transcript và hai tiêu chí audio, làm tròn một lần', () => {
  const example = structuredClone(speakingAudio);
  const group = example.result.groups[0];
  example.result.speaking = { transcriptModel: 'fixture', audioModel: 'fixture' };
  for (const item of group.criteria) {
    item.score = item.code === 'LEXICAL_RESOURCE' ? 7 : 6;
    if (item.code === 'LEXICAL_RESOURCE' || item.code === 'GRAMMATICAL_RANGE_ACCURACY') {
      item.evidence = [1, 2, 3].map(part => ({ kind: 'TRANSCRIPT_QUOTE', questionId: `p${part}q0`, quote: 'Example' }));
    }
  }
  example.result.overallBand = calculateSpeakingBand(group.criteria);
  assert.equal(example.result.overallBand, 6.5);
  assert.equal(schema.safeParse(example).success, true);
  const wrongSource = structuredClone(example);
  wrongSource.result.groups[0].criteria[1].evidence = group.criteria[0].evidence;
  assert.equal(schema.safeParse(wrongSource).success, false);
  Object.assign(group.criteria[3], { score: null, reason: 'AUDIO_UNUSABLE', evidence: [] });
  assert.equal(calculateSpeakingBand(group.criteria), null);
  assert.equal(schema.safeParse(example).success, false);
  example.status = 'INSUFFICIENT_EVIDENCE';
  example.result.overallBand = null;
  assert.equal(schema.safeParse(example).success, true);
});

test('Speaking gộp chạy trong job transcript: điểm phát âm và trôi chảy lấy từ bản ghi, band toàn bài là trung bình các Part', () => {
  const quote = { kind: 'TRANSCRIPT_QUOTE', questionId: 'p1q0', quote: 'I enjoy walking by the river.' };
  const range = { kind: 'AUDIO_RANGE', questionId: 'p1q0', revision: 1, startMs: 1000, endMs: 2500 };
  const group = sectionNumber => ({ sectionNumber, band: 6.5, criteria: ['FLUENCY_COHERENCE', 'LEXICAL_RESOURCE', 'GRAMMATICAL_RANGE_ACCURACY', 'PRONUNCIATION']
    .map((code, index) => ({ code, score: [6, 7, 6, 7][index], reason: null, comment: 'Nhận xét minh họa.',
      evidence: [{ ...(code === 'FLUENCY_COHERENCE' || code === 'PRONUNCIATION' ? range : quote),
        questionId: `p${sectionNumber}q0` }] })) });
  const combined = structuredClone(speaking);
  combined.scope = { kind: 'FULL_SKILL', sections: [1, 2, 3] };
  combined.transcripts = [{ questionId: 'p1q0', source: 'GROQ_WHISPER', status: 'FINAL', revision: 1, text: 'I enjoy walking by the river.' }];
  combined.result = { ...speaking.result, overallBand: 6.5, speaking: { transcriptModel: 'fixture', audioModel: 'fixture' },
    groups: [1, 2, 3].map(group) };
  assert.ok(schema.safeParse(combined).success, JSON.stringify(schema.safeParse(combined).error?.issues));
  const partial = structuredClone(combined);
  partial.scope = { kind: 'SECTION', sections: [1] };
  partial.result.groups = [partial.result.groups[0]];
  partial.result.overallBand = null;
  assert.ok(schema.safeParse(partial).success);
  // Không có chỉ báo gộp thì job transcript vẫn không được chứa điểm âm thanh.
  const { speaking: _meta, ...plain } = partial.result;
  assert.equal(schema.safeParse({ ...partial, result: plain }).success, false);
});
