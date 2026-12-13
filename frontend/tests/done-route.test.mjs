import assert from 'node:assert/strict';
import test from 'node:test';
import { doneUrl, upgradeLegacyDoneHash } from '../src/lib/attempts/done-route.ts';

test('nộp bài W/S điều hướng tới ResultWS, giữ examId, skill và skillId', () => {
  assert.equal(doneUrl('e1', { elapsed: '90' }), 'ResultWS?elapsed=90&examId=e1');
  assert.equal(doneUrl('e1', {}, 'Writing', 's1'), 'ResultWS?skill=writing&skillId=s1&examId=e1');
  assert.equal(doneUrl(null, { sample: '1', answered: '3' }), 'ResultWS?sample=1&answered=3');
});

test('hash StudentAttemptDone cũ được chuyển sang ResultWS cùng query', () => {
  assert.equal(upgradeLegacyDoneHash('#StudentAttemptDone?skill=writing&examId=e1'), '#ResultWS?skill=writing&examId=e1');
  assert.equal(upgradeLegacyDoneHash('#StudentAttemptDone'), '#ResultWS');
  assert.equal(upgradeLegacyDoneHash('#StudentAttemptDoneX'), '#StudentAttemptDoneX');
  assert.equal(upgradeLegacyDoneHash('#ResultWS?attempt=a'), '#ResultWS?attempt=a');
});
