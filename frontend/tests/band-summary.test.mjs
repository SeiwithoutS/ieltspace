import assert from 'node:assert/strict';
import test from 'node:test';
import { aiBandView, pickBandView, teacherBandView } from '../src/lib/grading/band-summary.ts';

const group = (sectionNumber, band, task, scores) => ({ sectionNumber, band,
  criteria: [task, 'COHERENCE_COHESION', 'LEXICAL_RESOURCE', 'GRAMMATICAL_RANGE_ACCURACY'].map((code, index) => ({ code, score: scores[index] })) });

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
