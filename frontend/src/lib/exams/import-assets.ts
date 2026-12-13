import type { WsIssue } from "./ws-import";
import type { ImportData } from "./ws-import-payload";

export type ImportAttachment = { field: string; row: number; file: File };

export function matchImportFiles(data: ImportData, settings: string[][], files: File[]) {
  const issues: WsIssue[] = [];
  const attachments: ImportAttachment[] = [];
  const used = new Set<File>();
  const seen = new Set<string>();
  const allowed = data.skill === "LISTENING" ? /^section_[1-4]_audio$/
    : data.skill === "READING" ? /^passage_[1-3]_image$/
    : data.skill === "WRITING" && data.form === "ACADEMIC" ? /^task_1_image$/ : null;
  settings.forEach(([key, value], index) => {
    const field = String(key ?? "").trim().toLowerCase();
    if (!/^(task|passage|section)_.*_(image|audio)$/.test(field)) return;
    const name = String(value ?? "").trim().normalize();
    if (!name) return;
    const row = index + 1;
    function issue(message: string) {
      issues.push({ sheet: "Huong_dan", row, column: "B", field, message });
    }
    if (!allowed?.test(field)) return issue("Tệp không áp dụng cho kỹ năng hoặc hình thức đề này.");
    if (seen.has(field)) return issue("Trường tệp bị lặp.");
    seen.add(field);
    const matches = files.filter(file => file.name.normalize() === name);
    if (!matches.length) return issue("Chọn kèm tệp " + name + " cùng với tệp Excel.");
    if (matches.length > 1) return issue("Có nhiều tệp cùng tên " + name + ".");
    const file = matches[0];
    used.add(file);
    const audio = field.endsWith("_audio");
    if (!(audio ? /\.(mp3|wav|m4a)$/i : /\.(jpe?g|png|webp)$/i).test(name))
      return issue(audio ? "Chỉ nhận MP3, WAV hoặc M4A." : "Chỉ nhận JPG, PNG hoặc WebP.");
    if (!file.size || file.size > (audio ? 50 : 5) * 1024 ** 2)
      return issue(audio ? "Ghi âm cần có dữ liệu và tối đa 50 MiB." : "Ảnh cần có dữ liệu và tối đa 5 MiB.");
    attachments.push({ field, row, file });
  });
  if (attachments.reduce((total, item) => total + item.file.size, 0) > 50 * 1024 ** 2) {
    issues.push({ sheet: "Huong_dan", row: 1, column: "B", field: "file", message: "Tổng dung lượng tệp đính kèm tối đa 50 MiB." });
  }
  if (!issues.length && files.some(file => !used.has(file))) {
    issues.push({ sheet: "Huong_dan", row: 1, column: "B", field: "file", message: "Có tệp đính kèm chưa được khai tên trong mẫu." });
  }
  return { issues, attachments };
}

export function importFormData(payload: unknown, attachments: ImportAttachment[]) {
  const form = new FormData();
  form.set("payload", JSON.stringify(payload));
  for (const { field, row, file } of attachments) {
    form.set(field + ":" + row, file, file.name.normalize());
  }
  return form;
}
