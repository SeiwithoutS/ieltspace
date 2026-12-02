import test from "node:test";
import assert from "node:assert/strict";
import {
  parseWsSheets,
  slotKeyOf,
  testTargetIssue,
  toSpeakingContent,
  toWritingContent,
} from "../src/lib/exams/ws-import.ts";

const writingSheets = () => ({
  De_thi: [["test_no", "exam_form"], ["2", "Academic"]],
  Tasks: [["task_no", "prompt", "essay_type", "topic"], ["1", "Describe the chart.", "Bar chart", "Media"], ["2", "Discuss both views.", "DISCUSS_BOTH_VIEWS", ""]],
});

const speakingSheets = () => ({
  De_thi: [["test_no", "part13_minutes", "part1_topic", "part2_topic", "part3_topic"], ["1", "12", "Travel", "", "Health"]],
  Part1: [["question_no", "question"], ["1", "Do you like to travel?"], ["2", "Where do you live?"]],
  Part2: [["prep_minutes", "speak_minutes", "cue_card"], ["1", "2", "## Describe a trip."]],
  Part3: [["question_no", "question"], ["1", "Why do people travel?"]],
});

test("Writing hợp lệ", () => {
  const { issues, data } = parseWsSheets("WRITING", writingSheets());
  assert.deepEqual(issues, []);
  assert.equal(data.testNo, 2);
  assert.equal(data.form, "ACADEMIC");
  assert.deepEqual(data.prompts, ["Describe the chart.", "Discuss both views."]);
  assert.deepEqual(data.essayTypes, ["BAR_CHART", "DISCUSS_BOTH_VIEWS"]);
  assert.deepEqual(data.topics, ["Media", null]);
  assert.equal(slotKeyOf(data), "WRITING_ACADEMIC");
});

test("Writing: hình thức General Training, bỏ qua chữ hoa và dòng trống", () => {
  const sheets = writingSheets();
  sheets.De_thi[1][1] = " general TRAINING ";
  sheets.Tasks[1][2] = "";
  sheets.Tasks.push(["", ""]);
  const { issues, data } = parseWsSheets("WRITING", sheets);
  assert.deepEqual(issues, []);
  assert.equal(slotKeyOf(data), "WRITING_GENERAL");
});

test("Writing: báo lỗi đúng sheet, dòng, cột", () => {
  const sheets = writingSheets();
  sheets.De_thi[1] = ["x", "Academic Training"];
  sheets.Tasks[2] = ["2", ""];
  const { issues, data } = parseWsSheets("WRITING", sheets);
  assert.equal(data, null);
  const at = (sheet, row, column) => issues.find(i => i.sheet === sheet && i.row === row && i.column === column);
  assert.ok(at("De_thi", 2, "A"));
  assert.match(at("De_thi", 2, "B").message, /Academic hoặc General Training/);
  assert.match(at("Tasks", 3, "B").message, /Task 2 chưa có đề bài/);
});

test("Writing: thiếu Task, Task trùng, sai tiêu đề", () => {
  let sheets = writingSheets();
  sheets.Tasks = [["task_no", "prompt", "essay_type", "topic"], ["1", "A", "", ""], ["1", "B", "", ""]];
  let result = parseWsSheets("WRITING", sheets);
  assert.equal(result.data, null);
  assert.ok(result.issues.some(i => /Task 1 bị trùng/.test(i.message)));
  assert.ok(result.issues.some(i => /Thiếu Task 2/.test(i.message)));

  sheets = writingSheets();
  sheets.Tasks[0] = ["task", "prompt", "essay_type", "topic"];
  result = parseWsSheets("WRITING", sheets);
  assert.equal(result.data, null);
  assert.equal(result.issues[0].row, 1);
  assert.equal(result.issues[0].column, "A");

  result = parseWsSheets("WRITING", { De_thi: writingSheets().De_thi });
  assert.equal(result.data, null);
});

test("Writing: nhiều hơn 1 dòng De_thi và đề bài quá dài", () => {
  const sheets = writingSheets();
  sheets.De_thi.push(["3", "Academic"]);
  sheets.Tasks[1][1] = "x".repeat(5001);
  const { issues, data } = parseWsSheets("WRITING", sheets);
  assert.equal(data, null);
  assert.ok(issues.some(i => i.sheet === "De_thi" && i.row === 3));
  assert.ok(issues.some(i => i.sheet === "Tasks" && i.row === 2 && /5000/.test(i.message)));
});

test("Speaking hợp lệ", () => {
  const { issues, data } = parseWsSheets("SPEAKING", speakingSheets());
  assert.deepEqual(issues, []);
  assert.equal(data.testNo, 1);
  assert.equal(data.p13Minutes, 12);
  assert.equal(data.part1.length, 2);
  assert.equal(data.prepMinutes, 1);
  assert.deepEqual(data.topics, ["Travel", null, "Health"]);
  assert.equal(data.speakMinutes, 2);
  assert.equal(slotKeyOf(data), "SPEAKING");
});

test("Speaking: lỗi số phút, câu hỏi trống, cue card trống", () => {
  const sheets = speakingSheets();
  sheets.De_thi[1][1] = "0";
  sheets.Part1.push(["3", ""]);
  sheets.Part2[1] = ["1.5", "2", ""];
  sheets.Part3 = [["question_no", "question"]];
  const { issues, data } = parseWsSheets("SPEAKING", sheets);
  assert.equal(data, null);
  const find = (sheet, field) => issues.find(i => i.sheet === sheet && i.field === field);
  assert.equal(find("De_thi", "part13_minutes").row, 2);
  assert.equal(find("Part1", "question").row, 4);
  assert.equal(find("Part2", "prep_minutes").column, "A");
  assert.equal(find("Part2", "cue_card").column, "C");
  assert.match(find("Part3", "question").message, /ít nhất 1 câu/);
});

test("Speaking: quá 30 câu hoặc câu quá dài", () => {
  const sheets = speakingSheets();
  sheets.Part1 = [["question_no", "question"], ...Array.from({ length: 31 }, (_, i) => [String(i + 1), "Q" + i])];
  sheets.Part3[1][1] = "y".repeat(301);
  const { issues } = parseWsSheets("SPEAKING", sheets);
  assert.ok(issues.some(i => i.sheet === "Part1" && /tối đa 30/.test(i.message)));
  assert.ok(issues.some(i => i.sheet === "Part3" && /300 ký tự/.test(i.message)));
});

test("testTargetIssue: Test có sẵn hoặc Test kế tiếp thì hợp lệ", () => {
  assert.equal(testTargetIssue(1, 3), null);
  assert.equal(testTargetIssue(3, 3), null);
  assert.equal(testTargetIssue(4, 3), null);
  assert.match(testTargetIssue(5, 3), /thiếu Test 4/);
  assert.equal(testTargetIssue(1, 0), null);
});

test("toWritingContent giữ ảnh Task 1, dạng bài và chủ đề của bản nháp cũ", () => {
  const blank = writingSheets();
  blank.Tasks[1][2] = "";
  blank.Tasks[1][3] = "";
  const { data } = parseWsSheets("WRITING", blank);
  const existing = {
    tasks: [
      { prompt: "old", imagePath: "p/a.png", imageUrl: "u", essayType: "BAR", topic: "Env" },
      { prompt: "old2", imagePath: "bad", imageUrl: "bad", essayType: null, topic: null },
    ],
  };
  const content = toWritingContent(data, existing);
  assert.equal(content.tasks[0].prompt, "Describe the chart.");
  assert.equal(content.tasks[0].imagePath, "p/a.png");
  assert.equal(content.tasks[0].essayType, "BAR");
  assert.equal(content.tasks[1].imagePath, null);
  assert.equal(toWritingContent(data, null).tasks[0].imagePath, null);
});

test("toSpeakingContent dùng hướng dẫn mặc định và giữ chủ đề cũ", () => {
  const { data } = parseWsSheets("SPEAKING", speakingSheets());
  const fresh = toSpeakingContent(data, null);
  assert.match(fresh.part1.instruction, /Two or three/);
  assert.match(fresh.part3.instruction, /Four or five/);
  assert.equal(fresh.part2.cueCard, "## Describe a trip.");
  const kept = toSpeakingContent(data, {
    p13Minutes: 5,
    part1: { instruction: "Custom", questions: [], topic: "Travel" },
    part2: { prepMinutes: 1, speakMinutes: 2, cueCard: "", topic: null },
    part3: { instruction: "", questions: [], topic: null },
  });
  assert.equal(kept.part1.instruction, "Custom");
  assert.equal(kept.part1.topic, "Travel");
  assert.match(kept.part3.instruction, /Four or five/);
  assert.equal(kept.p13Minutes, 12);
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
  general.De_thi[1][1] = "General Training";
  general.Tasks[1][2] = "thư cảm ơn";
  const ok = parseWsSheets("WRITING", general);
  assert.deepEqual(ok.issues, []);
  assert.equal(ok.data.essayTypes[0], "LETTER_THANKS");
});

test("Dạng đề bài và chủ đề để trống thì giữ giá trị của bản nháp cũ", () => {
  const sheets = writingSheets();
  sheets.Tasks[2][2] = "";
  const { data } = parseWsSheets("WRITING", sheets);
  const content = toWritingContent(data, { tasks: [
    { prompt: "", imagePath: null, imageUrl: null, essayType: "TABLE", topic: "Old" },
    { prompt: "", imagePath: null, imageUrl: null, essayType: "TWO_PART", topic: "Old2" },
  ] });
  assert.equal(content.tasks[0].essayType, "BAR_CHART");
  assert.equal(content.tasks[0].topic, "Media");
  assert.equal(content.tasks[1].essayType, "TWO_PART");
  assert.equal(content.tasks[1].topic, "Old2");
});
