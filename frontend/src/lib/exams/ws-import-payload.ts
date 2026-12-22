import type { ExamSetAdmin } from "./exam-admin";
import { toSpeakingContent, toWritingContent, type WsParsed } from "./ws-import.ts";
import { toListeningContent, toReadingContent, toReadingPatch, type ListeningImport, type ReadingImport } from "./reading-import.ts";

export type ImportData = WsParsed | ReadingImport | ListeningImport;

export function examImportPayload(set: ExamSetAdmin, data: ImportData, fileName: string) {
  const target = set.tests.find(test => test.orderNo === data.testNo);
  const expectedTest = target ? { id: target.id, updatedAt: target.updatedAt } : null;
  const content = data.skill === "READING" ? toReadingPatch(null, toReadingContent(data))
    : data.skill === "LISTENING" ? toReadingPatch(null, toListeningContent(data, null))
    : data.skill === "WRITING" ? toWritingContent(data, null) : toSpeakingContent(data, null);
  return { skill: data.skill, testNo: data.testNo, fileName, expectedTest, content,
    ...("form" in data ? { form: data.form } : {}) };
}
