import {
  addTest,
  createSkill,
  deleteSkill,
  deleteTest,
  getSet,
  type ExamSetAdmin,
} from "./exam-admin";
import {
  createRevisionDraft,
  getEditorSkill,
  saveSkillContent,
  type EditorSkill,
} from "./exam-editor";
import { slotKeyOf, toSpeakingContent, toWritingContent, type WsParsed } from "./ws-import";
import {
  listeningSlotKey,
  readingSlotKey,
  toListeningContent,
  toReadingContent,
  toReadingPatch,
  toRestorePatch,
  type ListeningImport,
  type ReadingImport,
} from "./reading-import";
import type { LrContent } from "./lr-editor/types";

export type ImportData = WsParsed | ReadingImport | ListeningImport;

export type WsImportResult = {
  set: ExamSetAdmin;
  skillId: string;
  testName: string;
  skillName: string;
  /** Tạo Test mới theo test_no. */
  createdTest: boolean;
  /** "new": tạo bản nháp mới, "revision": tạo bản sửa từ bản đã đăng, "overwrite": ghi đè bản nháp đang có. */
  mode: "new" | "revision" | "overwrite";
  /** Hoàn tác: gỡ bản nháp vừa tạo (và Test vừa tạo), hoặc khôi phục nội dung bản nháp cũ. Trả về bộ đề mới nhất. */
  undo: () => Promise<ExamSetAdmin>;
};

export function wsSkillName(data: ImportData): string {
  if (data.skill === "SPEAKING") return "Speaking";
  if (data.skill === "LISTENING") return "Listening";
  const name = data.skill === "READING" ? "Reading" : "Writing";
  return data.form === "ACADEMIC" ? `${name} Academic` : `${name} General Training`;
}

export function importSlotKey(data: ImportData) {
  if (data.skill === "LISTENING") return listeningSlotKey();
  return data.skill === "READING" ? readingSlotKey(data) : slotKeyOf(data);
}

/** Chọn bản nháp sẽ nhận nội dung nhập, theo trạng thái ô kỹ năng của Test. */
export async function applyWsImport(set: ExamSetAdmin, data: ImportData): Promise<WsImportResult> {
  let current = set;
  let test = current.tests.find(item => item.orderNo === data.testNo);
  let createdTestId: string | null = null;
  if (!test) {
    current = await addTest(set.id);
    test = current.tests.find(item => item.orderNo === data.testNo) ?? current.tests[current.tests.length - 1];
    if (!test || test.orderNo !== data.testNo) throw new Error(`Không tạo được Test ${data.testNo}. Tải lại trang rồi thử lại.`);
    createdTestId = test.id;
  }

  const testId = test.id;
  const slotKey = importSlotKey(data);
  const slot = test.slots[slotKey];
  let mode: WsImportResult["mode"];
  let base: EditorSkill;
  let skillId: string;
  try {
    if (slot?.draftId) {
      mode = "overwrite";
      skillId = slot.draftId;
      base = await getEditorSkill(skillId);
    } else if (slot?.liveId) {
      mode = "revision";
      base = await createRevisionDraft(slot.liveId);
      skillId = base.id;
    } else {
      mode = "new";
      const form = data.skill === "SPEAKING" || data.skill === "LISTENING" ? null : data.form === "ACADEMIC" ? "ACADEMIC" : "GENERAL";
      current = await createSkill(testId, data.skill, form);
      const created = current.tests.find(item => item.id === testId)?.slots[slotKey]?.draftId;
      if (!created) throw new Error("Không tạo được bản nháp cho kỹ năng này.");
      skillId = created;
      base = await getEditorSkill(skillId);
    }
  } catch (error) {
    if (createdTestId) await deleteTest(createdTestId).catch(() => undefined);
    throw error;
  }

  const previousReading: LrContent | null = base.reading;
  const previousListening: LrContent | null = base.listening;
  const content = data.skill === "READING"
    ? { reading: toReadingPatch(previousReading, toReadingContent(data)) }
    : data.skill === "LISTENING"
      ? { listening: toReadingPatch(previousListening, toListeningContent(data, previousListening)) }
      : data.skill === "WRITING"
        ? { writing: toWritingContent(data, base.writing) }
        : { speaking: toSpeakingContent(data, base.speaking) };
  let saved: EditorSkill;
  try {
    saved = await saveSkillContent(skillId, { baseUpdatedAt: base.updatedAt, ...content });
  } catch (error) {
    // Chưa ghi được nội dung thì gỡ phần vừa tạo để không để lại bản nháp trống.
    if (mode !== "overwrite") await deleteSkill(skillId).catch(() => undefined);
    if (createdTestId) await deleteTest(createdTestId).catch(() => undefined);
    throw error;
  }

  const previousWriting = base.writing;
  const previousSpeaking = base.speaking;
  const undo = async () => {
    if (mode === "overwrite") {
      await saveSkillContent(skillId, {
        baseUpdatedAt: saved.updatedAt,
        ...(data.skill === "READING" && saved.reading ? { reading: toRestorePatch(saved.reading, previousReading ?? { sections: [] }) } : {}),
        ...(data.skill === "LISTENING" && saved.listening ? { listening: toRestorePatch(saved.listening, previousListening ?? { sections: [] }) } : {}),
        ...(data.skill === "WRITING" && previousWriting ? { writing: previousWriting } : {}),
        ...(data.skill === "SPEAKING" && previousSpeaking ? { speaking: previousSpeaking } : {}),
      });
    } else {
      await deleteSkill(skillId);
      if (createdTestId) await deleteTest(createdTestId);
    }
    return getSet(set.id);
  };

  const finalSet = await getSet(set.id);
  return {
    set: finalSet,
    skillId,
    testName: finalSet.tests.find(item => item.id === testId)?.title ?? `Test ${data.testNo}`,
    skillName: wsSkillName(data),
    createdTest: createdTestId !== null,
    mode,
    undo,
  };
}
