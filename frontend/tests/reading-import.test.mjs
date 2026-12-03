import assert from "node:assert/strict";
import test from "node:test";
import {
  parseReadingSheets,
  toReadingContent,
  toReadingPatch,
  toRestorePatch,
  readingSlotKey,
} from "../src/lib/exams/reading-import.ts";

const GROUP_HEAD = ["group_no", "passage_no", "type", "limit", "instruction", "options", "content"];
const Q_HEAD = ["group_no", "question_no", "text", "options", "answer", "alt_answers", "para", "key_phrases", "note"];

function paragraphs(no, labels) {
  return labels.map((label, i) => [String(no), i === 0 ? `Passage ${no} title` : "", label, `Text of paragraph ${label} in passage ${no}.`]);
}

function validSheets() {
  const groups = [
    [1, 1, "MATCH_HEADING", "", "", "Heading one|Heading two|Heading three|Heading four|Heading five|Heading six", ""],
    [2, 1, "TFNG", "", "", "", ""],
    [3, 1, "SENTENCE_COMP", "NO MORE THAN TWO WORDS", "", "", ""],
    [4, 2, "MATCH_INFO", "", "", "", ""],
    [5, 2, "SUMMARY_COMP", "ONE WORD ONLY", "", "", "The ___ is ___ and ___ with ___."],
    [6, 2, "MCQ_SINGLE", "", "", "", ""],
    [7, 3, "TABLE_COMP", "ONE WORD ONLY", "", "", "Name | Value\nSun | ___\nMoon | ___\nStar | ___"],
    [8, 3, "SUMMARY_BOX", "", "", "alpha|beta|gamma|delta|epsilon|zeta", "A ___ B ___ C ___ D ___."],
    [9, 3, "MCQ_MULTI", "", "", "", ""],
    [10, 3, "YNNG", "", "", "", ""],
    [11, 3, "MATCH_ENDING", "", "", "end one|end two|end three|end four|end five|end six", ""],
  ].map(row => row.map(String));
  let n = 0;
  const q = (group, extra) => {
    n += 1;
    return [String(group), String(n), ...extra];
  };
  const rows = [];
  [["i", "ii", "iii", "iv"]].forEach(list => list.forEach(a => rows.push(q(1, ["", "", a, "", "A", "", ""]))));
  ["TRUE", "FALSE", "NOT GIVEN", "T"].forEach((a, i) => rows.push(q(2, [`Statement ${i}`, "", a, "", i === 0 ? "B" : "", "key one|key two", "Because."])));
  for (let i = 0; i < 5; i++) rows.push(q(3, [`Sentence ${i} ___`, "", `word${i}`, i === 0 ? "alt a|alt b" : "", "", "", ""]));
  ["A", "B", "C"].forEach(a => rows.push(q(4, ["Information", "", a, "", "", "", ""])));
  for (let i = 0; i < 4; i++) rows.push(q(5, ["", "", `ans${i}`, "", "", "", ""]));
  ["A", "B", "C"].forEach(a => rows.push(q(6, ["Question?", "one|two|three|four", a, "", "A", "phrase", "Note"])));
  for (let i = 0; i < 3; i++) rows.push(q(7, ["", "", `cell${i}`, "", "", "", ""]));
  ["A", "C", "E", "F"].forEach(a => rows.push(q(8, ["", "", a, "", "", "", ""])));
  n += 1;
  rows.push(["9", "31-32", "Choose two", "one|two|three|four|five", "B|D", "", "", "", ""]);
  n += 1;
  ["YES", "NO", "NOT GIVEN", "YES"].forEach(a => rows.push(q(10, ["Claim", "", a, "", "", "", ""])));
  ["A", "B", "C", "D"].forEach(a => rows.push(q(11, [`Start ${a}`, "", a, "", "", "", ""])));
  // sửa số câu sau mcq nhiều đáp án: 31-32 chiếm 2 số
  let expected = 1;
  const fixed = rows.map(row => {
    if (row[0] === "9") {
      const out = [...row];
      expected += 2;
      return out;
    }
    const out = [...row];
    out[1] = String(expected++);
    return out;
  });
  return {
    Huong_dan: [["test_no", "1"], ["exam_form", "Academic"], ["Hướng dẫn", ""]],
    Passages: [["passage_no", "title", "label", "text"], ...paragraphs(1, ["A", "B", "C", "D"]), ...paragraphs(2, ["A", "B", "C"]), ...paragraphs(3, ["A", "B", "C"])],
    Groups: [[...GROUP_HEAD], ...groups],
    Questions: [[...Q_HEAD], ...fixed],
  };
}

function find(result, sheet, column) {
  return result.issues.filter(issue => issue.sheet === sheet && (!column || issue.column === column));
}

test("tệp đúng: 40 câu, dựng state và nội dung lưu", () => {
  const result = parseReadingSheets(validSheets());
  assert.deepEqual(result.issues, []);
  const data = result.data;
  assert.equal(data.testNo, 1);
  assert.equal(data.form, "ACADEMIC");
  assert.equal(readingSlotKey(data), "READING_ACADEMIC");
  assert.deepEqual(data.passages.map(p => p.paras.length), [4, 3, 3]);
  const content = toReadingContent(data);
  const groups = content.sections.flatMap(s => s.groups);
  assert.equal(groups.length, 11);
  assert.equal(groups[0].questionFrom, 1);
  assert.equal(groups[10].questionTo, 40);
  const tfng = groups[1].questions[0];
  assert.deepEqual(tfng.accepted, ["TRUE"]);
  assert.equal(tfng.evidence[0].para, 1);
  assert.deepEqual(tfng.evidence[0].keys, ["key one", "key two"]);
  assert.deepEqual(tfng.notes, ["Because."]);
  assert.deepEqual(groups[2].questions[0].accepted, ["word0", "alt a", "alt b"]);
  assert.deepEqual(groups[5].questions[0].accepted, ["one"]);
  assert.deepEqual(groups[8].questions[0].accepted, ["two", "four"]);
  assert.equal(groups[8].questions[0].numberTo - groups[8].questions[0].numberFrom, 1);
  assert.deepEqual(groups[7].questions.map(q => q.accepted[0]), ["alpha", "gamma", "epsilon", "zeta"]);
  assert.deepEqual(groups[0].questions.map(q => q.accepted[0]), ["Heading one", "Heading two", "Heading three", "Heading four"]);
  assert.match(groups[3].instruction, /Which paragraph contains/);
  assert.equal(groups[2].config.limit, 2);
});

test("ghi đè bản nháp: bỏ ảnh bài đọc cũ, bản vá xóa nhóm cũ", () => {
  const data = parseReadingSheets(validSheets()).data;
  const existing = {
    sections: [1, 2, 3].map(orderNo => ({
      orderNo, title: "", paragraphs: [], audio: null,
      images: orderNo === 1 ? [{ path: "p/a.png", url: null, name: "a.png", caption: "" }] : [],
      groups: orderNo === 1 ? [{ id: "old-1", type: "TFNG", instruction: "", title: null, questionFrom: 1, questionTo: 1, image: null, config: {}, content: {}, questions: [] }] : [],
    })),
  };
  const content = toReadingContent(data);
  assert.deepEqual(content.sections[0].images, []);
  const patch = toReadingPatch(existing, content);
  assert.deepEqual(patch.deleteGroupIds, ["old-1"]);
  assert.equal(patch.upsertGroups.length, 11);
  const saved = { sections: content.sections.map(s => ({ ...s, groups: s.groups.map((g, i) => ({ ...g, id: `new-${s.orderNo}-${i}` })) })) };
  const restore = toRestorePatch(saved, existing);
  assert.equal(restore.deleteGroupIds.length, 11);
  assert.equal(restore.upsertGroups.length, 1);
  assert.equal(restore.upsertGroups[0].id, null);
});

test("lỗi cấu trúc: sai tiêu đề cột, thiếu test_no", () => {
  const sheets = validSheets();
  sheets.Groups[0][2] = "kind";
  const result = parseReadingSheets(sheets);
  assert.equal(result.data, null);
  assert.deepEqual(find(result, "Groups")[0], { sheet: "Groups", row: 1, column: "C", field: "type", message: find(result, "Groups")[0].message });

  const noTest = validSheets();
  noTest.Huong_dan[0][1] = "";
  assert.equal(find(parseReadingSheets(noTest), "Huong_dan", "B").length, 1);
});

test("lỗi dữ liệu được liệt kê đủ theo sheet, dòng, cột", () => {
  const sheets = validSheets();
  sheets.Huong_dan[1][1] = "Sai";
  sheets.Passages[2][3] = "";
  sheets.Groups[6][2] = "BOGUS";
  sheets.Groups[11][2] = "DIAGRAM_COMP";
  sheets.Groups[4][3] = "TWELVE WORDS";
  sheets.Questions[6][4] = "MAYBE";
  sheets.Questions[10][4] = "toomany words here";
  const result = parseReadingSheets(sheets);
  assert.equal(result.data, null);
  assert.equal(find(result, "Huong_dan", "B").length, 1);
  assert.equal(find(result, "Passages", "D")[0].row, 3);
  assert.equal(find(result, "Groups", "C").length, 2);
  assert.equal(find(result, "Groups", "D").length, 1);
  assert.ok(find(result, "Questions", "E").some(issue => issue.row === 7));
  assert.ok(find(result, "Questions", "E").some(issue => issue.row === 11));
});

test("kiểm tra số câu, chỗ trống, khung từ, đáp án vượt giới hạn", () => {
  const short = validSheets();
  short.Questions.splice(10, 1); // bớt một dòng của nhóm Sentence Completion
  const a = parseReadingSheets(short);
  assert.ok(a.issues.some(issue => issue.sheet === "Groups" && /cần đúng 40 câu/.test(issue.message)));
  assert.ok(a.issues.some(issue => issue.sheet === "Questions" && issue.column === "B"));

  const blanks = validSheets();
  blanks.Groups[5][6] = "Only ___ here.";
  assert.ok(parseReadingSheets(blanks).issues.some(issue => issue.sheet === "Groups" && issue.row === 6 && issue.column === "A"));

  const bank = validSheets();
  bank.Groups[8][5] = "a|b|c|d";
  assert.ok(parseReadingSheets(bank).issues.some(issue => issue.sheet === "Groups" && issue.row === 9 && issue.column === "F"));

  const dup = validSheets();
  dup.Questions[1][4] = "ii";
  dup.Questions[2][4] = "ii";
  assert.ok(parseReadingSheets(dup).issues.some(issue => /hai lần/.test(issue.message)));

  const multi = validSheets();
  const row = multi.Questions.find(r => r[0] === "9");
  row[4] = "B";
  assert.ok(parseReadingSheets(multi).issues.some(issue => issue.sheet === "Questions" && issue.column === "E"));
});

test("sheet thiếu dữ liệu: không có Passage hoặc nhóm", () => {
  const sheets = validSheets();
  sheets.Passages = [sheets.Passages[0], ...sheets.Passages.slice(1, 5)];
  const result = parseReadingSheets(sheets);
  assert.ok(result.issues.some(issue => /Thiếu Passage 2/.test(issue.message)));
  assert.equal(parseReadingSheets({ ...validSheets(), Groups: undefined }).data, null);
});
