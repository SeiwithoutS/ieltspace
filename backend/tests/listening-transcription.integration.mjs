import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
import { examTest } from './fixtures/test-database.mjs';

examTest('Phiên âm Listening giữ kết quả qua lần tạo dịch vụ mới, chống gửi lặp và thử lại an toàn', async (db, actorId) => {
  const { transcriptionStore } = await import('../dist/modules/exams/transcription-store.js');
  const { createExamSet } = await import('../dist/modules/exams/exam-sets.service.js');
  const { addTest } = await import('../dist/modules/exams/exam-tests.service.js');
  const { createSkill } = await import('../dist/modules/exams/exam-skills.service.js');
  const set = await createExamSet({ name: 'Listening ' + actorId, newCategoryName: 'Listening QA' }, actorId);
  const exam = (await addTest(set.id, undefined, actorId)).tests[0];
  const skillId = (await createSkill(exam.id, 'LISTENING', null, actorId)).tests[0].slots.LISTENING.draftId;
  const source = { actorId, skillId, orderNo: 1, audioPath: 'exam-skills/' + skillId + '/audio/fixture.wav' };
  const paragraphs = [{ label: 'A', startSec: 1, text: 'A short recording.' }];
  const service = transcriptionStore(db);
  const other = transcriptionStore(db);
  const readFinal = async (store, id) => {
    for (let i = 0; i < 100; i++) {
      const result = await store.read(id, actorId);
      if (result.status !== 'processing') return result;
      await pause(10);
    }
    assert.fail('Chưa nhận được kết quả');
  };

  let calls = 0;
  const run = async () => { calls++; return paragraphs; };
  const [first, duplicate] = await Promise.all([service.start(source, run), other.start(source, run)]);
  assert.equal(duplicate.jobId, first.jobId);
  assert.deepEqual(await readFinal(transcriptionStore(db), first.jobId), { status: 'done', paragraphs });
  await assert.rejects(other.read(first.jobId, randomUUID()), { statusCode: 403 });
  assert.equal((await other.start(source, run)).jobId, first.jobId);
  assert.equal(calls, 1);

  const next = { ...source, orderNo: 2 };
  const pending = await service.start(next, () => new Promise(() => {}));
  assert.equal((await other.read(pending.jobId, actorId)).status, 'processing');
  await db.$executeRaw`UPDATE public.listening_transcription_jobs SET created_at=now()-interval '6 minutes' WHERE id=${pending.jobId}::uuid`;
  assert.equal((await other.read(pending.jobId, actorId)).status, 'error');
  const retry = await other.start(next, run);
  assert.notEqual(retry.jobId, pending.jobId);
  assert.deepEqual(await readFinal(service, retry.jobId), { status: 'done', paragraphs });
  await assert.rejects(service.read(pending.jobId, actorId), { statusCode: 404 });
  assert.equal(calls, 2);
  await db.$executeRaw`UPDATE public.listening_transcription_jobs SET created_at=now()-interval '2 hours' WHERE id=${first.jobId}::uuid`;
  await assert.rejects(service.read(first.jobId, actorId), { statusCode: 404 });
  const rejected = await other.start(source, async () => { throw new Error('fixture'); });
  assert.equal((await readFinal(other, rejected.jobId)).status, 'error');
});
