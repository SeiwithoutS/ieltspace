import test from 'node:test';
import assert from 'node:assert/strict';
const m = await import('../src/lib/learner/profile-metrics.ts');

test('roundHalf', () => {
  assert.equal(m.roundHalf(6.375), 6.5);
  assert.equal(m.roundHalf(6.125), 6.0);
  assert.equal(m.roundHalf(6.25), 6.5);
  assert.equal(m.roundHalf(6.75), 7.0);
});
test('overallBand', () => {
  assert.equal(m.overallBand({ LISTENING: 7, READING: 6.5, WRITING: 6 }), null);
  assert.equal(m.overallBand({ LISTENING: 7, READING: 6.5, WRITING: 6, SPEAKING: 6 }), 6.5);
});
test('Chênh lệch của điểm trung bình với band mục tiêu theo số đang hiển thị', () => {
  assert.deepEqual(m.bandDelta(6.5, 7.5), { text: '−1,0', tone: 'down' });
  assert.deepEqual(m.bandDelta(6.55, 6.5), { text: '+0,1', tone: 'up' });
  assert.equal(m.bandDelta(6.47, 6.5), null);
  assert.equal(m.bandDelta(6, 0), null);
  assert.deepEqual(m.bandDelta(7, 5.5), { text: '+1,5', tone: 'up' });
  assert.deepEqual(m.bandDelta(5.5, 6.5), { text: '−1,0', tone: 'down' });
  assert.equal(m.bandDelta(6, 6), null);
  assert.equal(m.bandDelta(6, null), null);
  assert.equal(m.bandDelta(6, undefined), null);
});
test('bandStatus', () => {
  assert.deepEqual(m.bandStatus(6, null), { met: false, missing: 0, percent: 0, text: 'Chưa đặt mục tiêu' });
  assert.deepEqual(m.bandStatus(7, 6.5), { met: true, missing: 0, percent: 100, text: 'Đã đạt mục tiêu' });
  assert.deepEqual(m.bandStatus(6, 6.5), { met: false, missing: 0.5, percent: 92, text: 'Còn thiếu 0,5 band' });
});
test('bandStatus làm tròn 1 chữ số trước khi so sánh', () => {
  assert.deepEqual(m.bandStatus(6.47, 6.5), { met: true, missing: 0, percent: 100, text: 'Đã đạt mục tiêu' });
  assert.deepEqual(m.bandStatus(6.44, 6.5), { met: false, missing: 0.1, percent: 98, text: 'Còn thiếu 0,1 band' });
  assert.deepEqual(m.bandStatus(99.4, 100), { met: false, missing: 0.6, percent: 99, text: 'Còn thiếu 0,6 band' });
  assert.deepEqual(m.bandStatus(6.54, 6.5), { met: true, missing: 0, percent: 100, text: 'Đã đạt mục tiêu' });
});
test('activityScale', () => {
  const days = [{ practice: 3, flashcards: 2 }, { practice: 1, flashcards: 0 }];
  assert.deepEqual(m.activityScale(days, 3), { step: 2, top: 8, ticks: [8, 6, 4, 2, 0] });
  assert.deepEqual(m.activityScale(days, 12), { step: 3, top: 12, ticks: [12, 9, 6, 3, 0] });
  assert.deepEqual(m.activityScale([], null), { step: 1, top: 4, ticks: [4, 3, 2, 1, 0] });
});
test('goalHitDays', () => {
  const days = [{ practice: 2, flashcards: 1 }, { practice: 1, flashcards: 0 }, { practice: 0, flashcards: 3 }];
  assert.equal(m.goalHitDays(days, 3), 2);
  assert.equal(m.goalHitDays(days, null), 0);
  assert.equal(m.goalHitDays(days, 0), 0);
});
test('skillChipLabel và skillTheme', () => {
  assert.equal(m.skillChipLabel('READING', 'ACADEMIC'), 'Reading Academic');
  assert.equal(m.skillChipLabel('READING', 'GENERAL'), 'Reading GT');
  assert.equal(m.skillChipLabel('WRITING', 'ACADEMIC'), 'Writing Academic');
  assert.equal(m.skillChipLabel('WRITING', 'GENERAL'), 'Writing GT');
  assert.equal(m.skillChipLabel('LISTENING', null), 'Listening');
  assert.equal(m.skillChipLabel('SPEAKING', 'ACADEMIC'), 'Speaking');
  assert.equal(m.skillChipLabel('READING', null), 'Reading');
  assert.equal(m.skillTheme.SPEAKING.fg, '#1F6A78');
});
test('cropGeometry', () => {
  const base = { box: 200, zoom: 1, offsetX: 0, offsetY: 0 };
  // Ảnh vuông, zoom 1: lấy cả ảnh.
  assert.deepEqual(m.cropGeometry({ ...base, naturalWidth: 400, naturalHeight: 400 }),
    { sx: 0, sy: 0, sSize: 400, maxOffsetX: 0, maxOffsetY: 0, clampedX: 0, clampedY: 0 });
  // Ảnh ngang 800x400: cạnh nguồn 400, căn giữa, kẹp offset X theo biên.
  const land = m.cropGeometry({ ...base, naturalWidth: 800, naturalHeight: 400, offsetX: 999 });
  assert.equal(land.sSize, 400); assert.equal(land.maxOffsetX, 100); assert.equal(land.maxOffsetY, 0);
  assert.equal(land.clampedX, 100); assert.equal(land.sx, 0); assert.equal(land.sy, 0);
  // Ảnh dọc 400x800, kéo xuống đáy (offset âm).
  const port = m.cropGeometry({ ...base, naturalWidth: 400, naturalHeight: 800, offsetY: -999 });
  assert.equal(port.maxOffsetY, 100); assert.equal(port.clampedY, -100); assert.equal(port.sy, 400);
  // Zoom 2 trên ảnh vuông: vùng nguồn 200, offset kẹp ±100.
  const z = m.cropGeometry({ ...base, zoom: 2, naturalWidth: 400, naturalHeight: 400, offsetX: 500, offsetY: -500 });
  assert.equal(z.sSize, 200); assert.equal(z.maxOffsetX, 100);
  assert.equal(z.clampedX, 100); assert.equal(z.clampedY, -100);
  assert.equal(z.sx, 0); assert.equal(z.sy, 200);
  // Zoom 2, offset 0: vùng giữa.
  const c = m.cropGeometry({ ...base, zoom: 2, naturalWidth: 400, naturalHeight: 400 });
  assert.equal(c.sx, 100); assert.equal(c.sy, 100);
});
