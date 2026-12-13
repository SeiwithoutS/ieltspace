import test from 'node:test';
import assert from 'node:assert/strict';

const { summarizeBands, buildBandAverages } = await import('../dist/modules/learner/study-overview.js');

test('0 bài thì không có điểm trung bình', () => {
  assert.equal(summarizeBands([]), null);
  assert.deepEqual(buildBandAverages({}), {});
  assert.deepEqual(buildBandAverages(null), {});
});

test('1 bài thì previous là null', () => {
  assert.deepEqual(summarizeBands([6.5]), { average: 6.5, count: 1, latest: 6.5, previous: null });
});

test('2 bài lấy mới nhất và liền trước', () => {
  assert.deepEqual(summarizeBands([7, 6]), { average: 6.5, count: 2, latest: 7, previous: 6 });
});

test('nhiều bài tính trung bình mọi bài, latest/previous là hai bài đầu', () => {
  assert.deepEqual(summarizeBands([7, 6.5, 6, 5.5]), { average: 6.25, count: 4, latest: 7, previous: 6.5 });
  assert.equal(summarizeBands([6.5, 6, 6])?.average, 6.17);
});

test('band ngoài 0..9 bị bỏ qua', () => {
  assert.deepEqual(summarizeBands([10, 6, -1]), { average: 6, count: 1, latest: 6, previous: null });
});

test('chỉ gồm kỹ năng có ít nhất 1 bài; Writing/Speaking chưa công bố (không có band) thì vắng mặt', () => {
  const result = buildBandAverages({
    LISTENING: { recent: [6, 5], count: 3, total: 19 },
    READING: { recent: [7], count: 1, total: 7 },
    WRITING: { recent: [], count: 0, total: 0 },
    OTHER: { recent: [9], count: 1, total: 9 },
  });
  assert.deepEqual(Object.keys(result).sort(), ['LISTENING', 'READING']);
  assert.deepEqual(result.LISTENING, { average: 6.33, count: 3, latest: 6, previous: 5 });
  assert.equal(result.READING.previous, null);
});
