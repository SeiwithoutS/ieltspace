import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import test from 'node:test';
import { useTestDatabase } from './fixtures/test-database.mjs';

const databaseUrl = process.env.TEST_EXAM_IMPORT_DATABASE_URL || process.env.TEST_DATABASE_URL;

test('admin XLSX imports commit once and roll back the whole Test on failure', { skip: !databaseUrl, timeout: 60_000 }, async t => {
  useTestDatabase(databaseUrl);

  const { prisma } = await import('../dist/lib/prisma.js');
  const { requireFreshAuth, requireRole } = await import('../dist/middleware/auth.js');
  const { adminExamsRouter } = await import('../dist/modules/exams/exams.admin.routes.js');
  const { loadExamSetAdmin } = await import('../dist/modules/exams/exam-sets.service.js');
  const { addTest, deleteTest, deleteExamTree } = await import('../dist/modules/exams/exam-tests.service.js');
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

  assert.equal(adminExamsRouter.stack[0].handle, requireFreshAuth);
  const authorise = adminExamsRouter.stack[1].handle;
  assert.equal(typeof authorise, typeof requireRole('ADMIN'));
  await assert.rejects(new Promise((resolve, reject) => authorise({ appUser: { role: 'LEARNER' } }, {}, error => error ? reject(error) : resolve())),
    error => error.statusCode === 403);

  const call = (path, body, params = {}, headers = {}) => {
    const layer = adminExamsRouter.stack.find(item => item.route?.path === path && item.route.methods.post);
    const handler = layer.route.stack.at(-1).handle;
    return new Promise((resolve, reject) => handler({ params: { id: setId, ...params }, headers, body, appUser: { id: adminId, role: 'ADMIN' } },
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

  const addAsset = async (skillId, name, mime) => {
    const path = `exam-skills/${skillId}/${name}`;
    storagePaths.push(path);
    await prisma.$executeRaw`INSERT INTO storage.objects(bucket_id, name, metadata)
      VALUES (${env.STORAGE_BUCKET_EXAM_ASSETS}, ${path}, ${JSON.stringify({ mimetype: mime })}::jsonb)`;
    return path;
  };
  const wav = await addAsset(savedListening.skillId, 'audio/fixture.wav', 'audio/wav');
  const image = await addAsset(savedWriting.skillId, 'images/task-one.png', 'image/png');
  const withImage = await payload(writing);
  withImage.content.tasks[0].imagePath = image;
  const withAudio = await payload(listening);
  withAudio.content.sections[0].audio = { path: wav, name: 'fixture.wav', durationSec: 12, sizeBytes: 1024 };
  const submitCurrent = async body => submit({ ...body, expectedTest: (await payload(body.skill === 'WRITING' ? writing : listening)).expectedTest });
  const audioImport = await submitCurrent(withAudio);
  const imageImport = await submitCurrent(withImage);
  const checkMedia = async () => {
    assert.equal((await getEditorSkill(savedListening.skillId)).listening.sections[0].audio.path, wav);
    assert.equal((await getEditorSkill(savedWriting.skillId)).writing.tasks[0].imagePath, image);
  };
  await checkMedia();
  const changedListening = await payload(listening);
  changedListening.content.sections[0].title = 'Changed title';
  const changedWriting = await payload(writing);
  changedWriting.content.tasks[0].prompt += ' Changed chart.';
  const change1 = await submitCurrent(changedListening);
  const change2 = await submitCurrent(changedWriting);
  await checkMedia();
  await undo(change1);
  await undo(change2);
  await checkMedia();
  await assert.rejects(undo(audioImport), { code: 'EXAM_IMPORT_TARGET_CHANGED' });
  await assert.rejects(undo(imageImport), { code: 'EXAM_IMPORT_TARGET_CHANGED' });
  const batches = await prisma.import_batches.count();
  for (const invalid of [wav + '.missing', image, await addAsset(savedListening.skillId, 'audio/bad.ogg', 'audio/ogg')]) {
    const attempt = structuredClone(withAudio);
    attempt.content.sections[0].audio.path = invalid;
    await assert.rejects(submitCurrent(attempt), { code: 'EXAM_IMPORT_ASSET_INVALID' });
  }
  const wrongImage = structuredClone(withImage);
  wrongImage.content.tasks[0].imagePath = await addAsset(savedWriting.skillId, 'images/chart.gif', 'image/gif');
  await assert.rejects(submitCurrent(wrongImage), { code: 'EXAM_IMPORT_ASSET_INVALID' });
  assert.equal(await prisma.import_batches.count(), batches);
  await checkMedia();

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

  const middle = (await addTest(setId, undefined, adminId)).tests[1];
  const last = (await addTest(setId, undefined, adminId)).tests[2];
  const oldThird = await payload({ ...speaking, testNo: 3 });
  const third = await submit(oldThird);
  const custom = (await addTest(setId, 'My mock', adminId)).tests[3];
  const beforeDelete = await payload({ ...writing, testNo: 3 });
  const compacted = await deleteTest(middle.id, adminId);
  assert.deepEqual(compacted.tests.map(t => t.orderNo), [1, 2, 3]);
  assert.equal(compacted.tests[1].id, last.id);
  assert.equal(compacted.tests[1].title, 'Test 2');
  assert.equal(compacted.tests[1].slots.SPEAKING.draftId, third.skillId);
  assert.equal(compacted.tests[2].id, custom.id);
  assert.equal(compacted.tests[2].title, 'My mock');
  await assert.rejects(submit(beforeDelete), { code: 'EXAM_IMPORT_TARGET_CHANGED' });
  await assert.rejects(submit(oldThird), { code: 'EXAM_IMPORT_TARGET_CHANGED' });
  const moved = await submit(await payload({ ...speaking, testNo: 2 }));
  assert.equal(moved.skillId, third.skillId);
  assert.equal(moved.replayed, true);
  assert.equal(moved.testName, 'Test 2');
  const currentThird = await payload({ ...speaking, testNo: 3 });
  const replacement = await submit(currentThird);
  assert.notEqual(replacement.skillId, third.skillId);
  assert.equal(replacement.replayed, false);
  assert.equal((await submit(currentThird)).replayed, true);
  assert.equal((await readSet()).tests[2].slots.SPEAKING.draftId, replacement.skillId);
  await undo(replacement);
  assert.equal((await readSet()).tests[1].slots.SPEAKING.draftId, third.skillId);
  const newPayload = await payload({ ...speaking, testNo: 4 });
  const imported = await submit(newPayload);
  assert.equal((await submit(newPayload)).skillId, imported.skillId);
  await undo(imported);
  assert.equal((await readSet()).tests.length, 3);

  await t.test('Ghép tệp theo tên, chống gửi lặp và dọn tệp mới nếu nhập lỗi', async t => {
    const { importFormData } = await import('../../frontend/src/lib/exams/import-assets.ts');
    const { getEditorSkill } = await import('../dist/modules/exams/exam-editor.service.js');
    const png = new File([new Uint8Array([137, 80, 78, 71, 1])], 'Biểu đồ.png', { type: 'image/png' });
    const wav = new File(['RIFF1234WAVE'], 'record.wav', { type: 'audio/wav' });
    const upload = async (body, files) => {
      const response = new Response(importFormData(body, files));
      const bytes = Buffer.from(await response.arrayBuffer());
      return call('/exam-sets/:id/imports', bytes, {}, { 'content-type': response.headers.get('content-type') });
    };
    const objects = new Set();
    let deleteAttempts = 0;
    const oldKey = env.SUPABASE_SERVICE_ROLE_KEY;
    env.SUPABASE_SERVICE_ROLE_KEY = 'synthetic-storage';
    t.after(() => { env.SUPABASE_SERVICE_ROLE_KEY = oldKey; });
    t.mock.method(globalThis, 'fetch', async (url, init) => {
      const path = new URL(url).pathname.split('/object/' + env.STORAGE_BUCKET_EXAM_ASSETS + '/')[1];
      if (init.method === 'DELETE') {
        if (++deleteAttempts === 1) return Response.json({ message: 'busy' }, { status: 503 });
        for (const removed of JSON.parse(init.body).prefixes) {
          assert.ok(objects.delete(removed));
          await prisma.$executeRaw`delete from storage.objects where name = ${removed}`;
        }
        return Response.json([]);
      }
      assert.match(path, /^exam-skills\//);
      const mime = new Headers(init.headers).get('content-type');
      storagePaths.push(path);
      objects.add(path);
      await prisma.$executeRaw`insert into storage.objects(bucket_id, name, metadata)
        values (${env.STORAGE_BUCKET_EXAM_ASSETS}, ${path}, ${JSON.stringify({ mimetype: mime })}::jsonb)`;
      return Response.json({ Key: path });
    });
    const attachment = (field, file) => ({ field, file, row: 25 });
    const body = await payload({ ...writing, form: 'ACADEMIC', testNo: 4 });
    const files = [attachment('task_1_image', png)];
    await assert.rejects(upload(body, [attachment('task_1_image', wav)]), { code: 'EXAM_IMPORT_ASSET_INVALID' });
    await assert.rejects(upload({ ...body, form: 'GENERAL' }, files), { code: 'EXAM_IMPORT_ASSET_INVALID' });
    await assert.rejects(upload(body, [attachment('task_1_image', new File(['fake'], 'fake.png'))]), { code: 'EXAM_IMPORT_ASSET_INVALID' });
    assert.equal(objects.size, 0);
    const listeningBody = await payload({ ...listening, testNo: 4 });
    await assert.rejects(upload(listeningBody, [attachment('section_1_audio', wav),
      { field: 'section_1_audio', file: wav, row: 26 }]), error =>
      error.code === 'EXAM_IMPORT_ASSET_INVALID' && error.message.includes('Huong_dan · B26 · section_1_audio'));
    assert.equal(objects.size, 0);
    assert.equal((await readSet()).tests.length, 3);
    const result = await upload(body, files);
    const imagePath = (await getEditorSkill(result.skillId)).writing.tasks[0].imagePath;
    assert.ok(objects.has(imagePath));
    assert.equal((await upload(body, files)).replayed, true);
    assert.equal(objects.size, 1);
    const changed = new File([png, 'new'], png.name);
    const replaced = await upload(await payload({ ...writing, form: 'ACADEMIC', testNo: 4 }), [attachment('task_1_image', changed)]);
    assert.notEqual(replaced.requestKey, result.requestKey);
    await undo(replaced);
    assert.equal(deleteAttempts, 2);
    assert.deepEqual([...objects], [imagePath]);
    await undo(replaced);
    assert.equal(deleteAttempts, 2);
    assert.equal((await getEditorSkill(result.skillId)).writing.tasks[0].imagePath, imagePath);
    const audio = await upload(await payload({ ...listening, testNo: 4 }), [attachment('section_3_audio', wav)]);
    const sections = (await getEditorSkill(audio.skillId)).listening.sections;
    assert.equal(sections[2].audio.name, wav.name);
    assert.equal(sections[0].audio, null);
    const image = await upload(await payload({ ...reading, testNo: 4 }), [attachment('passage_2_image', png)]);
    assert.equal((await getEditorSkill(image.skillId)).reading.sections[1].images[0].name, png.name);
    const shared = await upload(await payload({ ...writing, form: 'ACADEMIC', testNo: 4 }), [
      attachment('task_1_image', new File([png, 'shared'], png.name)),
    ]);
    const sharedPath = (await getEditorSkill(shared.skillId)).writing.tasks[0].imagePath;
    await prisma.$executeRaw`update public.exam_sections set image_path = ${sharedPath} where exam_skill_id = ${audio.skillId}::uuid`;
    await undo(shared);
    assert.ok(objects.has(sharedPath));
    assert.equal(deleteAttempts, 2);
    await prisma.$executeRaw`update public.exam_sections set image_path = null where exam_skill_id = ${audio.skillId}::uuid`;
    await undo(shared);
    assert.ok(!objects.has(sharedPath));

    const firstAudio = await upload(await payload({ ...listening, testNo: 4 }), [attachment('section_1_audio', wav)]);
    const audioSections = async () => (await getEditorSkill(firstAudio.skillId)).listening.sections.map(s => s.audio?.path);
    const original = await audioSections();
    assert.equal(original[2], sections[2].audio.path);
    const replacement = await upload(await payload({ ...listening, testNo: 4 }), [
      attachment('section_3_audio', new File([wav, 'new'], wav.name)),
    ]);
    const updated = await audioSections();
    assert.equal(updated[0], original[0]);
    assert.notEqual(updated[2], original[2]);
    assert.ok(objects.has(updated[2]));
    await undo(replacement);
    assert.deepEqual(await audioSections(), original);
    assert.ok(objects.has(original[2]));
    assert.ok(!objects.has(updated[2]));
    const invalid = await payload({ ...reading, testNo: 5 });
    invalid.content.sections[0].images = [{ name: 'missing', path: 'missing.png' }];
    const before = objects.size;
    await assert.rejects(upload(invalid, [attachment('passage_2_image', png)]), { code: 'EXAM_IMPORT_ASSET_INVALID' });
    assert.equal(objects.size, before);
    assert.equal((await readSet()).tests.length, 4);
    const newTest = await upload(await payload({ ...reading, testNo: 5 }), [attachment('passage_1_image', png)]);
    assert.equal(objects.size, before + 1);
    await undo(newTest);
    assert.equal(objects.size, before);
    await deleteTest(result.set.tests[3].id, adminId);
  });

  await prisma.exams.update({ where: { id: custom.id }, data: { order_no: 4 } });
  await assert.rejects(submit(await payload({ ...speaking, testNo: 5 })), { code: 'EXAM_IMPORT_TEST_NUMBER' });
  const filled = await submit(await payload({ ...writing, testNo: 3 }));
  assert.equal(filled.createdTest, true);
  assert.deepEqual((await readSet()).tests.map(t => t.orderNo), [1, 2, 3, 4]);
  await undo(filled);
  assert.equal((await readSet()).tests[3].id, custom.id);
});
