import test from "node:test";
import assert from "node:assert/strict";
import {
  parseWsSheets,
  slotKeyOf,
  testTargetIssue,
  toSpeakingContent,
  toWritingContent,
} from "../src/lib/exams/ws-import.ts";

const TASK_HEAD = ["task_no", "prompt", "essay_type", "topic"];

const writingSheets = () => ({
  Huong_dan: [["test_no", "2"], ["exam_form", "Academic"], ["", ""], ["MẪU NHẬP"]],
  Tasks: [
    TASK_HEAD,
    ["1", "Describe the chart.", "Bar chart", "Media"],
    ["2", "Discuss both views.", "DISCUSS_BOTH_VIEWS", ""],
  ],
});

const speakingSheets = () => ({
  Huong_dan: [["test_no", "1"], ["", ""], ["MẪU NHẬP"]],
  Part1: [["question_no", "question", "topic"], ["1", "Do you like to travel?", "Travel"], ["2", "Where do you live?", ""]],
  Part2: [["cue_card", "topic"], ["## Describe a trip.", ""]],
  Part3: [["question_no", "question", "topic"], ["1", "Why do people travel?", "Health"]],
});

test("Writing hợp lệ: test_no và exam_form ở đầu sheet Huong_dan", () => {
  const { issues, data } = parseWsSheets("WRITING", writingSheets());
  assert.deepEqual(issues, []);
  assert.equal(data.testNo, 2);
  assert.equal(data.form, "ACADEMIC");
  assert.deepEqual(data.prompts, ["Describe the chart.", "Discuss both views."]);
  assert.deepEqual(data.essayTypes, ["BAR_CHART", "DISCUSS_BOTH_VIEWS"]);
  assert.deepEqual(data.topics, ["Media", null]);
  assert.equal(slotKeyOf(data), "WRITING_ACADEMIC");
});

test("Writing: General Training, bỏ qua chữ hoa và khoảng trắng", () => {
  const sheets = writingSheets();
  sheets.Huong_dan[0][1] = " 3 ";
  sheets.Huong_dan[1][1] = " general TRAINING ";
  sheets.Tasks[1][2] = "";
  const result = parseWsSheets("WRITING", sheets);
  assert.deepEqual(result.issues, []);
  assert.equal(result.data.testNo, 3);
  assert.equal(slotKeyOf(result.data), "WRITING_GENERAL");
});

test("Writing: test_no hoặc exam_form sai, trống, hoặc sheet Huong_dan bị đổi bố cục", () => {
  const sheets = writingSheets();
  sheets.Huong_dan[0][1] = "";
  sheets.Huong_dan[1][1] = "Academic Training";
  let result = parseWsSheets("WRITING", sheets);
  assert.equal(result.data, null);
  const test = result.issues.find(i => i.field === "test_no");
  assert.deepEqual([test.sheet, test.row, test.column], ["Huong_dan", 1, "B"]);
  assert.match(result.issues.find(i => i.field === "exam_form").message, /Academic hoặc General Training/);

  const moved = writingSheets();
  moved.Huong_dan = [["MẪU NHẬP"], ["test_no", "2"]];
  result = parseWsSheets("WRITING", moved);
  assert.equal(result.data, null);
  assert.equal(result.issues[0].column, "A");
  assert.equal(result.issues[0].row, 1);
});

test("Writing: báo lỗi đúng sheet, dòng, cột", () => {
  const sheets = writingSheets();
  sheets.Tasks[1][0] = "x";
  sheets.Tasks[2][1] = "";
  const { issues, data } = parseWsSheets("WRITING", sheets);
  assert.equal(data, null);
  const at = (row, column) => issues.find(i => i.sheet === "Tasks" && i.row === row && i.column === column);
  assert.match(at(2, "A").message, /1 hoặc 2/);
  assert.match(at(3, "B").message, /Task 2 chưa có đề bài/);
});

test("Writing: thiếu Task, Task trùng, sai tiêu đề, thiếu sheet", () => {
  let sheets = writingSheets();
  sheets.Tasks = [TASK_HEAD, ["1", "A", "", ""], ["1", "B", "", ""]];
  let result = parseWsSheets("WRITING", sheets);
  assert.equal(result.data, null);
  assert.ok(result.issues.some(i => /Task 1 bị trùng/.test(i.message)));
  assert.ok(result.issues.some(i => /Thiếu Task 2/.test(i.message)));

  sheets = writingSheets();
  sheets.Tasks[0] = ["task", ...TASK_HEAD.slice(1)];
  result = parseWsSheets("WRITING", sheets);
  assert.equal(result.data, null);
  assert.equal(result.issues[0].row, 1);
  assert.equal(result.issues[0].column, "A");

  result = parseWsSheets("WRITING", {});
  assert.equal(result.data, null);
});

test("Writing: đề bài quá dài", () => {
  const sheets = writingSheets();
  sheets.Tasks[1][1] = "x".repeat(5001);
  const { issues, data } = parseWsSheets("WRITING", sheets);
  assert.equal(data, null);
  assert.ok(issues.some(i => i.sheet === "Tasks" && i.row === 2 && /5000/.test(i.message)));
});

test("Writing: dạng đề bài phải hợp với Task và hình thức, chủ đề tối đa 60 ký tự", () => {
  const sheets = writingSheets();
  sheets.Tasks[1][2] = "Thư xin việc";
  sheets.Tasks[2][2] = "Bar chart";
  sheets.Tasks[2][3] = "z".repeat(61);
  const { issues, data } = parseWsSheets("WRITING", sheets);
  assert.equal(data, null);
  assert.match(issues.find(i => i.field === "essay_type" && i.row === 2).message, /Line graph/);
  assert.ok(issues.some(i => i.field === "essay_type" && i.row === 3));
  assert.ok(issues.some(i => i.field === "topic" && i.row === 3));

  const general = writingSheets();
  general.Huong_dan[1][1] = "General Training";
  general.Tasks[1][2] = "thư cảm ơn";
  const ok = parseWsSheets("WRITING", general);
  assert.deepEqual(ok.issues, []);
  assert.equal(ok.data.essayTypes[0], "LETTER_THANKS");
});

test("Speaking hợp lệ: test_no ở đầu sheet Huong_dan, chủ đề ở từng Part", () => {
  const { issues, data } = parseWsSheets("SPEAKING", speakingSheets());
  assert.deepEqual(issues, []);
  assert.equal(data.testNo, 1);
  assert.equal(data.part1.length, 2);
  assert.equal(data.cueCard, "## Describe a trip.");
  assert.deepEqual(data.topics, ["Travel", null, "Health"]);
  assert.equal(slotKeyOf(data), "SPEAKING");
});

test("Speaking: lỗi test_no, câu hỏi trống, cue card trống, chủ đề khác nhau trong một Part", () => {
  const sheets = speakingSheets();
  sheets.Part1.push(["3", "", ""]);
  sheets.Part1.push(["4", "Another?", "Shopping"]);
  sheets.Huong_dan[0][1] = "abc";
  sheets.Part2[1] = ["", "x".repeat(61)];
  sheets.Part3 = [["question_no", "question", "topic"]];
  const { issues, data } = parseWsSheets("SPEAKING", sheets);
  assert.equal(data, null);
  const find = (sheet, field) => issues.find(i => i.sheet === sheet && i.field === field);
  const p1 = issues.filter(i => i.sheet === "Part1");
  assert.ok(p1.some(i => i.field === "question" && i.row === 4));
  assert.ok(p1.some(i => i.field === "topic" && i.row === 5 && /khác "Travel"/.test(i.message)));
  assert.equal(find("Huong_dan", "test_no").column, "B");
  assert.equal(find("Part2", "cue_card").column, "A");
  assert.equal(find("Part2", "topic").column, "B");
  assert.match(find("Part3", "question").message, /ít nhất 1 câu/);
});

test("Speaking: chủ đề ghi ở dòng nào của Part cũng được; quá 30 câu hoặc câu quá dài", () => {
  let sheets = speakingSheets();
  sheets.Part1 = [["question_no", "question", "topic"], ["1", "A?", ""], ["2", "B?", "Work"]];
  assert.deepEqual(parseWsSheets("SPEAKING", sheets).data.topics[0], "Work");

  sheets = speakingSheets();
  sheets.Part1 = [["question_no", "question", "topic"], ...Array.from({ length: 31 }, (_, i) => [String(i + 1), "Q" + i, ""])];
  sheets.Part3[1][1] = "y".repeat(301);
  const { issues } = parseWsSheets("SPEAKING", sheets);
  assert.ok(issues.some(i => i.sheet === "Part1" && /tối đa 30/.test(i.message)));
  assert.ok(issues.some(i => i.sheet === "Part3" && /300 ký tự/.test(i.message)));
});

test("Speaking: file cũ có cột giờ bị báo sai tiêu đề", () => {
  const sheets = speakingSheets();
  sheets.Part2 = [["prep_minutes", "speak_minutes", "cue_card"], ["1", "2", "x"]];
  const { issues, data } = parseWsSheets("SPEAKING", sheets);
  assert.equal(data, null);
  assert.equal(issues[0].sheet, "Part2");
  assert.equal(issues[0].row, 1);
});

test("testTargetIssue: Test có sẵn hoặc Test kế tiếp thì hợp lệ", () => {
  assert.equal(testTargetIssue(1, 3), null);
  assert.equal(testTargetIssue(3, 3), null);
  assert.equal(testTargetIssue(4, 3), null);
  assert.match(testTargetIssue(5, 3), /thiếu Test 4/);
  assert.equal(testTargetIssue(1, 0), null);
  assert.equal(testTargetIssue(2, [1, 3]), null);
  assert.equal(testTargetIssue(3, [1, 3]), null);
  assert.match(testTargetIssue(4, [1, 3]), /thiếu Test 2/);
});

test("toWritingContent giữ ảnh Task 1; dạng bài, chủ đề để trống thì giữ của bản nháp cũ", () => {
  const sheets = writingSheets();
  sheets.Tasks[1][2] = "";
  sheets.Tasks[1][3] = "";
  sheets.Tasks[2][2] = "";
  const { data } = parseWsSheets("WRITING", sheets);
  const existing = {
    tasks: [
      { prompt: "old", imagePath: "p/a.png", imageUrl: "u", essayType: "TABLE", topic: "Env" },
      { prompt: "old2", imagePath: "bad", imageUrl: "bad", essayType: "TWO_PART", topic: "Old2" },
    ],
  };
  const content = toWritingContent(data, existing);
  assert.equal(content.tasks[0].prompt, "Describe the chart.");
  assert.equal(content.tasks[0].imagePath, "p/a.png");
  assert.equal(content.tasks[0].essayType, "TABLE");
  assert.equal(content.tasks[0].topic, "Env");
  assert.equal(content.tasks[1].imagePath, null);
  assert.equal(content.tasks[1].essayType, "TWO_PART");
  assert.equal(toWritingContent(data, null).tasks[0].imagePath, null);

  const filled = toWritingContent(parseWsSheets("WRITING", writingSheets()).data, existing);
  assert.equal(filled.tasks[0].essayType, "BAR_CHART");
  assert.equal(filled.tasks[0].topic, "Media");
});

test("toSpeakingContent: giờ lấy từ bản nháp (database), chưa có thì dùng mặc định; chủ đề từ tệp", () => {
  const { data } = parseWsSheets("SPEAKING", speakingSheets());
  const fresh = toSpeakingContent(data, null);
  assert.match(fresh.part1.instruction, /Two or three/);
  assert.match(fresh.part3.instruction, /Four or five/);
  assert.equal(fresh.part2.cueCard, "## Describe a trip.");
  assert.equal(fresh.p13Minutes, 12);
  assert.equal(fresh.part2.prepMinutes, 1);
  assert.equal(fresh.part2.speakMinutes, 2);
  assert.equal(fresh.part1.topic, "Travel");
  const kept = toSpeakingContent(data, {
    p13Minutes: 15,
    part1: { instruction: "Custom", questions: [], topic: "Old" },
    part2: { prepMinutes: 2, speakMinutes: 3, cueCard: "", topic: "OldCue" },
    part3: { instruction: "", questions: [], topic: null },
  });
  assert.equal(kept.part1.instruction, "Custom");
  assert.equal(kept.part1.topic, "Travel");
  assert.equal(kept.part2.topic, "OldCue");
  assert.match(kept.part3.instruction, /Four or five/);
  assert.equal(kept.p13Minutes, 15);
  assert.equal(kept.part2.prepMinutes, 2);
  assert.equal(kept.part2.speakMinutes, 3);
});
