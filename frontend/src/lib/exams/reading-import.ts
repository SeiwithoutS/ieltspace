import { LET, LIM, ROM, TYPE_MAP } from "./lr-editor/constants.ts";
import { fromLrState } from "./lr-editor/converters.ts";
import { diffLrContent } from "./lr-editor/diff.ts";
import { autoInstr, blanks, cnt, groupIssues, limOf, overLimit } from "./lr-editor/pure.ts";
import type {
  LrContent,
  LrEditorState,
  LrGroupExplanation,
  LrGroupItem,
  LrGroupState,
  LrPassageState,
  LrPatch,
  LrQuestionType,
} from "./lr-editor/types.ts";
import {
  cell,
  columnLetter,
  integerIn,
  isBlank,
  readSettings,
  readTestNo,
  type DataRow,
  type WsIssue,
} from "./ws-import.ts";

// Nhập đề Reading và Listening từ Excel: đọc bảng chuỗi, kiểm tra, dựng state editor L/R rồi đổi sang nội dung lưu.
// Hai kỹ năng dùng chung bộ kiểm tra; khác nhau ở sheet bài đọc/transcript, số phần và cách trỏ đoạn chứa đáp án.
// Hàm thuần, chạy được bằng node:test. Ảnh (bài đọc, sơ đồ, bản đồ) và ghi âm người nhập tự thêm trong editor.

export const READING_SHEETS = ["Huong_dan", "Passages", "Groups", "Questions"] as const;
export const LISTENING_SHEETS = ["Huong_dan", "Transcript", "Groups", "Questions"] as const;
export const READING_QUESTION_TOTAL = 40;

type Kind = "READING" | "LISTENING";

const QUESTION_HEAD = ["group_no", "question_no", "text", "options", "answer", "alt_answers", "para", "key_phrases", "note"] as const;
const GROUP_REST = ["type", "limit", "instruction", "options", "content"] as const;

const HEADERS = {
  READING: {
    Passages: ["passage_no", "title", "label", "text"],
    Groups: ["group_no", "passage_no", ...GROUP_REST],
    Questions: QUESTION_HEAD,
  },
  LISTENING: {
    Passages: ["section_no", "title", "line", "start_time", "text"],
    Groups: ["group_no", "section_no", ...GROUP_REST],
    Questions: QUESTION_HEAD,
  },
} as const;

type SheetName = "Passages" | "Groups" | "Questions";

/** Thông số riêng từng kỹ năng. */
const KIND = {
  READING: { sheetOf: { Passages: "Passages", Groups: "Groups", Questions: "Questions" }, count: 3, part: "Passage", textCol: 3, settings: ["test_no", "exam_form"] },
  LISTENING: { sheetOf: { Passages: "Transcript", Groups: "Groups", Questions: "Questions" }, count: 4, part: "Section", textCol: 4, settings: ["test_no"] },
} as const;

// Kỹ năng đang được kiểm tra. Hàm kiểm tra chạy đồng bộ nên giữ ở biến module để các hàm push/readTable không phải nhận thêm tham số.
let activeKind: Kind = "READING";

export type ReadingImport = {
  skill: "READING";
  testNo: number;
  form: "ACADEMIC" | "GENERAL";
  passages: LrPassageState[];
};

export type ListeningImport = {
  skill: "LISTENING";
  testNo: number;
  passages: LrPassageState[];
};

export type ReadingParseResult = { issues: WsIssue[]; data: ReadingImport | null };
export type ListeningParseResult = { issues: WsIssue[]; data: ListeningImport | null };

type Parsed = { testNo: number; form: "ACADEMIC" | "GENERAL"; passages: LrPassageState[] };

type Sheets = Record<string, string[][] | undefined>;

/** Các dạng nhập được từ xlsx. Diagram/Map cần vị trí nhãn trên ảnh nên thêm trong editor. */
export const READING_IMPORT_TYPES: LrQuestionType[] = [
  "SENTENCE_COMP", "SHORT_ANSWER", "SUMMARY_COMP", "NOTE_COMP", "SUMMARY_BOX", "TABLE_COMP",
  "MATCH_HEADING", "MATCH_INFO", "MATCH_ENDING", "MATCH_FEATURE", "MCQ_SINGLE", "MCQ_MULTI", "YNNG", "TFNG",
];

/** Listening bỏ Headings, Matching Information, Sentence Endings, TFNG, YNNG (như editor) và Plan/Map/Diagram. */
export const LISTENING_IMPORT_TYPES: LrQuestionType[] = [
  "NOTE_COMP", "SUMMARY_COMP", "SUMMARY_BOX", "SENTENCE_COMP", "SHORT_ANSWER", "TABLE_COMP",
  "MATCH_FEATURE", "MCQ_SINGLE", "MCQ_MULTI",
];

function readTable(name: SheetName, rows: string[][] | undefined, issues: WsIssue[]): DataRow[] | null {
  const expected = HEADERS[activeKind][name];
  const sheet = KIND[activeKind].sheetOf[name];
  const header = rows?.[0] ?? [];
  const wrong = expected.findIndex((field, index) => (header[index] ?? "").trim().toLowerCase() !== field);
  if (wrong >= 0) {
    issues.push({
      sheet, row: 1, column: columnLetter(wrong), field: expected[wrong],
      message: `Tiêu đề cột phải là "${expected[wrong]}". Giữ nguyên tên và thứ tự cột như tệp mẫu.`,
    });
    return null;
  }
  const out: DataRow[] = [];
  (rows ?? []).slice(1).forEach((cells, index) => {
    if (!isBlank(cells)) out.push({ row: index + 2, cells });
  });
  return out;
}

/** Tách danh sách theo dấu | hoặc xuống dòng. */
function splitList(value: string): string[] {
  return value.split(/\||\r?\n/).map(part => part.trim()).filter(Boolean);
}

function letterIndex(value: string, count: number): number {
  const v = value.trim().toUpperCase();
  if (v.length !== 1) return -1;
  const index = LET.indexOf(v);
  return index >= 0 && index < count ? index : -1;
}

const JUDGE_VALUES: Record<"TFNG" | "YNNG", Array<[string[], string]>> = {
  TFNG: [[["TRUE", "T"], "TRUE"], [["FALSE", "F"], "FALSE"], [["NOT GIVEN", "NG", "NOTGIVEN"], "NOT GIVEN"]],
  YNNG: [[["YES", "Y"], "YES"], [["NO", "N"], "NO"], [["NOT GIVEN", "NG", "NOTGIVEN"], "NOT GIVEN"]],
};

function judgeValue(type: "TFNG" | "YNNG", value: string): string | null {
  const v = value.trim().toUpperCase().replace(/\s+/g, " ");
  return JUDGE_VALUES[type].find(([names]) => names.includes(v))?.[1] ?? null;
}

function limitIndex(value: string): number | null {
  const v = value.trim().toUpperCase().replace(/\s+/g, " ");
  const index = LIM.findIndex(text => text === v);
  return index >= 0 ? index : null;
}

type GroupDef = {
  row: number;
  passageNo: number;
  type: LrQuestionType;
  limit: number | null;
  instruction: string;
  options: string[];
  content: string;
};

function push(issues: WsIssue[], sheet: SheetName, row: number, col: number, message: string) {
  issues.push({ sheet: KIND[activeKind].sheetOf[sheet], row, column: columnLetter(col), field: HEADERS[activeKind][sheet][col], message });
}

function parseTime(value: string): string | null {
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(value.trim());
  return match ? `${match[1].padStart(2, "0")}:${match[2]}` : null;
}

function parseCore(kind: Kind, sheets: Sheets): { issues: WsIssue[]; parsed: Parsed | null } {
  activeKind = kind;
  const info = KIND[kind];
  const isReading = kind === "READING";
  const issues: WsIssue[] = [];
  const passageRows = readTable("Passages", sheets[info.sheetOf.Passages], issues);
  const groupRows = readTable("Groups", sheets.Groups, issues);
  const questionRows = readTable("Questions", sheets.Questions, issues);

  let testNo: number | null = null;
  let form: "ACADEMIC" | "GENERAL" | null = isReading ? null : "ACADEMIC";
  const settings = readSettings([...info.settings], sheets.Huong_dan, issues);
  if (settings) {
    testNo = readTestNo(settings[0], issues);
    if (isReading) {
      const value = settings[1].toLowerCase();
      if (value === "academic") form = "ACADEMIC";
      else if (value === "general training") form = "GENERAL";
      else {
        issues.push({
          sheet: "Huong_dan", row: 2, column: "B", field: "exam_form",
          message: `"${settings[1]}" không hợp lệ. Dùng Academic hoặc General Training (ô B2 của sheet Huong_dan).`,
        });
      }
    }
  }
  if (!passageRows || !groupRows || !questionRows) return { issues, parsed: null };

  const partName = info.part;
  const partNos = Array.from({ length: info.count }, (_, i) => i + 1);

  // 1. Bài đọc / transcript
  const titles: string[] = partNos.map(() => "");
  const paras: string[][] = partNos.map(() => []);
  for (const row of passageRows) {
    const no = integerIn(cell(row, 0), 1, info.count);
    if (no === null) {
      push(issues, "Passages", row.row, 0, isReading ? "Số Passage chỉ nhận 1, 2 hoặc 3." : "Số Section chỉ nhận 1, 2, 3 hoặc 4.");
      continue;
    }
    const title = cell(row, 1);
    if (title) {
      if (titles[no - 1] && titles[no - 1] !== title) push(issues, "Passages", row.row, 1, `${partName} ${no} có hai tiêu đề khác nhau. Chỉ ghi tiêu đề ở dòng đầu của ${partName}.`);
      else titles[no - 1] = title;
    }
    const position = paras[no - 1].length;
    let prefix = "";
    if (isReading) {
      const expectedLabel = LET[position];
      const label = cell(row, 2).toUpperCase();
      if (label && label !== expectedLabel) push(issues, "Passages", row.row, 2, `Nhãn đoạn phải theo thứ tự A, B, C... Dòng này phải là ${expectedLabel}.`);
    } else {
      const line = cell(row, 2);
      if (line && line !== String(position + 1)) push(issues, "Passages", row.row, 2, `Số dòng transcript phải theo thứ tự 1, 2, 3... Dòng này phải là ${position + 1}.`);
      const start = cell(row, 3);
      if (start) {
        const time = parseTime(start);
        if (time === null) push(issues, "Passages", row.row, 3, `Mốc thời gian phải có dạng mm:ss, ví dụ 01:05 (định dạng ô là Văn bản). Nhận được "${start}".`);
        else prefix = `[${time}] `;
      }
    }
    const text = cell(row, info.textCol);
    if (!text) push(issues, "Passages", row.row, info.textCol, isReading ? "Đoạn văn chưa có nội dung." : "Dòng transcript chưa có nội dung.");
    paras[no - 1].push(prefix + text);
  }
  // Listening cho phép chưa có transcript (đề nguồn thường chỉ có ghi âm); editor vẫn báo thiếu khi đăng.
  if (isReading) {
    paras.forEach((list, index) => {
      if (!list.length) push(issues, "Passages", 2, 0, `Thiếu Passage ${index + 1}. Cần đủ 3 bài đọc.`);
    });
  }
  const passages: LrPassageState[] = paras.map((list, index) => ({
    orderNo: index + 1, title: titles[index], paras: list, audio: null, imgs: [], groups: [],
  }));

  // 2. Nhóm câu hỏi
  const allowed = isReading ? READING_IMPORT_TYPES : LISTENING_IMPORT_TYPES;
  const defs: GroupDef[] = [];
  groupRows.forEach((row, index) => {
    const no = integerIn(cell(row, 0), 1, 99);
    if (no !== index + 1) {
      push(issues, "Groups", row.row, 0, `group_no phải là ${index + 1} (đánh số liên tục từ 1, theo thứ tự câu hỏi).`);
    }
    const passageNo = integerIn(cell(row, 1), 1, info.count);
    if (passageNo === null) {
      push(issues, "Groups", row.row, 1, isReading ? "passage_no chỉ nhận 1, 2 hoặc 3." : "section_no chỉ nhận 1, 2, 3 hoặc 4.");
    } else if (defs.length && passageNo < defs[defs.length - 1].passageNo) {
      push(issues, "Groups", row.row, 1, isReading
        ? "Nhóm phải xếp theo thứ tự Passage (Passage 1 trước, rồi 2, rồi 3)."
        : "Nhóm phải xếp theo thứ tự Section (Section 1 trước, rồi 2, 3, 4).");
    }
    const type = cell(row, 2).toUpperCase() as LrQuestionType;
    let typeOk = true;
    if (!TYPE_MAP[type]) {
      push(issues, "Groups", row.row, 2, `"${cell(row, 2)}" không phải mã dạng câu hỏi. Chọn trong danh sách của tệp mẫu.`);
      typeOk = false;
    } else if (type === "DIAGRAM_COMP") {
      push(issues, "Groups", row.row, 2, isReading
        ? "Dạng Diagram/Map/Flow-chart cần đặt nhãn trên ảnh nên chưa nhập từ xlsx. Thêm nhóm này trong editor sau khi nhập."
        : "Dạng Plan/Map/Diagram Labelling cần đặt nhãn trên ảnh nên chưa nhập từ xlsx. Bỏ nhóm này khỏi tệp và thêm trong editor sau khi nhập.");
      typeOk = false;
    } else if (!allowed.includes(type)) {
      push(issues, "Groups", row.row, 2, `Dạng ${TYPE_MAP[type].label} không dùng trong ${isReading ? "Reading" : "Listening"}. Chọn trong danh sách của tệp mẫu.`);
      typeOk = false;
    }
    let limit: number | null = null;
    const limitText = cell(row, 3);
    if (limitText) {
      limit = limitIndex(limitText);
      if (limit === null) push(issues, "Groups", row.row, 3, `Giới hạn từ phải là một trong: ${LIM.join("; ")}. Hoặc để trống.`);
    }
    if (passageNo !== null && typeOk) {
      defs.push({
        row: row.row, passageNo, type, limit,
        instruction: cell(row, 4), options: splitList(cell(row, 5)),
        content: (row.cells[6] ?? "").trim(),
      });
    }
  });
  if (!groupRows.length) push(issues, "Groups", 2, 0, "Chưa có nhóm câu hỏi nào.");

  // 3. Câu hỏi theo nhóm
  const byGroup = new Map<number, DataRow[]>();
  for (const row of questionRows) {
    const no = integerIn(cell(row, 0), 1, 99);
    if (no === null || no > groupRows.length) {
      push(issues, "Questions", row.row, 0, `group_no phải trùng một nhóm trong sheet Groups (1 đến ${groupRows.length}).`);
      continue;
    }
    byGroup.set(no, [...(byGroup.get(no) ?? []), row]);
  }

  let next = 1;
  groupRows.forEach((groupRow, index) => {
    const def = defs.find(item => item.row === groupRow.row);
    if (!def) return;
    const passage = passages[def.passageNo - 1];
    const rows = byGroup.get(index + 1) ?? [];
    const group = buildGroup(def, passage, rows, next, issues);
    next += cnt(group, passage);
    passage.groups.push(group);
  });

  // Reading cần đủ 40 câu. Listening chỉ chặn quá 40: nhóm Map/Diagram thêm trong editor nên có thể còn thiếu câu.
  const total = next - 1;
  if (isReading ? total !== READING_QUESTION_TOTAL : total > READING_QUESTION_TOTAL) {
    push(issues, "Groups", 2, 0, isReading
      ? `Đề đang có ${total} câu, cần đúng ${READING_QUESTION_TOTAL} câu.`
      : `Đề đang có ${total} câu, tối đa ${READING_QUESTION_TOTAL} câu.`);
  }

  if (issues.length || testNo === null || form === null) return { issues, parsed: null };

  // Lưới an toàn: các lỗi cấu hình mà editor cũng báo (danh sách lựa chọn, trùng đáp án).
  const markers = ["nhiều hơn", "bị dùng hai lần", "chưa có câu hỏi", "trỏ tới"];
  const state: LrEditorState = { title: "", skill: kind, form, passages };
  let gi = 0;
  state.passages.forEach(passage => {
    passage.groups.forEach(group => {
      const def = defs[gi++];
      for (const message of groupIssues(group, passage)) {
        if (markers.some(marker => message.includes(marker))) {
          push(issues, "Groups", def.row, 5, `Nhóm ${gi}: ${message}.`);
        }
      }
    });
  });
  if (issues.length) return { issues, parsed: null };
  return { issues, parsed: { testNo, form, passages } };
}

export function parseReadingSheets(sheets: Sheets): ReadingParseResult {
  const { issues, parsed } = parseCore("READING", sheets);
  return { issues, data: parsed ? { skill: "READING", ...parsed } : null };
}

export function parseListeningSheets(sheets: Sheets): ListeningParseResult {
  const { issues, parsed } = parseCore("LISTENING", sheets);
  return { issues, data: parsed ? { skill: "LISTENING", testNo: parsed.testNo, passages: parsed.passages } : null };
}

type Explain = { para: number | null; keys: string[]; note: string };

function readExplain(row: DataRow, paraCount: number, issues: WsIssue[]): Explain {
  const paraText = cell(row, 6);
  let para: number | null = null;
  if (paraText && activeKind === "LISTENING") {
    // Listening trỏ tới số dòng transcript (1, 2, 3...) của chính section đó.
    const line = integerIn(paraText, 1, Math.max(paraCount, 1));
    if (line === null || line > paraCount) {
      push(issues, "Questions", row.row, 6, `para phải là số dòng transcript của section này (1 đến ${paraCount}).`);
    } else {
      para = line - 1;
    }
  } else if (paraText) {
    para = letterIndex(paraText, paraCount);
    if (para < 0) {
      push(issues, "Questions", row.row, 6, `para phải là chữ cái đoạn có trong bài (A đến ${LET[Math.max(paraCount - 1, 0)]}).`);
      para = null;
    }
  }
  return { para, keys: splitList(cell(row, 7)), note: cell(row, 8) };
}

function checkNumber(row: DataRow, expected: number, issues: WsIssue[]) {
  const match = /^\s*(\d+)/.exec(cell(row, 1));
  if (!match || Number(match[1]) !== expected) {
    push(issues, "Questions", row.row, 1, `question_no phải là ${expected} (đánh số liên tục theo đề).`);
  }
}

function altList(row: DataRow): string[] {
  return splitList(cell(row, 5));
}

function buildGroup(def: GroupDef, passage: LrPassageState, rows: DataRow[], start: number, issues: WsIssue[]): LrGroupState {
  const type = def.type;
  const np = passage.paras.length;
  const group: LrGroupState = { type, instr: null, title: null, limit: def.limit };
  if (type === "SUMMARY_BOX") group.limit = -1;
  const form = TYPE_MAP[type].form;
  const label = TYPE_MAP[type].label;
  const groupIssue = (col: number, message: string) => push(issues, "Groups", def.row, col, message);
  const li = limOf(group);

  const needRows = () => {
    if (!rows.length) groupIssue(0, `Nhóm ${label} chưa có dòng nào trong sheet Questions.`);
  };

  if (form === "gap" || form === "judge" || form === "mcq1" || (form === "match" && type !== "MATCH_HEADING")) {
    needRows();
    if (type === "MATCH_ENDING" || type === "MATCH_FEATURE") {
      group.opts = def.options;
      if (def.options.length < 2) groupIssue(5, "Cần ít nhất 2 lựa chọn trong cột options (ngăn cách bằng |).");
    }
    const items: LrGroupItem[] = [];
    rows.forEach((row, i) => {
      checkNumber(row, start + i, issues);
      const text = cell(row, 2);
      const answer = cell(row, 4);
      const exp = readExplain(row, np, issues);
      const base = { alt: null as string | null, exp: exp.note, para: exp.para, keys: exp.keys };
      if (!text) push(issues, "Questions", row.row, 2, "Câu hỏi chưa có nội dung.");
      if (!answer) push(issues, "Questions", row.row, 4, "Câu chưa có đáp án.");

      if (form === "gap") {
        const alts = altList(row);
        if (answer && overLimit(answer, li)) push(issues, "Questions", row.row, 4, `Đáp án vượt giới hạn ${LIM[li]}.`);
        if (alts.some(alt => overLimit(alt, li))) push(issues, "Questions", row.row, 5, `Đáp án thay thế vượt giới hạn ${LIM[li]}.`);
        items.push({ text, ans: answer, ...base, alt: alts.length ? alts.join(", ") : null });
      } else if (form === "judge") {
        const value = answer ? judgeValue(type as "TFNG" | "YNNG", answer) : null;
        if (answer && !value) push(issues, "Questions", row.row, 4, type === "TFNG" ? "Đáp án phải là TRUE, FALSE hoặc NOT GIVEN." : "Đáp án phải là YES, NO hoặc NOT GIVEN.");
        items.push({ text, ans: value ?? "", ...base });
      } else if (form === "mcq1") {
        const opts = splitList(cell(row, 3));
        if (opts.length < 2) push(issues, "Questions", row.row, 3, "Cần ít nhất 2 lựa chọn, ngăn cách bằng |.");
        const idx = answer ? letterIndex(answer, opts.length) : -1;
        if (answer && idx < 0) push(issues, "Questions", row.row, 4, `Đáp án phải là chữ cái của một lựa chọn (A đến ${LET[Math.max(opts.length - 1, 0)]}).`);
        items.push({ q: text, opts, ans: idx >= 0 ? idx : null, ...base });
      } else {
        const count = type === "MATCH_INFO" ? np : def.options.length;
        const idx = answer ? letterIndex(answer, count) : -1;
        if (answer && idx < 0) {
          push(issues, "Questions", row.row, 4, type === "MATCH_INFO"
            ? `Đáp án phải là chữ cái đoạn có trong bài (A đến ${LET[Math.max(np - 1, 0)]}).`
            : `Đáp án phải là chữ cái của một lựa chọn (A đến ${LET[Math.max(count - 1, 0)]}).`);
        }
        items.push({ text, ans: idx >= 0 ? idx : null, ...base });
      }
    });
    group.items = items;
  } else if (type === "MATCH_HEADING") {
    group.opts = def.options;
    if (def.options.length < 2) groupIssue(5, "Cần danh sách tiêu đề trong cột options, ngăn cách bằng | (theo thứ tự i, ii, iii...).");
    if (rows.length !== np) groupIssue(0, `Matching Headings cần ${np} dòng Questions (mỗi đoạn một dòng), hiện có ${rows.length}.`);
    group.hans = rows.map((row, i) => {
      checkNumber(row, start + i, issues);
      const answer = cell(row, 4).toLowerCase();
      if (!answer) {
        push(issues, "Questions", row.row, 4, "Đoạn chưa có tiêu đề đúng. Ghi số La Mã (i, ii, iii...).");
        return -1;
      }
      const idx = ROM.indexOf(answer);
      if (idx < 0 || idx >= def.options.length) {
        push(issues, "Questions", row.row, 4, `Đáp án phải là số La Mã của một tiêu đề (i đến ${ROM[Math.max(def.options.length - 1, 0)]}).`);
        return -1;
      }
      return idx;
    });
  } else if (form === "text" || form === "bank" || form === "table") {
    let count = 0;
    if (!def.content) {
      groupIssue(6, "Chưa có nội dung nhóm trong cột content (đánh dấu chỗ trống bằng ___).");
    } else if (form === "table") {
      const lines = def.content.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
      const table = lines.map(line => line.split("|").map(part => part.trim()));
      if (table.some(r => r.length !== table[0].length)) groupIssue(6, "Mọi hàng của bảng phải có cùng số cột (ô ngăn cách bằng |).");
      group.rows = table;
      count = cnt(group, passage);
    } else {
      group.body = def.content;
      count = blanks(def.content);
    }
    if (def.content && count === 0) groupIssue(6, "Nội dung chưa có chỗ trống nào. Đánh dấu chỗ trống bằng ___.");
    if (rows.length !== count) groupIssue(0, `Nhóm có ${count} chỗ trống nhưng sheet Questions có ${rows.length} dòng. Mỗi chỗ trống một dòng, theo thứ tự từ trên xuống.`);

    if (form === "bank") {
      group.opts = def.options;
      if (def.options.length <= count) groupIssue(5, "Khung từ (cột options) phải nhiều hơn số chỗ trống.");
    }
    const ans: Array<string | number> = [];
    const alt: Array<string | null> = [];
    const exp: LrGroupExplanation[] = [];
    rows.forEach((row, i) => {
      checkNumber(row, start + i, issues);
      const answer = cell(row, 4);
      const alts = altList(row);
      if (!answer) {
        push(issues, "Questions", row.row, 4, "Chỗ trống chưa có đáp án.");
        ans.push(form === "bank" ? -1 : "");
      } else if (form === "bank") {
        const idx = letterIndex(answer, def.options.length);
        if (idx < 0) push(issues, "Questions", row.row, 4, `Đáp án phải là chữ cái của một từ trong khung (A đến ${LET[Math.max(def.options.length - 1, 0)]}).`);
        ans.push(idx);
      } else {
        if (overLimit(answer, li)) push(issues, "Questions", row.row, 4, `Đáp án vượt giới hạn ${LIM[li]}.`);
        if (alts.some(a => overLimit(a, li))) push(issues, "Questions", row.row, 5, `Đáp án thay thế vượt giới hạn ${LIM[li]}.`);
        ans.push(answer);
      }
      alt.push(alts.length ? alts.join(", ") : null);
      const e = readExplain(row, np, issues);
      exp.push({ text: e.note, para: e.para, keys: e.keys });
    });
    group.ans = ans;
    group.alt = alt;
    group.exp = exp;
    if (form === "bank") group.sel = [];
  } else {
    // mcqN: một dòng, nhiều đáp án
    if (rows.length !== 1) groupIssue(0, `${label} chỉ dùng đúng 1 dòng trong sheet Questions, hiện có ${rows.length}.`);
    const row = rows[0];
    const opts = row ? splitList(cell(row, 3)) : [];
    const picks = row ? splitList(cell(row, 4)).map(value => letterIndex(value, opts.length)) : [];
    if (row) {
      checkNumber(row, start, issues);
      if (!cell(row, 2)) push(issues, "Questions", row.row, 2, "Câu hỏi chưa có nội dung.");
      if (opts.length < 3) push(issues, "Questions", row.row, 3, "Cần ít nhất 3 lựa chọn, ngăn cách bằng |.");
      if (picks.length < 2) push(issues, "Questions", row.row, 4, "Cần ít nhất 2 đáp án đúng, ví dụ B|D.");
      else if (picks.some(p => p < 0)) push(issues, "Questions", row.row, 4, "Đáp án phải là các chữ cái của lựa chọn, ngăn cách bằng |.");
      else if (new Set(picks).size !== picks.length) push(issues, "Questions", row.row, 4, "Đáp án bị lặp.");
    }
    group.q = row ? cell(row, 2) : "";
    group.opts = opts;
    group.ans = picks.filter(p => p >= 0);
    group.pick = Math.max(picks.length, 2);
  }

  group.instr = def.instruction || autoInstr(group, passage, def.passageNo - 1);
  return group;
}

/**
 * Nội dung lưu của bản nháp, dựng từ state. Bài đọc và câu hỏi được thay toàn bộ nên ảnh cũ của bản nháp
 * (thuộc bài đọc cũ, hoặc chép từ bản đã đăng) cũng bị bỏ; người nhập tải ảnh mới trong editor.
 */
export function toReadingContent(data: ReadingImport): LrContent {
  const state: LrEditorState = { title: "", skill: "READING", form: data.form, passages: data.passages };
  return fromLrState(state, "READING");
}

/**
 * Nội dung lưu của Listening. Ghi âm đã tải lên của bản nháp được giữ lại (người nhập tải riêng, không nằm trong xlsx);
 * ảnh bản đồ/sơ đồ cũ thuộc nhóm cũ nên bị bỏ như Reading.
 */
export function toListeningContent(data: ListeningImport, existing: LrContent | null): LrContent {
  const state: LrEditorState = {
    title: "", skill: "LISTENING", form: null,
    passages: data.passages.map(passage => ({
      ...passage,
      audio: existing?.sections.find(section => section.orderNo === passage.orderNo)?.audio ?? null,
    })),
  };
  return fromLrState(state, "LISTENING");
}

/** Bản vá lưu nội dung nhập: thay các nhóm hiện có (xóa nhóm cũ, thêm nhóm mới). */
export function toReadingPatch(existing: LrContent | null, content: LrContent): LrPatch {
  return diffLrContent(existing ?? { sections: [] }, content);
}

/** Bản vá khôi phục nội dung cũ sau khi đã lưu: nhóm cũ được tạo lại (không giữ id đã bị xóa). */
export function toRestorePatch(saved: LrContent, previous: LrContent): LrPatch {
  const restored: LrContent = {
    sections: previous.sections.map(section => ({
      ...section,
      groups: section.groups.map(group => ({ ...group, id: null })),
    })),
  };
  return diffLrContent(saved, restored);
}

export function listeningSlotKey(): "LISTENING" {
  return "LISTENING";
}

export function readingSlotKey(data: ReadingImport): "READING_ACADEMIC" | "READING_GENERAL" {
  return data.form === "ACADEMIC" ? "READING_ACADEMIC" : "READING_GENERAL";
}
