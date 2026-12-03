import { apiFetch } from "../shared/api";
import { resolveSkillId } from "./attempt-sync";
import type { LrExam, LrSkill } from "./lr-exam";

export type LrAnswers = Record<number, string>;
export type LrChanges = Record<number, { previous: string; value: string }>;

export interface LrStart {
  clientAttemptId: string;
  examSkillId: string;
  mode: "REAL" | "PRACTICE";
  sections: number[];
  limitMinutes: number | null;
}

export interface LrSession {
  id: string;
  examId: string;
  examSkillId: string;
  skill: LrSkill;
  mode: LrStart["mode"];
  status: "IN_PROGRESS" | "COMPLETED" | "ABANDONED";
  sections: number[];
  startedAt: string;
  deadlineAt: string | null;
  serverNow: string;
  answers: LrAnswers;
  conflicts: number[];
  exam?: LrExam;
}

export interface LrResultDto {
  id: string;
  examId: string;
  skill: LrSkill;
  title: string;
  setName: string;
  mode: "REAL" | "PRACTICE" | null;
  completedAt: string;
  durationSeconds: number | null;
  correct: number;
  total: number;
  band: number | null;
  /** Lượt trước cùng kỹ năng, form và chế độ; null là lượt đầu tiên. */
  previous: { band: number | null; accuracy: number | null } | null;
  sections: number[];
  questions: {
    type: string;
    from: number;
    to: number;
    display: string[];
    accepted: string[];
    correct: boolean[];
    section: number;
    notes: string[];
    /** para: chỉ số đoạn (từ 0) trong bài đọc hoặc transcript của section. */
    evidence: { para: number; label: string | null; keys: string[] }[];
  }[];
  transcripts: {
    section: number;
    title: string;
    /** Listening: dòng transcript. Reading: các đoạn của bài đọc, `label` là chữ cái đoạn. */
    lines: { text: string; startSec: number | null; label?: string }[];
  }[];
}

const sessionPath = (id: string) => "/learner/lr-attempts/" + encodeURIComponent(id);

export function startLrAttempt(input: LrStart) {
  return apiFetch<LrSession>("/learner/lr-attempts/start", { method: "POST", json: input });
}

export function getLrSession(id: string) {
  return apiFetch<LrSession>(sessionPath(id) + "/session");
}

export function saveLrAnswers(id: string, changes: LrChanges, keepalive = false) {
  return apiFetch<LrSession>(sessionPath(id) + "/answers", { method: "PATCH", json: { changes }, keepalive });
}

export function completeLrAttempt(id: string, timedOut: boolean) {
  return apiFetch<LrSession>(sessionPath(id) + "/complete", { method: "POST", json: { timedOut } });
}

export function getLrResult(id: string) {
  return apiFetch<LrResultDto>(
    "/learner/lr-attempts/" + encodeURIComponent(id),
  );
}

/** Đề Listening/Reading của Người học (không kèm đáp án). */
export async function loadLrExam(
  examId: string,
  skill: LrSkill,
): Promise<LrExam> {
  const skillId = await resolveSkillId(examId, skill);
  if (!skillId) throw new Error("Đề này chưa được đăng.");
  const exam = await apiFetch<LrExam>(
    `/learner/exam-skills/${encodeURIComponent(skillId)}/${skill.toLowerCase()}`,
  );
  if (!exam.sections?.some((s) => s.groups.length))
    throw new Error("Đề này chưa có câu hỏi.");
  return exam;
}
