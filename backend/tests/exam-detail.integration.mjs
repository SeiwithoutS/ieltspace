import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import { useTestDatabase } from './fixtures/test-database.mjs';

const databaseUrl = process.env.TEST_EXAM_DETAIL_DATABASE_URL || process.env.TEST_DATABASE_URL;

test('public exam detail counts only completed attempts for the current and related sets', {
  skip: !databaseUrl,
  timeout: 30_000,
}, async (t) => {
  useTestDatabase(databaseUrl);

  const { app } = await import('../dist/app.js');
  const { prisma } = await import('../dist/lib/prisma.js');
  const categoryId = randomUUID();
  const mixedSetId = randomUUID();
  const zeroSetId = randomUUID();
  const mixedExams = [randomUUID(), randomUUID(), randomUUID()];
  const zeroExam = randomUUID();
  const setIds = [mixedSetId, zeroSetId];
  const examIds = [...mixedExams, zeroExam];
  const userId = randomUUID();
  const publishedAt = new Date();

  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    try {
      await prisma.$transaction([
        prisma.attempts.deleteMany({ where: { exam_id: { in: examIds } } }),
        prisma.exam_skills.deleteMany({ where: { exam_id: { in: examIds } } }),
        prisma.exams.deleteMany({ where: { id: { in: examIds } } }),
        prisma.exam_sets.deleteMany({ where: { id: { in: setIds } } }),
        prisma.exam_set_categories.deleteMany({ where: { id: categoryId } }),
        prisma.users.deleteMany({ where: { id: userId } }),
      ]);
    } finally {
      await prisma.$disconnect();
    }
  });
  await once(server, 'listening');

  await prisma.$transaction([
    prisma.users.create({ data: { id: userId, role: 'LEARNER', full_name: 'Exam detail QA', status: 'ACTIVE' } }),
    prisma.exam_set_categories.create({ data: { id: categoryId, name: 'Exam detail regression' } }),
    prisma.exam_sets.createMany({ data: [
      { id: mixedSetId, category_id: categoryId, name: 'MIXED', status: 'PUBLISHED', published_at: publishedAt },
      { id: zeroSetId, category_id: categoryId, name: 'ZERO', status: 'PUBLISHED', published_at: publishedAt },
    ] }),
    prisma.exams.createMany({ data: [
      ...mixedExams.map((id, index) => ({ id, exam_set_id: mixedSetId, title: `Test ${index + 1}`, order_no: index + 1 })),
      { id: zeroExam, exam_set_id: zeroSetId, title: 'Test 1', order_no: 1 },
    ] }),
    prisma.exam_skills.createMany({ data: examIds.map(exam_id => ({
      exam_id, skill: 'LISTENING', version_number: 1, status: 'PUBLISHED', duration_minutes: 30, published_at: publishedAt,
    })) }),
    prisma.attempts.createMany({ data: [
      { exam_id: mixedExams[0], user_id: userId, attempt_type: 'FULL_SKILL', status: 'COMPLETED', completed_at: publishedAt },
      { exam_id: mixedExams[0], user_id: userId, attempt_type: 'FULL_SKILL', status: 'IN_PROGRESS' },
      { exam_id: mixedExams[1], user_id: userId, attempt_type: 'FULL_SKILL', status: 'COMPLETED', completed_at: publishedAt },
      { exam_id: mixedExams[2], user_id: userId, attempt_type: 'FULL_SKILL', status: 'IN_PROGRESS' },
      { exam_id: zeroExam, user_id: userId, attempt_type: 'FULL_SKILL', status: 'IN_PROGRESS' },
    ] }),
  ]);

  const base = `http://127.0.0.1:${server.address().port}/api/exam-sets`;

  await t.test('counts two completed attempts across Tests and excludes two in-progress attempts', async () => {
    const response = await fetch(`${base}/${mixedSetId}`);
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.attemptCount, 2);
    assert.equal(data.related.find(set => set.id === zeroSetId)?.attemptCount, 0);
  });

  await t.test('returns zero when there is only an in-progress attempt', async () => {
    const response = await fetch(`${base}/${zeroSetId}`);
    assert.equal(response.status, 200);
    const data = await response.json();
    assert.equal(data.attemptCount, 0);
    assert.equal(data.related.find(set => set.id === mixedSetId)?.attemptCount, 2);
  });
});
