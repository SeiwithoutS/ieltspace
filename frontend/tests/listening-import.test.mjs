import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import read from "read-excel-file/node";
import {
  LISTENING_IMPORT_TYPES,
  listeningSlotKey,
  parseListeningSheets,
  toListeningContent,
  toReadingPatch,
  toRestorePatch,
} from "../src/lib/exams/reading-import.ts";

const TEMPLATE = new URL("../public/templates/mau-de-listening.xlsx", import.meta.url);

// Đọc tệp mẫu như trình duyệt: mọi ô thành chuỗi, ô rỗng thành "".
async function templateSheets() {
  const buffer = readFileSync(TEMPLATE);
  const sheets = {};
  for (const name of ["Huong_dan", "Transcript", "Groups", "Questions"]) {
    const rows = await read(buffer, { sheet: name, trim: false });
    sheets[name] = rows.map(row => row.map(value => (value === null ? "" : String(value))));
  }
  return sheets;
}

const find = (result, sheet, column) => result.issues.filter(issue => issue.sheet === sheet && (!column || issue.column === column));

test("tệp mẫu hợp lệ: 4 section, 40 câu, transcript có mốc giờ", async () => {
  const result = parseListeningSheets(await templateSheets());
  assert.deepEqual(result.issues, []);
  const data = result.data;
  assert.equal(data.skill, "LISTENING");
  assert.equal(data.testNo, 1);
  assert.equal(listeningSlotKey(), "LISTENING");
  assert.equal(data.passages.length, 4);
  assert.equal(data.passages[0].paras[0], "[00:05] RECEPTIONIST: Good morning, Harbour Arts Centre. How can I help you?");

  const content = toListeningContent(data, null);
  const groups = content.sections.flatMap(section => section.groups);
  assert.equal(groups.length, 10);
  assert.equal(groups[0].questionFrom, 1);
  assert.equal(groups[9].questionTo, 40);
  assert.ok(groups.every(group => LISTENING_IMPORT_TYPES.includes(group.type)));
  const first = groups[0].questions[2];
  assert.deepEqual(first.accepted, ["Thursday", "Thursdays"]);
  assert.equal(first.evidence[0].para, 2); // dòng transcript 3 -> chỉ số 2
  assert.deepEqual(groups[3].questions[0].accepted, ["Working on the vegetable beds", "Helping at the Saturday market"]);
  assert.equal(groups[3].questions[0].numberTo - groups[3].questions[0].numberFrom, 1);
  assert.equal(content.sections[0].paragraphs[0].startSec, 5);
  assert.equal(content.sections[0].paragraphs[0].label, "1");
});

test("ghi đè: giữ ghi âm đã tải, bỏ ảnh và nhóm cũ, hoàn tác khôi phục", async () => {
  const data = parseListeningSheets(await templateSheets()).data;
  const audio = { path: "a/1.mp3", url: null, name: "1.mp3", sizeBytes: 10, durationSec: 60 };
  const existing = {
    sections: [1, 2, 3, 4].map(orderNo => ({
      orderNo, title: "", paragraphs: [], audio: orderNo === 1 ? audio : null,
      images: orderNo === 2 ? [{ path: "p/map.png", url: null, name: "map.png", caption: "" }] : [],
      groups: orderNo === 2 ? [{ id: "old-1", type: "DIAGRAM_COMP", instruction: "", title: null, questionFrom: 11, questionTo: 11, image: null, config: {}, content: {}, questions: [] }] : [],
    })),
  };
  const content = toListeningContent(data, existing);
  assert.equal(content.sections[0].audio.name, "1.mp3");
  assert.equal(content.sections[1].images.length, 0);
  const patch = toReadingPatch(existing, content);
  assert.deepEqual(patch.deleteGroupIds, ["old-1"]);
  assert.equal(patch.upsertGroups.length, 10);
  const saved = { sections: content.sections.map(s => ({ ...s, groups: s.groups.map((g, i) => ({ ...g, id: `new-${s.orderNo}-${i}` })) })) };
  const restore = toRestorePatch(saved, existing);
  assert.equal(restore.deleteGroupIds.length, 10);
  assert.equal(restore.upsertGroups.length, 1);
  assert.equal(restore.upsertGroups[0].id, null);
});

test("lỗi cấu trúc: sai tiêu đề cột, thiếu test_no, cột mô tả riêng Listening", async () => {
  const sheets = await templateSheets();
  sheets.Transcript[0][3] = "time";
  const bad = parseListeningSheets(sheets);
  assert.equal(bad.data, null);
  assert.equal(find(bad, "Transcript")[0].field, "start_time");

  const noTest = await templateSheets();
  noTest.Huong_dan[0][1] = "";
  assert.equal(find(parseListeningSheets(noTest), "Huong_dan", "B").length, 1);

  const groups = await templateSheets();
  groups.Groups[0][1] = "passage_no";
  assert.equal(find(parseListeningSheets(groups), "Groups", "B").length, 1);
});

test("lỗi dữ liệu: mốc giờ, số dòng, dạng không dùng, para, đáp án", async () => {
  const sheets = await templateSheets();
  sheets.Transcript[2][3] = "1h05";
  sheets.Transcript[3][2] = "9";
  sheets.Groups[2][2] = "TFNG";
  sheets.Groups[3][2] = "DIAGRAM_COMP";
  sheets.Questions[1][6] = "99";
  sheets.Questions[2][4] = "one two three four";
  const result = parseListeningSheets(sheets);
  assert.equal(result.data, null);
  assert.equal(find(result, "Transcript", "D")[0].row, 3);
  assert.equal(find(result, "Transcript", "C")[0].row, 4);
  assert.equal(find(result, "Groups", "C").length, 2);
  assert.match(find(result, "Groups", "C")[0].message, /không dùng trong Listening/);
  assert.match(find(result, "Groups", "C")[1].message, /Plan\/Map\/Diagram/);
  assert.ok(find(result, "Questions", "G").some(issue => issue.row === 2));
  assert.ok(find(result, "Questions", "E").some(issue => issue.row === 3));
});

test("số câu: thiếu nhóm Map vẫn nhập được, quá 40 câu thì lỗi", async () => {
  const less = await templateSheets();
  // bỏ nhóm 10 (6 câu cuối) khỏi Groups và Questions
  less.Groups.pop();
  less.Questions = less.Questions.filter((row, index) => index === 0 || row[0] !== "10");
  const ok = parseListeningSheets(less);
  assert.deepEqual(ok.issues, []);
  const content = toListeningContent(ok.data, null);
  assert.equal(content.sections[3].groups[0].questionTo, 34);

  const more = await templateSheets();
  more.Groups.push(["11", "4", "SHORT_ANSWER", "ONE WORD ONLY", "", "", ""]);
  more.Questions.push(["11", "41", "Extra question?", "", "x", "", "", "", ""]);
  assert.ok(parseListeningSheets(more).issues.some(issue => issue.sheet === "Groups" && /tối đa 40 câu/.test(issue.message)));
});

test("transcript có thể để trống; para thì phải trỏ tới dòng có thật", async () => {
  const sheets = await templateSheets();
  sheets.Transcript = sheets.Transcript.filter(row => row[0] !== "4");
  sheets.Questions = sheets.Questions.map(row => (row[0] === "9" || row[0] === "10" ? [...row.slice(0, 6), "", row[7], row[8]] : row));
  const ok = parseListeningSheets(sheets);
  assert.deepEqual(ok.issues, []);
  assert.deepEqual(ok.data.passages[3].paras, []);

  const bad = await templateSheets();
  bad.Transcript = bad.Transcript.filter(row => row[0] !== "4");
  assert.ok(parseListeningSheets(bad).issues.some(issue => issue.sheet === "Questions" && issue.column === "G"));
  assert.equal(parseListeningSheets({ ...(await templateSheets()), Transcript: undefined }).data, null);
});
