import assert from 'node:assert/strict';
import test from 'node:test';
import { aiCriterionCode, aiScoreFor, prefillScoresFromAi } from '../src/lib/grading/ai-reference.ts';

const criteria = ['Task Achievement / Task Response', 'Coherence and Cohesion', 'Lexical Resource', 'Grammatical Range and Accuracy']
  .map((name, index) => ({ id: `c${index}`, name, minimum: 0, maximum: 9, step: 1 }));
const item = (code, score) => ({ code, score, comment: '' });
const ai = { mode: 'WRITING_TEXT', updatedAt: '', overallBand: 6.5, summary: '', combined: false, groups: [
  { sectionNumber: 1, band: 6, criteria: [item('TASK_ACHIEVEMENT', 6), item('COHERENCE_COHESION', 6), item('LEXICAL_RESOURCE', 7), item('GRAMMATICAL_RANGE_ACCURACY', null)] },
  { sectionNumber: 2, band: 7, criteria: [item('TASK_RESPONSE', 7), item('COHERENCE_COHESION', 7), item('LEXICAL_RESOURCE', 7), item('GRAMMATICAL_RANGE_ACCURACY', 6)] },
] };

test('ghép tên tiêu chí rubric với mã tiêu chí AI', () => {
  assert.equal(aiCriterionCode('Fluency and Coherence', null), 'FLUENCY_COHERENCE');
  assert.equal(aiCriterionCode('Task Achievement / Task Response', 1), 'TASK_ACHIEVEMENT');
  assert.equal(aiCriterionCode('Task Achievement / Task Response', 2), 'TASK_RESPONSE');
  assert.equal(aiCriterionCode('Coherence and Cohesion', 2), 'COHERENCE_COHESION');
  assert.equal(aiCriterionCode('Khác', 1), null);
});

test('điền sẵn điểm AI theo từng Task, bỏ tiêu chí AI chưa có điểm', () => {
  const rubric = { criteria, groups: [{ sectionId: 's1', number: 1 }, { sectionId: 's2', number: 2 }] };
  const scores = prefillScoresFromAi(rubric, ai, 'WRITING');
  assert.equal(scores.length, 7);
  assert.deepEqual(scores.find(score => score.sectionId === 's2' && score.criterionId === 'c0'), { sectionId: 's2', criterionId: 'c0', score: 7 });
  assert.equal(scores.some(score => score.sectionId === 's1' && score.criterionId === 'c3'), false);
});

test('phiếu Speaking mới chỉ điền Từ vựng và Ngữ pháp từ bản chép lời đúng Part', () => {
  const rubric = {
    criteria: ['Độ trôi chảy và mạch lạc', 'Từ vựng', 'Ngữ pháp', 'Phát âm']
      .map((name, index) => ({ ...criteria[index], name })),
    groups: [{ sectionId: 'p1', number: 1 }, { sectionId: 'p2', number: 2 }],
  };
  const speaking = { ...ai, mode: 'SPEAKING_TRANSCRIPT', overallBand: null, groups: [
    { sectionNumber: 2, band: null, criteria: [item('FLUENCY_COHERENCE', null), item('LEXICAL_RESOURCE', 7),
      item('GRAMMATICAL_RANGE_ACCURACY', 6), item('PRONUNCIATION', null)] },
  ] };
  assert.deepEqual(prefillScoresFromAi(rubric, speaking, 'SPEAKING'), [
    { sectionId: 'p2', criterionId: 'c1', score: 7 },
    { sectionId: 'p2', criterionId: 'c2', score: 6 },
  ]);
});

test('chấm cả kỹ năng lấy trung bình các phần và làm tròn theo bước điểm', () => {
  assert.equal(aiScoreFor(ai, { sectionId: null, number: null }, criteria[2]), 7);
  const speaking = { ...ai, mode: 'SPEAKING_TRANSCRIPT', groups: [6, 7].map((value, index) => ({
    sectionNumber: index + 1, band: null, criteria: [item('LEXICAL_RESOURCE', value)] })) };
  assert.equal(aiScoreFor(speaking, { sectionId: null, number: null }, criteria[2]), 7);
});

test('ghép theo vị trí (order_no) kể cả khi tên tiêu chí không có từ khóa tiếng Anh', () => {
  const renamed = ['Hoàn thành yêu cầu', 'Mạch lạc', 'Từ vựng', 'Ngữ pháp'].map((name, index) => ({ id: `r${index}`, name, minimum: 0, maximum: 9, step: 1 }));
  const rubric = { criteria: renamed, groups: [{ sectionId: 's2', number: 2 }] };
  const scores = prefillScoresFromAi(rubric, ai, 'WRITING');
  assert.deepEqual(scores.map(item => [item.criterionId, item.score]), [['r0', 7], ['r1', 7], ['r2', 7], ['r3', 6]]);
});

test('phiếu giáo viên không nhận điểm audio cũ kể cả khi bài trước đây chấm gộp', () => {
  const speaking = { ...ai, mode: 'SPEAKING_TRANSCRIPT', combined: true, groups: [{ sectionNumber: null, band: null,
    criteria: [item('FLUENCY_COHERENCE', 5), item('PRONUNCIATION', 6), item('LEXICAL_RESOURCE', 7)] }] };
  const speak = ['A', 'B', 'C', 'D'].map((name, index) => ({ id: `s${index}`, name, minimum: 0, maximum: 9, step: 1 }));
  const rubric = { criteria: speak, groups: [{ sectionId: null, number: null }] };
  assert.deepEqual(prefillScoresFromAi(rubric, speaking, 'SPEAKING').map(entry => [entry.criterionId, entry.score]), [['s1', 7]]);
  assert.deepEqual(prefillScoresFromAi(rubric, { ...speaking, mode: 'SPEAKING_AUDIO' }, 'SPEAKING'), []);
});
