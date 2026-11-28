import test from 'node:test';
import assert from 'node:assert/strict';
import { toLearnerLrExam } from '../src/modules/attempts/lr-content.ts';

const rows = {
  id: 'k1',
  form: 'ACADEMIC',
  durationMinutes: 60,
  examTitle: 'Test 1',
  setName: 'Bộ đề',
  sections: [{
    order_no: 1,
    title: 'Passage 1',
    audio_path: 'a.mp3',
    content: { paragraphs: [{ label: 'A', text: 'Hello', startSec: 3 }], images: [] },
    transcript: [{ text: 'BI_MAT' }],
    groups: [{
      question_type: 'MATCH_HEADING', title: null, instruction: 'Choose', question_from: 1, question_to: 1, image_path: null,
      config: { opts: ['x', 'y'], hans: [987654], sel: ['BI_MAT'] },
      content: {},
      questions: [{
        number_from: 1, number_to: 1, content: { text: 'Paragraph A', note: 'BI_MAT' }, explanation: 'BI_MAT',
        options: [{ label: 'A', content: 'x', is_correct: true }], answer: { accepted_answers: ['BI_MAT'] },
      }],
    }],
  }],
};

test('đề cho Người học không chứa đáp án, hans, giải thích hay transcript', () => {
  const out = JSON.stringify(toLearnerLrExam('READING', rows, (p) => 'https://cdn/' + p));
  for (const leak of ['BI_MAT', '987654', 'hans', 'accepted', 'explanation', 'is_correct', 'startSec'])
    assert.equal(out.includes(leak), false, leak);
});

test('Reading trả bài đọc không trả audio; Listening ngược lại', () => {
  const reading = toLearnerLrExam('READING', rows, (p) => 'https://cdn/' + p).sections[0];
  assert.equal(reading.paragraphs[0].text, 'Hello');
  assert.equal(reading.audioUrl, null);
  const listening = toLearnerLrExam('LISTENING', rows, (p) => 'https://cdn/' + p).sections[0];
  assert.deepEqual(listening.paragraphs, []);
  assert.equal(listening.audioUrl, 'https://cdn/a.mp3');
});
