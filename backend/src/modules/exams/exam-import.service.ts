import { attachImportAssets, type ImportAssets } from './exam-import-assets.js';
import { getStorageClient, removeObjects } from '../../integrations/storage/supabase-storage.js';
import { createHash, randomUUID } from 'node:crypto';
import type { Prisma, PrismaClient } from '@prisma/client';
import { env } from '../../config.js';
import { HttpError } from '../../utils/http.js';
import type { EditorSkill, LrContent } from './exam-content.mapper.js';
import {
  assertSkillAssetPath, collectUsedPaths, createRevisionDraftInTx, deleteSkillInTx, getEditorSkillInTx, saveSkillContentInTx,
} from './exam-editor.service.js';
import type { ExamImportInput } from './exam-import.schema.js';
import { lockExamSet, loadExamSetAdmin } from './exam-sets.service.js';
import { createSkillInTx } from './exam-skills.service.js';
import { addTestInTx, deleteTestInTx, nextTestNumber } from './exam-tests.service.js';
import { examAudioTypes, examImageTypes, type LrPatch } from './exams.schemas.js';
import type { SlotKey } from './exam-rules.js';

type Tx = Prisma.TransactionClient;
type SaveInput = Parameters<typeof saveSkillContentInTx>[2];
type Receipt = {
  hash: string;
  setId: string;
  examId: string;
  skillId: string;
  updatedAt: string;
  testName: string;
  createdTest: boolean;
  mode: 'new' | 'revision' | 'overwrite';
  previous: EditorSkill | null;
  undoToken: string;
  uploaded?: string[];
};

const transactionOptions = { timeout: 60_000, maxWait: 20_000 };

function requestIdentity(setId: string, input: ExamImportInput, examId?: string, files: ImportAssets = []) {
  const hash = createHash('sha256').update(JSON.stringify([
    setId, examId ?? input.testNo, input.skill, 'form' in input ? input.form : null, input.content,
    ...files.map(({ field, name, hash }) => [field, name, hash]),
  ], (_key, value: unknown) => value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))
    : value)).digest('hex');
  const requestKey = `${hash.slice(0, 8)}-${hash.slice(8, 12)}-8${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
  return { hash, requestKey };
}

async function readReceipt(tx: Tx, key: string) {
  const [row] = await tx.$queryRaw<{ receipt: Receipt | null; status: string; actorId: string | null }[]>`
    select exam_receipt as receipt, status, created_by as "actorId"
    from public.import_batches where request_key = ${key}::uuid
  `;
  return row;
}

function groupIds(content: LrContent | null): string[] {
  return content?.sections.flatMap(section => section.groups.flatMap(group => group.id ? [group.id] : [])) ?? [];
}

function importContent(input: ExamImportInput, base: EditorSkill): SaveInput {
  const baseUpdatedAt = base.updatedAt;
  if (input.skill === 'READING' || input.skill === 'LISTENING') {
    const reading = input.skill === 'READING';
    const previous = reading ? base.reading : base.listening;
    const patch = {
      sections: input.content.sections.map(section => ({
        ...section,
        audio: reading ? section.audio : section.audio ?? previous?.sections.find(item => item.orderNo === section.orderNo)?.audio ?? null,
      })),
      upsertGroups: input.content.upsertGroups,
      deleteGroupIds: groupIds(previous),
    };
    const count = input.content.upsertGroups.reduce((sum, group) => sum + group.questions.reduce(
      (total, question) => total + question.numberTo - question.numberFrom + 1, 0), 0);
    if (reading ? count !== 40 : count < 1 || count > 40) {
      throw new HttpError(400, 'EXAM_IMPORT_QUESTION_COUNT', reading ? 'Tệp Reading phải đủ 40 câu.' : 'Tệp Listening phải có từ 1 đến 40 câu.');
    }
    return reading ? { baseUpdatedAt, reading: patch } : { baseUpdatedAt, listening: patch };
  }
  if (input.skill === 'WRITING') {
    return { baseUpdatedAt, writing: { tasks: input.content.tasks.map((task, index) => {
      const previous = base.writing?.tasks[index];
      return { ...task, imagePath: task.imagePath ?? previous?.imagePath ?? null, imageUrl: null,
        essayType: task.essayType ?? previous?.essayType ?? null, topic: task.topic ?? previous?.topic ?? null };
    }) } };
  }
  const previous = base.speaking;
  const content = input.content;
  return { baseUpdatedAt, speaking: {
    p13Minutes: previous?.p13Minutes ?? content.p13Minutes,
    part1: { ...content.part1, instruction: previous?.part1.instruction || content.part1.instruction, topic: content.part1.topic ?? previous?.part1.topic ?? null },
    part2: { ...content.part2, prepMinutes: previous?.part2.prepMinutes ?? content.part2.prepMinutes,
      speakMinutes: previous?.part2.speakMinutes ?? content.part2.speakMinutes, topic: content.part2.topic ?? previous?.part2.topic ?? null },
    part3: { ...content.part3, instruction: previous?.part3.instruction || content.part3.instruction, topic: content.part3.topic ?? previous?.part3.topic ?? null },
  } };
}

async function assertImportAssets(tx: Tx, skill: EditorSkill, content: SaveInput) {
  const lr = content.reading ?? content.listening;
  const assets = [
    ...(content.writing?.tasks.flatMap((task, index) => task.imagePath ? [{ path: task.imagePath, kind: 'image', field: `Task ${index + 1} · ảnh` }] : []) ?? []),
    ...(lr?.sections?.flatMap(section => [
      ...(section.images ?? []).map(image => ({ path: image.path, kind: 'image', field: `Phần ${section.orderNo} · ảnh` })),
      ...(section.audio ? [{ path: section.audio.path, kind: 'audio', field: `Section ${section.orderNo} · audio` }] : []),
    ]) ?? []),
    ...(lr?.upsertGroups?.flatMap(group => group.image ? [{ path: group.image.path, kind: 'image', field: `Phần ${group.sectionOrderNo} · ảnh nhóm ${group.orderNo}` }] : []) ?? []),
  ];
  if (!assets.length) return;

  const stored = await tx.$queryRaw<{ name: string; mime: string | null }[]>`
    select name, metadata->>'mimetype' as mime from storage.objects
    where bucket_id = ${env.STORAGE_BUCKET_EXAM_ASSETS} and name = any(${assets.map(asset => asset.path)}::text[])
  `;
  const mimeByPath = new Map(stored.map(item => [item.name, item.mime]));
  for (const { path, kind, field } of assets) {
    const mime = mimeByPath.get(path)?.split(';')[0].trim().toLowerCase();
    const allowed = kind === 'image' ? examImageTypes : examAudioTypes;
    if (!mime || !allowed.includes(mime)) {
      throw new HttpError(400, 'EXAM_IMPORT_ASSET_INVALID', `${field}: không tìm thấy tệp phù hợp trong kho lưu trữ.`, { field });
    }
    try {
      await assertSkillAssetPath(tx, path, { exam_id: skill.exam.id, skill: skill.skill, form: skill.form });
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      throw new HttpError(400, 'EXAM_IMPORT_ASSET_INVALID', `${field}: tệp không thuộc kỹ năng của Test này.`, { field });
    }
  }
}

async function importResponse(tx: Tx, requestKey: string, receipt: Receipt, replayed: boolean, undoToken: string | null) {
  return {
    requestKey, replayed, undoToken, skillId: receipt.skillId, testName: receipt.testName,
    createdTest: receipt.createdTest, mode: receipt.mode,
    set: await loadExamSetAdmin(tx, receipt.setId),
  };
}

export async function importExam(prisma: PrismaClient, setId: string, input: ExamImportInput, actorId: string, files: ImportAssets = []) {
  const uploaded: string[] = [];
  let uploadRequestKey: string | undefined;
  return prisma.$transaction(async tx => {
    await lockExamSet(tx, setId);
    const set = await loadExamSetAdmin(tx, setId);
    const target = set.tests.find(test => test.orderNo === input.testNo);
    if (input.expectedTest && target?.id !== input.expectedTest.id) {
      throw new HttpError(409, 'EXAM_IMPORT_TARGET_CHANGED', 'Test đã thay đổi. Tải lại bộ đề và kiểm tra trước khi nhập.');
    }
    const nextTest = nextTestNumber(set.tests.map(test => test.orderNo));
    if (!target && input.testNo !== nextTest) {
      throw new HttpError(400, 'EXAM_IMPORT_TEST_NUMBER', `Huong_dan · test_no: chỉ có thể tạo Test ${nextTest}.`);
    }
    const exam = target ?? await addTestInTx(tx, setId, undefined, actorId);
    // Số thứ tự có thể chuyển sang Test khác khi xóa. Biên nhận cũ chỉ dùng lại đúng ID.
    let identity = requestIdentity(setId, input, exam.id, files);
    let row = target ? await readReceipt(tx, identity.requestKey) : undefined;
    if (target && !row && !files.length) {
      const legacy = requestIdentity(setId, input);
      const previous = await readReceipt(tx, legacy.requestKey);
      if (previous?.receipt?.examId === exam.id) {
        identity = legacy;
        row = previous;
      }
    }
    const { hash, requestKey } = identity;
    if (row && (row.receipt?.hash !== hash || row.receipt?.setId !== setId || row.receipt.examId !== exam.id)) {
      throw new HttpError(409, 'EXAM_IMPORT_REQUEST_CONFLICT', 'Mã nhập đề đã được dùng cho nội dung khác.');
    }
    if (row?.receipt && row.status === 'COMPLETED') {
      const skill = await tx.exam_skills.findUnique({ where: { id: row.receipt.skillId }, select: { status: true, updated_at: true } });
      if (!skill) throw new HttpError(409, 'EXAM_IMPORT_RESULT_REMOVED', 'Bản nháp của lần nhập này đã bị xóa.');
      const canUndo = skill.status === 'DRAFT' && skill.updated_at.toISOString() === row.receipt.updatedAt;
      return importResponse(tx, requestKey, { ...row.receipt, testName: exam.title }, true, canUndo ? row.receipt.undoToken : null);
    }

    if (target?.updatedAt !== input.expectedTest?.updatedAt) {
      throw new HttpError(409, 'EXAM_IMPORT_TARGET_CHANGED', 'Test đã thay đổi. Tải lại bộ đề và kiểm tra trước khi nhập.');
    }

    const form = 'form' in input ? input.form : null;
    const slotKey = (form ? `${input.skill}_${form}` : input.skill) as SlotKey;
    const slot = target?.slots[slotKey];
    const mode = slot?.draftId ? 'overwrite' : slot?.liveId ? 'revision' : 'new';
    const base = slot?.draftId ? await getEditorSkillInTx(tx, slot.draftId)
      : slot?.liveId ? (await createRevisionDraftInTx(tx, slot.liveId, actorId)).skill
      : await getEditorSkillInTx(tx, (await createSkillInTx(tx, exam.id, input.skill, form, actorId)).created.id);
    const content = importContent(input, base);
    uploadRequestKey = requestKey;
    await attachImportAssets(base.id, content, files, uploaded);
    await assertImportAssets(tx, base, content);
    // Preserve replaced assets for the existing undo action. Nothing is removed from Storage during import.
    const { updatedSkill } = await saveSkillContentInTx(tx, base.id, content, actorId);
    const receipt: Receipt = {
      hash, setId, examId: exam.id, skillId: base.id, ...(uploaded.length ? { uploaded } : {}), updatedAt: updatedSkill.updatedAt,
      testName: exam.title, createdTest: !target, mode, previous: mode === 'overwrite' ? base : null, undoToken: randomUUID(),
    };
    await tx.$executeRaw`
      insert into public.import_batches (request_key, import_type, exam_id, skill, form, file_name, status, created_by, completed_at, exam_receipt)
      values (${requestKey}::uuid, ${`EXAM_${input.skill}`}, ${exam.id}::uuid, ${input.skill}, ${form}, ${input.fileName},
        'COMPLETED', ${actorId}::uuid, now(), ${JSON.stringify(receipt)}::jsonb)
      on conflict (request_key) do update set exam_id = excluded.exam_id, file_name = excluded.file_name,
        status = excluded.status, created_by = excluded.created_by, completed_at = excluded.completed_at, exam_receipt = excluded.exam_receipt
    `;
    return importResponse(tx, requestKey, receipt, false, receipt.undoToken);
  }, transactionOptions).catch(async error => {
    if (uploaded.length && uploadRequestKey) {
      // Khi mất kết nối lúc commit, chỉ dọn khi xác nhận không có biên nhận của lần tải này.
      const committed = await prisma.$queryRaw<{ found: boolean }[]>`
        select exists(select 1 from public.import_batches
          where request_key = ${uploadRequestKey}::uuid and exam_receipt->'uploaded' ?| ${uploaded}::text[]) as found
      `.catch(() => null);
      if (committed?.[0]?.found === false) await removeObjects(uploaded);
    }
    throw error;
  });
}

function restoreLr(saved: LrContent | null, previous: LrContent): LrPatch {
  return {
    deleteGroupIds: groupIds(saved),
    sections: previous.sections,
    upsertGroups: previous.sections.flatMap(section => section.groups.map((group, index) => ({
      ...group, id: null, sectionOrderNo: section.orderNo, orderNo: index + 1,
    }))),
  };
}

// Chỉ thu hồi sau khi hoàn tác đã commit. Kiểm tra lại tham chiếu trước mỗi lần thử.
async function cleanupUndoUploads(prisma: PrismaClient, setId: string, paths: string[]) {
  if (!paths.length) return;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await prisma.$transaction(async tx => {
        await lockExamSet(tx, setId);
        const used = await collectUsedPaths(tx, paths);
        const orphans = await tx.$queryRaw<{ name: string }[]>`
          select o.name from storage.objects o
          where o.bucket_id = ${env.STORAGE_BUCKET_EXAM_ASSETS} and o.name = any(${paths}::text[])
            and not exists (select 1 from public.import_assets ia where ia.storage_path = o.name)
            and not exists (select 1 from public.import_batches b where b.status = 'COMPLETED'
              and position(to_jsonb(o.name)::text in (b.exam_receipt->'previous')::text) > 0)
        `;
        const unused = orphans.map(row => row.name).filter(path => !used.has(path));
        if (!unused.length) return;
        const { error } = await getStorageClient().storage.from(env.STORAGE_BUCKET_EXAM_ASSETS).remove(unused);
        if (error) throw error;
      }, transactionOptions);
      return;
    } catch {
      if (attempt === 1) console.warn('Không kiểm tra được tệp sau hoàn tác nhập đề.');
    }
  }
}

export async function undoExamImport(prisma: PrismaClient, setId: string, requestKey: string, undoToken: string, actorId: string) {
  let paths: string[] = [];
  const result = await prisma.$transaction(async tx => {
    await lockExamSet(tx, setId);
    const row = await readReceipt(tx, requestKey);
    const receipt = row?.receipt;
    if (!receipt || receipt.setId !== setId || receipt.undoToken !== undoToken) {
      throw new HttpError(404, 'EXAM_IMPORT_NOT_FOUND', 'Không tìm thấy lần nhập đề.');
    }
    paths = (receipt.uploaded ?? []).filter(path => path.startsWith('exam-skills/' + receipt.skillId + '/')
      && /^exam-skills\/[0-9a-f-]+\/(?:audio\/)?[0-9a-f-]+\.[a-z0-9]+$/i.test(path));
    if (row.status === 'CANCELLED') return loadExamSetAdmin(tx, setId);
    const current = await getEditorSkillInTx(tx, receipt.skillId);
    if (current.status !== 'DRAFT' || current.updatedAt !== receipt.updatedAt) {
      throw new HttpError(409, 'EXAM_IMPORT_TARGET_CHANGED', 'Bản nháp đã được thay đổi sau khi nhập. Không thể hoàn tác.');
    }
    if (receipt.previous) {
      const { writing, speaking, reading, listening } = receipt.previous;
      const restore = {
        baseUpdatedAt: current.updatedAt,
        writing: writing ?? undefined,
        speaking: speaking ?? undefined,
        reading: reading ? restoreLr(current.reading, reading) : undefined,
        listening: listening ? restoreLr(current.listening, listening) : undefined,
      };
      await assertImportAssets(tx, current, restore);
      await saveSkillContentInTx(tx, current.id, restore, actorId);
    } else {
      const siblings = await tx.exam_skills.count({ where: { exam_id: receipt.examId, id: { not: current.id } } });
      if (receipt.createdTest && siblings === 0) {
        // A later Test must retain its number even if this newly created one is undone.
        const later = await tx.exams.count({ where: { exam_set_id: setId, order_no: { gt: current.exam.orderNo } } });
        if (later === 0) return deleteTestInTx(tx, receipt.examId, actorId);
      }
      await deleteSkillInTx(tx, current.id, actorId);
    }
    await tx.$executeRaw`update public.import_batches set status = 'CANCELLED' where request_key = ${requestKey}::uuid`;
    return loadExamSetAdmin(tx, setId);
  }, transactionOptions);
  await cleanupUndoUploads(prisma, setId, paths);
  return result;
}
