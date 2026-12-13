import test from "node:test";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { matchImportFiles, importFormData } from "../src/lib/exams/import-assets.ts";
import read from "read-excel-file/node";

const writing = { skill: "WRITING", form: "ACADEMIC" };
const audio = new File(["RIFF1234WAVE"], "part.wav");
const image = new File(["image"], "Biểu đồ.png");

test("Các mẫu đề hỗ trợ tệp tùy chọn, giữ cách nhập chỉ có Excel", async () => {
  for (const [skill, field, file] of [
    ["LISTENING", "section_4_audio", audio],
    ["READING", "passage_2_image", image],
    ["WRITING", "task_1_image", image],
  ]) {
    const data = { skill, form: "ACADEMIC" };
    const workbook = await readFile(new URL("../public/templates/mau-de-" + skill.toLowerCase() + ".xlsx", import.meta.url));
    const settings = await read(workbook, { sheet: "Huong_dan" });
    const index = settings.findIndex(row => row[0] === field);
    assert.ok(index > 1);
    assert.deepEqual(matchImportFiles(data, settings, []), { issues: [], attachments: [] });
    settings[index][1] = file.name.normalize("NFD");
    const missing = matchImportFiles(data, settings, []);
    assert.equal(missing.issues[0].row, index + 1);
    assert.equal(missing.issues[0].column, "B");
    const matched = matchImportFiles(data, settings, [file]);
    assert.deepEqual(matched.issues, []);
    assert.equal(matched.attachments[0].file, file);
    const form = importFormData(data, matched.attachments);
    assert.equal(form.get(field + ":" + (index + 1)).name, file.name);
    assert.deepEqual(JSON.parse(form.get("payload")), data);
  }
});

test("Từ chối tệp thừa, tên trùng, sai loại, sai phần và sai form", () => {
  const rows = [["task_1_image", image.name]];
  for (const [data, settings, files] of [
    [writing, [], [image]],
    [writing, rows, [image, image]],
    [writing, [...rows, ...rows], [image]],
    [writing, [["task_1_image", audio.name]], [audio]],
    [writing, [["task_2_image", image.name]], [image]],
    [{ ...writing, form: "GENERAL" }, rows, [image]],
    [{ skill: "SPEAKING" }, rows, [image]],
  ]) assert.ok(matchImportFiles(data, settings, files).issues.length);
});
