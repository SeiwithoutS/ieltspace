import test from "node:test";
import assert from "node:assert/strict";
import {
  parseBody,
  sectionNumbers,
  toggleMulti,
  visibleSections,
} from "../src/lib/attempts/lr-exam.ts";
import {
  addHighlight,
  splitByHighlights,
} from "../src/lib/attempts/highlights.ts";

test("đọc tiêu đề, gạch đầu dòng, chữ đậm và đánh số chỗ trống liên tục", () => {
  const lines = parseBody("## Tiêu đề\n- meal: ﻿___\n\n**Pay by** ____ only");
  assert.deepEqual(
    lines.map((l) => l.kind),
    ["heading", "bullet", "text"],
  );
  assert.deepEqual(lines[1].parts.at(-1), { kind: "blank", index: 0 });
  assert.equal(lines[2].parts[0].bold, true);
  assert.deepEqual(
    lines[2].parts.filter((p) => p.kind === "blank"),
    [{ kind: "blank", index: 1 }],
  );
});

test("MCQ chọn nhiều chiếm từng số câu và không vượt số được chọn", () => {
  const q = { from: 11, to: 12, text: "", options: [] };
  let ans = toggleMulti({}, q, "D", 2);
  ans = toggleMulti(ans, q, "B", 2);
  assert.deepEqual(ans, { 11: "B", 12: "D" });
  assert.deepEqual(toggleMulti(ans, q, "A", 2), ans);
  assert.deepEqual(toggleMulti(ans, q, "B", 2), { 11: "D" });
  assert.deepEqual(sectionNumbers({ groups: [{ questions: [q] }] }), [11, 12]);
});

test("Practice chỉ giữ section đã chọn, Real Test giữ đủ", () => {
  const sections = [{ orderNo: 1 }, { orderNo: 2 }, { orderNo: 3 }];
  assert.deepEqual(visibleSections(sections, false, [1]), [sections[1]]);
  assert.equal(visibleSections(sections, true, [1]).length, 3);
  assert.equal(visibleSections(sections, false, [9]).length, 3);
});

test("tô chồng lên đoạn cũ thì gộp và giữ ghi chú", () => {
  const base = { section: 1, para: 0, color: "vang" };
  const list = addHighlight(
    [{ ...base, id: "a", start: 0, end: 5, note: "cũ" }],
    {
      ...base,
      id: "b",
      start: 3,
      end: 8,
      note: "",
    },
  );
  assert.deepEqual(
    list.map((h) => [h.id, h.start, h.end, h.note]),
    [["b", 0, 8, "cũ"]],
  );
  assert.deepEqual(
    splitByHighlights("0123456789", list).map((p) => p.text),
    ["01234567", "89"],
  );
});
