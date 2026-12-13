import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

export function useTestDatabase(value) {
  assert.ok(value, 'Thiếu URL PostgreSQL thử nghiệm');
  assert.ok(URL.canParse(value), 'URL PostgreSQL thử nghiệm không hợp lệ');
  const url = new URL(value);
  assert.ok(['postgresql:', 'postgres:'].includes(url.protocol)
    && url.hostname === '127.0.0.1' && !url.searchParams.has('host') && url.pathname.length > 1,
    'Chỉ chạy trên PostgreSQL thử nghiệm tại 127.0.0.1');
  process.env.NODE_ENV = 'test';
  process.env.DATABASE_URL = url.href;
}

// Đọc cấu hình thử trước khi nạp Prisma và dotenv của ứng dụng.
const databaseUrl = process.env.TEST_DATABASE_URL;
export function examTest(name, run) {
  test(name, { skip: !databaseUrl && 'Cần TEST_DATABASE_URL trỏ tới PostgreSQL thử nghiệm' }, async t => {
    useTestDatabase(databaseUrl);
    const { prisma } = await import('../../dist/lib/prisma.js');
    const { deleteExamTree } = await import('../../dist/modules/exams/exam-tests.service.js');
    const adminId = randomUUID();
    await prisma.users.create({ data: { id: adminId, role: 'ADMIN', status: 'ACTIVE', full_name: 'Exam QA' } });
    t.after(async () => {
      await prisma.$transaction(async tx => {
        const exams = await tx.exams.findMany({ where: { created_by: adminId }, select: { id: true } });
        await deleteExamTree(tx, exams.map(exam => exam.id));
        await tx.exam_sets.deleteMany({ where: { created_by: adminId } });
        await tx.exam_set_categories.deleteMany({ where: { created_by: adminId } });
        await tx.audit_logs.deleteMany({ where: { actor_id: adminId } });
        await tx.users.delete({ where: { id: adminId } });
      });
    });
    await run(prisma, adminId);
  });
}
