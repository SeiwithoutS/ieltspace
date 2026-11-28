import assert from 'node:assert/strict';
import test from 'node:test';
import { lrAnswerChanges, mergeLrReply, restoreLrAnswers } from '../src/lib/attempts/lr-answer-sync.ts';

test('offline recovery keeps local changes with an unchanged base and detects a conflicting tab', () => {
  const restored = restoreLrAnswers({ 1: 'old', 2: 'old', 3: 'drop' },
    { 1: 'local', 2: 'local', 5: 'already saved' }, { 1: 'old', 2: 'remote', 3: 'drop', 4: 'remote', 5: 'already saved' });
  assert.deepEqual(restored, { answers: { 1: 'local', 2: 'remote', 4: 'remote', 5: 'already saved' }, conflicts: [2] });
  assert.deepEqual(lrAnswerChanges({ 1: 'old', 3: 'drop' }, { 1: 'local' }),
    { 1: { previous: 'old', value: 'local' }, 3: { previous: 'drop', value: '' } });
});

test('an autosave reply preserves typing and clearing during the request', () => {
  assert.deepEqual(mergeLrReply({ 1: 'sent', 2: 'drop' }, { 1: 'still typing', 3: 'new' },
    { 1: 'sent', 2: 'drop', 4: 'another tab' }), { 1: 'still typing', 3: 'new', 4: 'another tab' });
});
