import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';

const databaseUrl = process.env.TEST_EXAM_IMPORT_DATABASE_URL;

test('admin XLSX imports commit once and roll back the whole Test on failure', { skip: !databaseUrl, timeout: 60_000 }, async t => {
  assert.equal(new URL(databaseUrl).hostname, '127.0.0.1', 'Use a disposable local database');
  process.env.DATABASE_URL = databaseUrl;
  process.env.NODE_ENV = 'test';

  const { prisma } = await import('../dist/lib/prisma.js');
  const { requireAuth, requireRole } = await import('../dist/middleware/auth.js');
  const { adminExamsRouter } = await import('../dist/modules/exams/exams.admin.routes.js');
  const { loadExamSetAdmin } = await import('../dist/modules/exams/exam-sets.service.js');
  const { deleteExamTree } = await import('../dist/modules/exams/exam-tests.service.js');
  const { getEditorSkill, saveSkillContent } = await import('../dist/modules/exams/exam-editor.service.js');
  const { env } = await import('../dist/config.js');
  const { READING_SHEETS, LISTENING_SHEETS, parseReadingSheets, parseListeningSheets } = await import('../../frontend/src/lib/exams/reading-import.ts');
  const { WS_SHEETS, parseWsSheets } = await import('../../frontend/src/lib/exams/ws-import.ts');
  const { examImportPayload } = await import('../../frontend/src/lib/exams/ws-import-payload.ts');
  const module = createRequire(new URL('../../frontend/package.json', import.meta.url))('read-excel-file/node');
  const readSheet = module.default ?? module;

  const adminId = randomUUID();
  const categoryId = randomUUID();
  const setId = randomUUID();
  const storagePaths = [];
  t.after(async () => {
    try {
      await prisma.$transaction(async tx => {
        const exams = await tx.exams.findMany({ where: { exam_set_id: setId }, select: { id: true } });
        await deleteExamTree(tx, exams.map(exam => exam.id));
        await tx.$executeRaw`delete from storage.objects where name = any(${storagePaths}::text[])`;
        await tx.audit_logs.deleteMany({ where: { actor_id: adminId } });
        await tx.exam_sets.deleteMany({ where: { id: setId } });
        await tx.exam_set_categories.deleteMany({ where: { id: categoryId } });
        await tx.users.deleteMany({ where: { id: adminId } });
      });
    } finally {
      await prisma.$disconnect();
    }
  });
  await prisma.users.create({ data: { id: adminId, role: 'ADMIN', status: 'ACTIVE', full_name: 'XLSX QA' } });
  await prisma.exam_set_categories.create({ data: { id: categoryId, name: `Import QA ${categoryId}` } });
  await prisma.exam_sets.create({ data: { id: setId, category_id: categoryId, name: 'XLSX import QA' } });

  assert.equal(adminExamsRouter.stack[0].handle, requireAuth);
  const authorise = adminExamsRouter.stack[1].handle;
  assert.equal(typeof authorise, typeof requireRole('ADMIN'));
  await assert.rejects(new Promise((resolve, reject) => authorise({ appUser: { role: 'LEARNER' } }, {}, error => error ? reject(error) : resolve())),
    error => error.statusCode === 403);

  const call = (path, body, params = {}) => {
    const layer = adminExamsRouter.stack.find(item => item.route?.path === path && item.route.methods.post);
    const handler = layer.route.stack.at(-1).handle;
    return new Promise((resolve, reject) => handler({ params: { id: setId, ...params }, body, appUser: { id: adminId, role: 'ADMIN' } },
      { json: resolve }, error => error ? reject(error) : resolve()));
  };
  const submit = body => call('/exam-sets/:id/imports', body);
  const undo = ({ requestKey, undoToken }) => call('/exam-sets/:id/imports/:requestKey/undo', { undoToken }, { requestKey });
  const readSet = () => loadExamSetAdmin(prisma, setId);
  const fileName = skill => `mau-de-${skill.toLowerCase()}.xlsx`;
  async function workbook(skill, names, parse) {
    const buffer = await readFile(new URL(`../../frontend/public/templates/${fileName(skill)}`, import.meta.url));
    const sheets = Object.fromEntries(await Promise.all(names.map(async sheet => {
      const rows = await readSheet(buffer, { sheet, trim: false });
      return [sheet, rows.map(row => row.map(cell => cell === null ? '' : String(cell)))];
    })));
    const parsed = parse(sheets);
    assert.deepEqual(parsed.issues, []);
    return parsed.data;
  }
  const reading = await workbook('READING', READING_SHEETS, parseReadingSheets);
  const listening = await workbook('LISTENING', LISTENING_SHEETS, parseListeningSheets);
  const writing = await workbook('WRITING', WS_SHEETS.WRITING, sheets => parseWsSheets('WRITING', sheets));
  const speaking = await workbook('SPEAKING', WS_SHEETS.SPEAKING, sheets => parseWsSheets('SPEAKING', sheets));
  const payload = async data => examImportPayload(await readSet(), data, fileName(data.skill));
  const numbers = skill => (skill.reading ?? skill.listening).sections.flatMap(section => section.groups
    .flatMap(group => group.questions.flatMap(q => Array.from({ length: q.numberTo - q.numberFrom + 1 }, (_, n) => q.numberFrom + n))));

  const invalidNumbering = await payload(reading);
  const firstGroup = invalidNumbering.content.upsertGroups[0];
  firstGroup.questions[1].numberFrom = firstGroup.questions[0].numberFrom;
  firstGroup.questions[1].numberTo = firstGroup.questions[0].numberTo;
  await assert.rejects(submit(invalidNumbering), error => error.statusCode === 400);
  assert.equal((await readSet()).tests.length, 0);
  assert.equal(await prisma.audit_logs.count({ where: { actor_id: adminId } }), 0);
  assert.equal(await prisma.import_batches.count(), 0);

  const missingImage = await payload(writing);
  missingImage.content.tasks[0].imagePath = `exam-skills/${randomUUID()}/image/missing.png`;
  await assert.rejects(submit(missingImage), error => error.code === 'EXAM_IMPORT_ASSET_INVALID');
  assert.equal((await readSet()).tests.length, 0);
  assert.equal(await prisma.audit_logs.count({ where: { actor_id: adminId } }), 0);

  const readingBody = await payload(reading);
  const pair = await Promise.all([submit(readingBody), submit({ ...readingBody, fileName: 'renamed.xlsx' })]);
  assert.deepEqual(pair.map(item => item.replayed).sort(), [false, true]);
  const [first, retry] = pair;
  assert.equal(first.requestKey, retry.requestKey);
  assert.equal(first.skillId, retry.skillId);
  assert.equal((await readSet()).tests.length, 1);
  const savedReading = await getEditorSkill(first.skillId);
  assert.deepEqual(numbers(savedReading), Array.from({ length: 40 }, (_, n) => n + 1));

  const savedListening = await submit(await payload(listening));
  const savedWriting = await submit(await payload(writing));
  const savedSpeaking = await submit(await payload(speaking));
  assert.equal(await prisma.import_batches.count(), 4);
  assert.equal((await getEditorSkill(savedListening.skillId)).listening.sections[0].paragraphs[0].startSec, 5);
  assert.equal((await getEditorSkill(savedWriting.skillId)).form, writing.form === 'ACADEMIC' ? 'ACADEMIC' : 'GENERAL');
  assert.equal((await getEditorSkill(savedSpeaking.skillId)).speaking.part2.cueCard, speaking.cueCard);

  const imagePath = `exam-skills/${savedReading.id}/images/retained.png`;
  storagePaths.push(imagePath);
  await prisma.$executeRaw`insert into storage.objects(bucket_id, name, metadata) values (${env.STORAGE_BUCKET_EXAM_ASSETS}, ${imagePath}, '{"mimetype":"image/png"}'::jsonb)`;
  const before = savedReading.reading.sections[0];
  await saveSkillContent(savedReading.id, { baseUpdatedAt: savedReading.updatedAt, reading: { sections: [{
    ...before, images: [{ path: imagePath, url: null, name: 'retained.png', caption: '' }],
  }] } }, adminId);

  const changedReading = structuredClone(reading);
  changedReading.passages[0].title += ' revised';
  const overwrite = await submit(await payload(changedReading));
  assert.equal(overwrite.mode, 'overwrite');
  assert.equal((await getEditorSkill(overwrite.skillId)).reading.sections[0].images.length, 0);
  await undo(overwrite);
  const restored = await getEditorSkill(overwrite.skillId);
  assert.equal(restored.reading.sections[0].title, before.title);
  assert.equal(restored.reading.sections[0].images[0].path, imagePath);
  assert.deepEqual(numbers(restored), numbers(savedReading));

  const anotherTest = await payload({ ...reading, testNo: 2 });
  anotherTest.content.sections[0].images = [{ path: imagePath, name: 'retained.png', caption: '' }];
  await assert.rejects(submit(anotherTest), error => error.code === 'EXAM_IMPORT_ASSET_INVALID');
  assert.equal((await readSet()).tests.length, 1);

  const reapplied = await submit(await payload(changedReading));
  assert.equal(reapplied.requestKey, overwrite.requestKey);
  assert.notEqual(reapplied.undoToken, overwrite.undoToken);
  await assert.rejects(undo(overwrite), error => error.code === 'EXAM_IMPORT_NOT_FOUND');
  await undo(reapplied);

  await prisma.exam_skills.update({ where: { id: savedWriting.skillId }, data: { status: 'PUBLISHED', published_at: new Date() } });
  const revisedWriting = structuredClone(writing);
  revisedWriting.prompts[0] += ' Revised prompt.';
  const revision = await submit(await payload(revisedWriting));
  assert.equal(revision.mode, 'revision');
  assert.notEqual(revision.skillId, savedWriting.skillId);
  assert.equal((await getEditorSkill(savedWriting.skillId)).writing.tasks[0].prompt, writing.prompts[0]);
  await undo(revision);
  assert.equal(await prisma.exam_skills.count({ where: { id: revision.skillId } }), 0);
  assert.equal((await getEditorSkill(savedWriting.skillId)).status, 'PUBLISHED');

  const secondTest = await submit(await payload({ ...speaking, testNo: 2 }));
  assert.equal(secondTest.createdTest, true);
  await undo(secondTest);
  assert.equal((await readSet()).tests.length, 1);
  assert.equal(await prisma.import_batches.count({ where: { request_key: secondTest.requestKey } }), 0);
});
