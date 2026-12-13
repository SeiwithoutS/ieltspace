import { importFormData, type ImportAttachment } from "./import-assets";
import { apiFetch } from "../shared/api";
import type { ExamSetAdmin } from "./exam-admin";
import { slotKeyOf } from "./ws-import";
import { listeningSlotKey, readingSlotKey } from "./reading-import";
import { examImportPayload, type ImportData } from "./ws-import-payload";

export type { ImportData } from "./ws-import-payload";

export type WsImportResult = {
  set: ExamSetAdmin;
  skillId: string;
  testName: string;
  skillName: string;
  /** Tạo Test mới theo test_no. */
  createdTest: boolean;
  replayed: boolean;
  /** "new": tạo bản nháp mới, "revision": tạo bản sửa từ bản đã đăng, "overwrite": ghi đè bản nháp đang có. */
  mode: "new" | "revision" | "overwrite";
  /** Hoàn tác: gỡ bản nháp vừa tạo (và Test vừa tạo), hoặc khôi phục nội dung bản nháp cũ. Trả về bộ đề mới nhất. */
  undo: (() => Promise<ExamSetAdmin>) | null;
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

export async function applyWsImport(set: ExamSetAdmin, data: ImportData, fileName: string, attachments: ImportAttachment[] = []): Promise<WsImportResult> {
  const payload = examImportPayload(set, data, fileName);
  const url = "/admin/exam-sets/" + set.id + "/imports";
  const { requestKey, undoToken, ...saved } = await apiFetch<Omit<WsImportResult, "skillName" | "undo"> & { requestKey: string; undoToken: string | null }>(url, {
    method: "POST",
    ...(attachments.length ? { body: importFormData(payload, attachments) } : { json: payload }),
  });
  return {
    ...saved,
    skillName: wsSkillName(data),
    undo: undoToken ? () => apiFetch<ExamSetAdmin>(url + "/" + requestKey + "/undo", { method: "POST", json: { undoToken } }) : null,
  };
}
