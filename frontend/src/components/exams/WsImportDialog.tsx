/// <reference types="vite/client" />

import { useRef, useState } from "react";
import { StaffDataTable } from "../shared/StaffDataTable";
import { Button, Dialog, DialogBody, DialogFoot, DialogHead } from "../shared/ui";
import { navigate } from "../../lib/auth/auth";
import { errorInfo, type ExamSetAdmin } from "../../lib/exams/exam-admin";
import {
  LISTENING_SHEETS,
  parseListeningSheets,
  parseReadingSheets,
  READING_SHEETS,
  type ListeningImport,
  type ReadingImport,
} from "../../lib/exams/reading-import";
import {
  parseWsSheets,
  testTargetIssue,
  WS_SHEETS,
  type WsIssue,
  type WsParsed,
  type WsSkill,
} from "../../lib/exams/ws-import";
import { applyWsImport, importSlotKey, wsSkillName, type ImportData, type WsImportResult } from "../../lib/exams/ws-import-apply";
import { matchImportFiles, type ImportAttachment } from "../../lib/exams/import-assets";
import { readWorkbookSheets } from "../../lib/shared/xlsx-workbook";

export type ImportSkill = WsSkill | "READING" | "LISTENING";

const templateFile: Record<ImportSkill, string> = { LISTENING: "mau-de-listening.xlsx", READING: "mau-de-reading.xlsx", WRITING: "mau-de-writing.xlsx", SPEAKING: "mau-de-speaking.xlsx" };
const editorPage: Record<ImportSkill, string> = { LISTENING: "AdminListeningEditor", READING: "AdminReadingEditor", WRITING: "AdminWritingEditor", SPEAKING: "AdminSpeakingEditor" };
const skillLabel: Record<ImportSkill, string> = { LISTENING: "Listening", READING: "Reading", WRITING: "Writing", SPEAKING: "Speaking" };
const introText: Record<ImportSkill, string> = {
  LISTENING: "Mỗi tệp ứng với một đề Listening theo test_no, gồm transcript 4 Section, nhóm câu hỏi, đáp án và giải thích. Khi ghi đè bản nháp, nội dung và ảnh cũ sẽ bị thay thế. Để thay ghi âm của một Section, hãy đính kèm tệp mới đúng tên ghi trong Excel. Section không có tệp mới sẽ giữ nguyên ghi âm cũ. Bạn có thể thêm bản đồ và sơ đồ trong trình soạn đề sau khi nhập.",
  READING: "Mỗi tệp là một đề Reading của một Test (theo test_no): 3 bài đọc, các nhóm câu hỏi, đáp án và giải thích. Nội dung và ảnh cũ của bản nháp bị thay hết; ảnh bài đọc và sơ đồ tải lên trong editor sau khi nhập.",
  WRITING: "Mỗi tệp là một đề của một Test. Cột test_no cho biết nhập vào Test nào. Ảnh Task 1 tải lên trong editor sau khi nhập.",
  SPEAKING: "Mỗi tệp là một đề của một Test. Cột test_no cho biết nhập vào Test nào.",
};

const MODE_TEXT: Record<WsImportResult["mode"], string> = {
  new: "Tạo bản nháp mới",
  revision: "Tạo bản sửa từ bản đã đăng (bản đang đăng không đổi)",
  overwrite: "Ghi đè nội dung bản nháp đang có (có thể hoàn tác)",
};

type Props = {
  open: boolean;
  skill: ImportSkill;
  set: ExamSetAdmin;
  onClose: () => void;
  /** Gọi sau khi nhập xong để trang cập nhật bộ đề và hiện thông báo Hoàn tác. */
  onImported: (result: WsImportResult) => void;
};

function targetNote(data: ImportData, set: ExamSetAdmin): string {
  const test = set.tests.find(item => item.orderNo === data.testNo);
  if (!test) return `Test ${data.testNo} chưa có, sẽ được tạo mới.`;
  const slot = test.slots[importSlotKey(data)];
  if (slot?.draftId) return `${test.title}: đã có bản nháp ${wsSkillName(data)}, nội dung sẽ bị thay bằng nội dung trong tệp.`;
  if (slot?.liveId) return `${test.title}: ${wsSkillName(data)} đã đăng, sẽ tạo một bản sửa mới từ bản đang đăng.`;
  return `${test.title}: chưa có ${wsSkillName(data)}, sẽ tạo bản nháp mới.`;
}

export default function WsImportDialog({ open, skill, set, onClose, onImported }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const attachments = useRef<ImportAttachment[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<"check" | "save" | null>(null);
  const [issues, setIssues] = useState<WsIssue[]>([]);
  const [parsed, setParsed] = useState<ImportData | null>(null);
  const [error, setError] = useState("");
  const [result, setResult] = useState<WsImportResult | null>(null);

  function reset() {
    attachments.current = [];
    setFile(null);
    setIssues([]);
    setParsed(null);
    setError("");
    setResult(null);
  }

  function close() {
    if (busy === "save") return;
    reset();
    onClose();
  }

  async function check(selection: File[]) {
    const books = selection.filter(item => /\.xlsx$/i.test(item.name));
    const next = books[0];
    attachments.current = [];
    setFile(next ?? null);
    setIssues([]);
    setParsed(null);
    setError("");
    setResult(null);
    setBusy("check");
    try {
      if (books.length !== 1) throw new Error("Chọn đúng một tệp Excel .xlsx cùng các tệp đính kèm nếu có.");
      const names = skill === "READING" ? READING_SHEETS : skill === "LISTENING" ? LISTENING_SHEETS : WS_SHEETS[skill];
      const sheets = await readWorkbookSheets(next, names);
      const outcome: { issues: WsIssue[]; data: ReadingImport | ListeningImport | WsParsed | null } = skill === "READING"
        ? parseReadingSheets(sheets)
        : skill === "LISTENING"
          ? parseListeningSheets(sheets)
          : parseWsSheets(skill, sheets);
      const found = [...outcome.issues];
      if (outcome.data) {
        const matched = matchImportFiles(outcome.data, sheets.Huong_dan, selection.filter(item => item !== next));
        found.push(...matched.issues);
        attachments.current = matched.attachments;
        const problem = testTargetIssue(outcome.data.testNo, set.tests.map(test => test.orderNo));
        if (problem) found.push({ sheet: "Huong_dan", row: 1, column: "B", field: "test_no", message: problem });
      }
      setIssues(found);
      setParsed(found.length ? null : outcome.data);
    } catch (failure: unknown) {
      setError(failure instanceof Error ? failure.message : "Không đọc được tệp Excel.");
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    if (!parsed || !file || busy) return;
    setBusy("save");
    setError("");
    try {
      const done = await applyWsImport(set, parsed, file.name, attachments.current);
      setResult(done);
      onImported(done);
    } catch (failure: unknown) {
      setError(errorInfo(failure).message || "Không nhập được đề. Chưa có gì được lưu.");
    } finally {
      setBusy(null);
    }
  }

  const template = `${import.meta.env.BASE_URL}templates/${templateFile[skill]}`;

  return (
    <Dialog open={open} onClose={close} label={`Nhập ${skillLabel[skill]} từ Excel`} width={720}>
      <DialogBody>
        <DialogHead
          title={`Nhập ${skillLabel[skill]} từ Excel`}
          description={introText[skill]}
          onClose={close}
        />
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={input}
            type="file"
            hidden
            multiple={skill !== "SPEAKING"}
            accept={skill === "SPEAKING" ? ".xlsx" : skill === "LISTENING" ? ".xlsx,.mp3,.wav,.m4a" : ".xlsx,.jpg,.jpeg,.png,.webp"}
            onChange={event => {
              const selected = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = "";
              if (selected.length) void check(selected);
            }}
          />
          <Button variant="primary" disabled={busy !== null || !!result} onClick={() => input.current?.click()}>
            {file ? "Chọn tệp khác" : "Chọn tệp .xlsx"}
          </Button>
          <Button as="a" href={template} download>Tải tệp mẫu</Button>
          {file && <span className="break-all text-sm">{file.name}</span>}
        </div>

        {busy === "check" && <p role="status">Đang kiểm tra tệp…</p>}
        {error && <p className="ui-dlg__alert" role="alert">{error}</p>}

        {!!issues.length && (
          <>
            <p className="ui-dlg__alert" role="alert">
              Tệp còn {issues.length} lỗi, chưa lưu gì. Sửa các ô dưới đây rồi chọn lại tệp.
            </p>
            <StaffDataTable label="Kết quả kiểm tra từng ô">
              <thead><tr><th scope="col">Vị trí</th><th scope="col">Trường</th><th scope="col">Lỗi</th></tr></thead>
              <tbody>
                {issues.map((issue, index) => (
                  <tr key={`${issue.sheet}-${issue.row}-${issue.column}-${index}`}>
                    <td className="whitespace-nowrap">{issue.sheet} · {issue.column ? `${issue.column}${issue.row}` : `dòng ${issue.row}`}</td>
                    <td>{issue.field || "—"}</td>
                    <td>{issue.message}</td>
                  </tr>
                ))}
              </tbody>
            </StaffDataTable>
          </>
        )}

        {parsed && !result && (
          <div role="status" className="grid gap-1">
            <p><strong>Tệp hợp lệ.</strong> {wsSkillName(parsed)} · Test {parsed.testNo}.</p>
            <p>{targetNote(parsed, set)}</p>
          </div>
        )}

        {result && (
          <div role="status" className="grid gap-1">
            <p><strong>Đã nhập {result.skillName} vào {result.testName}.</strong></p>
            <p>{result.replayed ? "Tệp này đã được nhập" : MODE_TEXT[result.mode] + (result.createdTest ? ". Test này vừa được tạo mới" : "")}. Mở editor để xem lại và tải ảnh (nếu có).{result.undo && " Bấm Hoàn tác trong thông báo nếu cần."}</p>
          </div>
        )}

        <DialogFoot>
          {result ? (
            <>
              <Button onClick={close}>Đóng</Button>
              <Button variant="primary" onClick={() => { reset(); onClose(); navigate(`${editorPage[skill]}?skillId=${result.skillId}`); }}>
                Mở editor
              </Button>
            </>
          ) : (
            <>
              <Button disabled={busy === "save"} onClick={close}>Hủy</Button>
              <Button variant="primary" disabled={!parsed || busy !== null} onClick={() => void save()}>
                {busy === "save" ? "Đang nhập…" : "Nhập vào đề"}
              </Button>
            </>
          )}
        </DialogFoot>
      </DialogBody>
    </Dialog>
  );
}
