import assert from 'node:assert/strict';
import test from 'node:test';
import { savedAiScores, aiBandView, pickBandView, teacherBandView } from '../src/lib/grading/band-summary.ts';

const group = (sectionNumber, band, task, scores) => ({ sectionNumber, band,
  criteria: [task, 'COHERENCE_COHESION', 'LEXICAL_RESOURCE', 'GRAMMATICAL_RANGE_ACCURACY'].map((code, index) => ({ code, score: scores[index] })) });

test('Bài hết hạn đọc điểm còn lưu, ưu tiên phiếu đã công bố', () => {
  const task = { overallBand: null, groups: [group(2, 7, 'TASK_RESPONSE', [7, 7, 6, 7])] };
  const expired = { status: 'EXPIRED', retainedScores: task };
  const view = aiBandView(savedAiScores(JSON.parse(JSON.stringify(expired))), true);
  assert.deepEqual([view.band, view.partialLabel], [7, 'Band Task 2']);
  assert.equal(pickBandView({ source: 'TEACHER', band: 8, criteria: [] }, view).band, 8);
  const old = { overallBand: 6.5, groups: [] };
  assert.equal(savedAiScores(expired, { status: 'EXPIRED', retainedScores: old }), task);
  const whole = { overallBand: null, groups: [] };
  assert.equal(savedAiScores({ status: 'COMPLETED', result: whole }, { status: 'EXPIRED', retainedScores: old }), old);
  assert.equal(savedAiScores({ status: 'EXPIRED' }), undefined);
});

test('Speaking cũ chỉ bổ sung band cùng Part và giữ nguyên điểm bản chép lời', () => {
  const part = (sectionNumber, band, score) => ({ overallBand: null, groups: [{ sectionNumber, band,
    criteria: [{ code: 'LEXICAL_RESOURCE', score }] }] });
  const recent = part(2, null, 6);
  for (const job of [result => ({ status: 'COMPLETED', result }), retainedScores => ({ status: 'EXPIRED', retainedScores })]) {
    const result = savedAiScores(job(recent), job(part(2, 7, 8)));
    const view = aiBandView(result, false);
    assert.deepEqual([view.partialLabel, view.band, view.criteria[0].score], ['Band Part 2', 7, 6]);
    assert.equal(recent.groups[0].band, null);
    assert.equal(savedAiScores(job(recent), job(part(1, 8, 7))), recent);
    assert.equal(savedAiScores(job(recent), job({ overallBand: 8, groups: [] })), recent);
    assert.equal(savedAiScores(job(part(2, 0, 0)), job(part(2, 7, 6))).groups[0].band, 0);
  }
});

test('AI Writing hai Task gộp tiêu chí nội dung và lấy trung bình theo nửa band', () => {
  const view = aiBandView({ overallBand: 6.5, groups: [group(1, 6, 'TASK_ACHIEVEMENT', [6, 6, 7, 6]), group(2, 7, 'TASK_RESPONSE', [7, 7, 7, 7])] }, true);
  assert.equal(view.source, 'AI');
  assert.equal(view.band, 6.5);
  assert.deepEqual(view.criteria.map(item => [item.key, item.score]),
    [['TASK', 6.5], ['COHERENCE_COHESION', 6.5], ['LEXICAL_RESOURCE', 7], ['GRAMMATICAL_RANGE_ACCURACY', 6.5]]);
});

test('AI một Task: band phần đó ghi rõ Task và không tính vào band trung bình', () => {
  const view = aiBandView({ overallBand: null, groups: [group(2, 6, 'TASK_RESPONSE', [6, 6, 6, 6])] }, true);
  assert.equal(view.band, 6);
  assert.equal(view.partialLabel, 'Band Task 2');
  assert.equal(view.criteria[0].name, 'Mức độ đáp ứng Task 2');
  assert.equal(aiBandView({ overallBand: 6.5, groups: [group(1, 6, 'TASK_ACHIEVEMENT', [6, 6, 6, 6])] }, true).partialLabel, undefined);
});

test('Bảng điểm Speaking giữ bốn tiêu chí, hiển thị đúng điểm trống và band Part đã lưu', () => {
  const codes = ['FLUENCY_COHERENCE', 'LEXICAL_RESOURCE', 'GRAMMATICAL_RANGE_ACCURACY', 'PRONUNCIATION'];
  for (const audio of [null, 7]) {
    const criteria = codes.map((code, index) => ({ code, score: [audio, 7, 6, audio][index] }));
    const view = aiBandView({ overallBand: null, groups: [{ sectionNumber: 2, band: audio, criteria }] }, false);
    assert.equal(view.band, audio);
    assert.equal(view.partialLabel, 'Band Part 2');
    assert.deepEqual(view.criteria.map(item => item.key), codes);
    assert.deepEqual(view.criteria.map(item => item.score), [audio, 7, 6, audio]);
  }
  const teacher = teacherBandView({ overall: 7, scores: codes.map(criterionId => ({ criterionId, score: 7 })) },
    codes.map(id => ({ id, name: id })), 'Band Part 2');
  assert.equal(teacher.criteria.length, 4);
  assert.equal(teacher.band, 7);
  assert.equal(teacher.partialLabel, 'Band Part 2');
});

test('tiêu chí chưa có điểm giữ null', () => {
  const view = aiBandView({ overallBand: null, groups: [group(1, null, 'TASK_ACHIEVEMENT', [null, 5, 5, 5])] }, true);
  assert.equal(view.band, null);
  assert.equal(view.criteria[0].score, null);
});

test('điểm Giáo viên đã công bố thay hẳn điểm AI, chưa có thì lấy AI', () => {
  const ai = aiBandView({ overallBand: 6, groups: [group(1, 6, 'TASK_ACHIEVEMENT', [6, 6, 6, 6])] }, true);
  const teacher = teacherBandView({ overall: 7, scores: [{ criterionId: 'a', score: 7 }, { criterionId: 'a', score: 8 }] }, [{ id: 'a', name: 'Lexical Resource' }]);
  assert.equal(teacher.criteria[0].score, 7.5);
  assert.equal(pickBandView(teacher, ai)?.source, 'TEACHER');
  assert.equal(pickBandView(null, ai)?.source, 'AI');
  assert.equal(pickBandView({ ...teacher, band: null }, ai)?.source, 'TEACHER', 'Đã có phiếu công bố thì không lấy AI dù band là —');
  assert.equal(pickBandView(null, null), null);
});
