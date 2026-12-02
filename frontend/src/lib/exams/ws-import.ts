import type { SpeakingContent, WritingContent } from "./exam-editor";
import { essayTypeOptions, TOPIC_MAX_LENGTH } from "./exam-labels.ts";

// Nhập đề Writing/Speaking từ Excel: đọc bảng chuỗi, kiểm tra, đổi sang nội dung editor.
// Hàm thuần, không phụ thuộc trình duyệt, để chạy được bằng node:test.

export type WsSkill = "WRITING" | "SPEAKING";

export const WS_SHEETS = {
  WRITING: ["De_thi", "Tasks"],
  SPEAKING: ["De_thi", "Part1", "Part2", "Part3"],
} as const;

const HEADERS: Record<string, string[]> = {
  "WRITING:De_thi": ["test_no", "exam_form"],
  "WRITING:Tasks": ["task_no", "prompt", "essay_type", "topic"],
  "SPEAKING:De_thi": ["test_no", "part13_minutes", "part1_topic", "part2_topic", "part3_topic"],
  "SPEAKING:Part1": ["question_no", "question"],
  "SPEAKING:Part2": ["prep_minutes", "speak_minutes", "cue_card"],
  "SPEAKING:Part3": ["question_no", "question"],
};

export const WRITING_PROMPT_MAX = 5000;
export const SPEAKING_QUESTION_MAX = 300;
export const SPEAKING_QUESTION_COUNT_MAX = 30;
export const SPEAKING_CUE_MAX = 3000;
export const MINUTES_MAX = 120;
export const PART1_INSTRUCTION = "Two or three complex sentences for each answer.";
export const PART3_INSTRUCTION = "Four or five complex sentences for each answer.";

export type WsIssue = { sheet: string; row: number; column: string; field: string; message: string };

export type WritingImport = {
  skill: "WRITING";
  testNo: number;
  form: "ACADEMIC" | "GENERAL";
  prompts: [string, string];
  /** Mã dạng đề bài của từng Task; null nếu để trống. */
  essayTypes: [string | null, string | null];
  topics: [string | null, string | null];
};

export type SpeakingImport = {
  skill: "SPEAKING";
  testNo: number;
  p13Minutes: number;
  part1: string[];
  prepMinutes: number;
  speakMinutes: number;
  cueCard: string;
  part3: string[];
  /** Chủ đề của Part 1, 2, 3; null nếu để trống. */
  topics: [string | null, string | null, string | null];
};

export type WsParsed = WritingImport | SpeakingImport;
export type WsParseResult = { issues: WsIssue[]; data: WsParsed | null };

type DataRow = { row: number; cells: string[] };

function columnLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

function isBlank(cells: string[]): boolean {
  return cells.every(cell => cell.trim() === "");
}

/** Kiểm tra dòng tiêu đề, trả về các dòng dữ liệu (bỏ dòng trống) kèm số dòng trong Excel. */
function readRows(skill: WsSkill, sheet: string, rows: string[][] | undefined, issues: WsIssue[]): DataRow[] | null {
  const expected = HEADERS[`${skill}:${sheet}`];
  const header = rows?.[0] ?? [];
  const wrong = expected.findIndex((name, index) => (header[index] ?? "").trim().toLowerCase() !== name);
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

function cell(row: DataRow, index: number): string {
  return (row.cells[index] ?? "").trim();
}

function integerIn(value: string, min: number, max: number): number | null {
  if (!/^\d{1,6}$/.test(value)) return null;
  const n = Number(value);
  return n >= min && n <= max ? n : null;
}

function oneRow(rows: DataRow[], sheet: string, issues: WsIssue[]): DataRow | null {
  if (!rows.length) {
    issues.push({ sheet, row: 2, column: "", field: "", message: "Thiếu dòng dữ liệu. Sheet này cần đúng 1 dòng." });
    return null;
  }
  if (rows.length > 1) {
    issues.push({ sheet, row: rows[1].row, column: "", field: "", message: "Sheet này chỉ nhận 1 dòng dữ liệu. Xóa các dòng thừa." });
  }
  return rows[0];
}

function readTestNo(row: DataRow, sheet: string, issues: WsIssue[]): number | null {
  const n = integerIn(cell(row, 0), 1, 99);
  if (n === null) {
    issues.push({ sheet, row: row.row, column: "A", field: "test_no", message: "Số Test phải là số nguyên từ 1 đến 99 (Test 1, 2, 3...)." });
  }
  return n;
}

function readQuestions(skill: WsSkill, sheet: string, rows: string[][] | undefined, issues: WsIssue[]): string[] | null {
  const data = readRows(skill, sheet, rows, issues);
  if (!data) return null;
  const questions: string[] = [];
  let ok = true;
  for (const row of data) {
    const text = cell(row, 1);
    if (!text) {
      issues.push({ sheet, row: row.row, column: "B", field: "question", message: "Câu hỏi đang trống. Nhập nội dung hoặc xóa dòng." });
      ok = false;
    } else if (text.length > SPEAKING_QUESTION_MAX) {
      issues.push({ sheet, row: row.row, column: "B", field: "question", message: `Mỗi câu hỏi tối đa ${SPEAKING_QUESTION_MAX} ký tự.` });
      ok = false;
    } else {
      questions.push(text);
    }
  }
  if (!data.length) {
    issues.push({ sheet, row: 2, column: "B", field: "question", message: `${sheet} cần ít nhất 1 câu hỏi.` });
    ok = false;
  } else if (data.length > SPEAKING_QUESTION_COUNT_MAX) {
    issues.push({ sheet, row: data[SPEAKING_QUESTION_COUNT_MAX].row, column: "B", field: "question", message: `${sheet} tối đa ${SPEAKING_QUESTION_COUNT_MAX} câu hỏi.` });
    ok = false;
  }
  return ok ? questions : null;
}

function parseWriting(sheets: Record<string, string[][] | undefined>): WsParseResult {
  const issues: WsIssue[] = [];
  const info = readRows("WRITING", "De_thi", sheets.De_thi, issues);
  const tasks = readRows("WRITING", "Tasks", sheets.Tasks, issues);

  let testNo: number | null = null;
  let form: "ACADEMIC" | "GENERAL" | null = null;
  if (info) {
    const row = oneRow(info, "De_thi", issues);
    if (row) {
      testNo = readTestNo(row, "De_thi", issues);
      const value = cell(row, 1).toLowerCase();
      if (value === "academic") form = "ACADEMIC";
      else if (value === "general training") form = "GENERAL";
      else {
        issues.push({
          sheet: "De_thi", row: row.row, column: "B", field: "exam_form",
          message: `"${cell(row, 1)}" không hợp lệ. Dùng Academic hoặc General Training.`,
        });
      }
    }
  }

  const prompts: Array<string | null> = [null, null];
  const essayTypes: Array<string | null> = [null, null];
  const topics: Array<string | null> = [null, null];
  if (tasks) {
    const seen = new Set<number>();
    for (const row of tasks) {
      const no = integerIn(cell(row, 0), 1, 2);
      if (no === null) {
        issues.push({ sheet: "Tasks", row: row.row, column: "A", field: "task_no", message: "Số Task chỉ nhận 1 hoặc 2." });
        continue;
      }
      if (seen.has(no)) {
        issues.push({ sheet: "Tasks", row: row.row, column: "A", field: "task_no", message: `Task ${no} bị trùng. Mỗi Task chỉ một dòng.` });
        continue;
      }
      seen.add(no);
      const prompt = cell(row, 1);
      if (!prompt) {
        issues.push({ sheet: "Tasks", row: row.row, column: "B", field: "prompt", message: `Task ${no} chưa có đề bài. Nhập nội dung cột prompt.` });
      } else if (prompt.length > WRITING_PROMPT_MAX) {
        issues.push({ sheet: "Tasks", row: row.row, column: "B", field: "prompt", message: `Đề bài Task ${no} tối đa ${WRITING_PROMPT_MAX} ký tự.` });
      } else {
        prompts[no - 1] = prompt;
      }
      const essay = cell(row, 2);
      if (essay) {
        const options = essayTypeOptions(no === 1 ? 1 : 2, form === "GENERAL");
        const wanted = essay.toLowerCase();
        const found = options.find(option => option.code.toLowerCase() === wanted || option.name.toLowerCase() === wanted);
        if (found) essayTypes[no - 1] = found.code;
        else if (form) {
          issues.push({
            sheet: "Tasks", row: row.row, column: "C", field: "essay_type",
            message: `"${essay}" không phải dạng đề bài của Task ${no}. Dùng: ${options.map(option => option.name).join(", ")}. Hoặc để trống.`,
          });
        }
      }
      const topic = cell(row, 3);
      if (topic.length > TOPIC_MAX_LENGTH) {
        issues.push({ sheet: "Tasks", row: row.row, column: "D", field: "topic", message: `Chủ đề tối đa ${TOPIC_MAX_LENGTH} ký tự.` });
      } else if (topic) {
        topics[no - 1] = topic;
      }
    }
    for (const no of [1, 2]) {
      if (!seen.has(no)) {
        issues.push({ sheet: "Tasks", row: 2, column: "A", field: "task_no", message: `Thiếu Task ${no}. Cần đủ hai dòng Task 1 và Task 2.` });
      }
    }
  }

  if (issues.length || testNo === null || form === null || prompts[0] === null || prompts[1] === null) {
    return { issues, data: null };
  }
  return { issues, data: { skill: "WRITING", testNo, form, prompts: [prompts[0], prompts[1]], essayTypes: [essayTypes[0], essayTypes[1]], topics: [topics[0], topics[1]] } };
}

function parseSpeaking(sheets: Record<string, string[][] | undefined>): WsParseResult {
  const issues: WsIssue[] = [];
  const info = readRows("SPEAKING", "De_thi", sheets.De_thi, issues);
  const part2 = readRows("SPEAKING", "Part2", sheets.Part2, issues);
  const part1 = readQuestions("SPEAKING", "Part1", sheets.Part1, issues);
  const part3 = readQuestions("SPEAKING", "Part3", sheets.Part3, issues);

  let testNo: number | null = null;
  let p13: number | null = null;
  const topics: Array<string | null> = [null, null, null];
  if (info) {
    const row = oneRow(info, "De_thi", issues);
    if (row) {
      testNo = readTestNo(row, "De_thi", issues);
      p13 = integerIn(cell(row, 1), 1, MINUTES_MAX);
      if (p13 === null) {
        issues.push({ sheet: "De_thi", row: row.row, column: "B", field: "part13_minutes", message: `Thời gian Part 1 và 3 phải là số nguyên từ 1 đến ${MINUTES_MAX} phút.` });
      }
      (["part1_topic", "part2_topic", "part3_topic"] as const).forEach((field, index) => {
        const topic = cell(row, 2 + index);
        if (topic.length > TOPIC_MAX_LENGTH) {
          issues.push({ sheet: "De_thi", row: row.row, column: columnLetter(2 + index), field, message: `Chủ đề tối đa ${TOPIC_MAX_LENGTH} ký tự.` });
        } else if (topic) {
          topics[index] = topic;
        }
      });
    }
  }

  let prep: number | null = null;
  let speak: number | null = null;
  let cue = "";
  if (part2) {
    const row = oneRow(part2, "Part2", issues);
    if (row) {
      prep = integerIn(cell(row, 0), 1, MINUTES_MAX);
      speak = integerIn(cell(row, 1), 1, MINUTES_MAX);
      cue = cell(row, 2);
      if (prep === null) issues.push({ sheet: "Part2", row: row.row, column: "A", field: "prep_minutes", message: `Thời gian chuẩn bị phải là số nguyên từ 1 đến ${MINUTES_MAX} phút.` });
      if (speak === null) issues.push({ sheet: "Part2", row: row.row, column: "B", field: "speak_minutes", message: `Thời gian nói phải là số nguyên từ 1 đến ${MINUTES_MAX} phút.` });
      if (!cue) issues.push({ sheet: "Part2", row: row.row, column: "C", field: "cue_card", message: "Cue card đang trống. Nhập nội dung thẻ đề Part 2." });
      else if (cue.length > SPEAKING_CUE_MAX) issues.push({ sheet: "Part2", row: row.row, column: "C", field: "cue_card", message: `Cue card tối đa ${SPEAKING_CUE_MAX} ký tự.` });
    }
  }

  if (issues.length || testNo === null || p13 === null || prep === null || speak === null || !part1 || !part3) {
    return { issues, data: null };
  }
  return {
    issues,
    data: { skill: "SPEAKING", testNo, p13Minutes: p13, part1, prepMinutes: prep, speakMinutes: speak, cueCard: cue, part3, topics: [topics[0], topics[1], topics[2]] },
  };
}

/** Kiểm tra các sheet đã đọc từ tệp. Còn lỗi thì `data` là null và không được áp vào đề. */
export function parseWsSheets(skill: WsSkill, sheets: Record<string, string[][] | undefined>): WsParseResult {
  return skill === "WRITING" ? parseWriting(sheets) : parseSpeaking(sheets);
}

/** Test đích phải đã có, hoặc là Test kế tiếp (sẽ được tạo mới). Trả về thông báo lỗi hoặc null. */
export function testTargetIssue(testNo: number, testCount: number): string | null {
  if (testNo <= testCount + 1) return null;
  return `Bộ đề hiện có ${testCount} Test, nên chỉ nhập được vào Test 1 đến ${testCount + 1}. Test ${testNo} chưa thể tạo vì còn thiếu Test ${testCount + 1}.`;
}

/** Nội dung Writing: giữ ảnh Task 1, dạng bài và chủ đề đã có nếu đang ghi đè một bản nháp. */
export function toWritingContent(data: WritingImport, existing: WritingContent | null): WritingContent {
  const previous = existing?.tasks ?? [];
  return {
    tasks: data.prompts.map((prompt, index) => ({
      prompt,
      imagePath: index === 0 ? previous[0]?.imagePath ?? null : null,
      imageUrl: index === 0 ? previous[0]?.imageUrl ?? null : null,
      essayType: data.essayTypes[index] ?? previous[index]?.essayType ?? null,
      topic: data.topics[index] ?? previous[index]?.topic ?? null,
    })),
  };
}

export function toSpeakingContent(data: SpeakingImport, existing: SpeakingContent | null): SpeakingContent {
  return {
    p13Minutes: data.p13Minutes,
    part1: {
      instruction: existing?.part1.instruction || PART1_INSTRUCTION,
      questions: [...data.part1],
      topic: data.topics[0] ?? existing?.part1.topic ?? null,
    },
    part2: {
      prepMinutes: data.prepMinutes,
      speakMinutes: data.speakMinutes,
      cueCard: data.cueCard,
      topic: data.topics[1] ?? existing?.part2.topic ?? null,
    },
    part3: {
      instruction: existing?.part3.instruction || PART3_INSTRUCTION,
      questions: [...data.part3],
      topic: data.topics[2] ?? existing?.part3.topic ?? null,
    },
  };
}

/** Khóa ô kỹ năng trong bảng Test (`slots`) mà tệp nhập vào. */
export function slotKeyOf(data: WsParsed): "WRITING_ACADEMIC" | "WRITING_GENERAL" | "SPEAKING" {
  if (data.skill === "SPEAKING") return "SPEAKING";
  return data.form === "ACADEMIC" ? "WRITING_ACADEMIC" : "WRITING_GENERAL";
}
