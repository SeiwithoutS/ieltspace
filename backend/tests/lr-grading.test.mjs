import test from 'node:test';
import assert from 'node:assert/strict';
import { bandFor, gradeQuestion } from '../src/modules/attempts/lr-grading.ts';

const base = { id: 'q', sectionOrderNo: 1, type: 'NOTE_COMP', from: 1, to: 1, options: [], groupOptions: [], accepted: [] };

test('điền chữ: bỏ qua hoa thường, khoảng trắng thừa, dấu nháy cong; bỏ trống tính sai', () => {
  const q = { ...base, accepted: ['breakfast ', "children's room"] };
  assert.deepEqual(gradeQuestion(q, { 1: '  Breakfast' }).correct, [true]);
  assert.deepEqual(gradeQuestion(q, { 1: 'children’s   room' }).correct, [true]);
  assert.deepEqual(gradeQuestion(q, {}).correct, [false]);
  assert.deepEqual(gradeQuestion(q, { 1: 'lunch' }).correct, [false]);
});

test('chữ cái được quy đổi sang nội dung phương án lưu trong CSDL', () => {
  const single = { ...base, options: [{ label: 'A', text: 'rare chance' }, { label: 'B', text: 'relative value' }], accepted: ['relative value'] };
  assert.deepEqual(gradeQuestion(single, { 1: 'B' }).correct, [true]);
  assert.deepEqual(gradeQuestion(single, { 1: 'A' }).correct, [false]);
  const feature = { ...base, groupOptions: ['Simon Peers', 'Nicolas Godley'], accepted: ['Nicolas Godley'] };
  assert.deepEqual(gradeQuestion(feature, { 1: 'B' }).display, ['B. Nicolas Godley']);
  assert.deepEqual(gradeQuestion(feature, { 1: 'B' }).correct, [true]);
  // Gắn nhãn bản đồ: đáp án chính là chữ cái.
  assert.deepEqual(gradeQuestion({ ...base, groupOptions: ['A', 'B', 'C'], accepted: ['C'] }, { 1: 'C' }).correct, [true]);
});

test('chọn nhiều: tính từng đáp án đúng, không tính trùng', () => {
  const q = { ...base, from: 11, to: 12, options: [{ label: 'A', text: 'class list' }, { label: 'B', text: 'towel' }, { label: 'D', text: 'shoe bag' }], accepted: ['class list', 'shoe bag'] };
  assert.deepEqual(gradeQuestion(q, { 11: 'A', 12: 'B' }).correct, [true, false]);
  assert.deepEqual(gradeQuestion(q, { 11: 'D', 12: 'A' }).correct, [true, true]);
  assert.deepEqual(gradeQuestion(q, { 11: 'A', 12: 'A' }).correct, [true, false]);
});

test('band theo bảng quy đổi; thang rỗng thì không có band', () => {
  const rules = { rows: [{ min: 39, max: 40, band: 9 }, { min: 30, max: 32, band: 7 }] };
  assert.equal(bandFor(rules, 31), 7);
  assert.equal(bandFor(rules, 10), null);
  assert.equal(bandFor({ table: [] }, 31), null);
});
