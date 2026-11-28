import { apiFetch } from "../shared/api";
import { resolveSkillId } from "./attempt-sync";
import type { LrExam, LrSkill } from "./lr-exam";

export interface LrSubmission {
  clientAttemptId: string;
  examSkillId: string;
  mode: "REAL" | "PRACTICE";
  sections: number[];
  answers: Record<number, string>;
  elapsedSeconds: number;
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
    lines: { text: string; startSec: number | null }[];
  }[];
}

/** Nộp bài; gửi lại cùng clientAttemptId không tạo lượt thứ hai. */
export function submitLrAttempt(body: LrSubmission) {
  return apiFetch<{ id: string }>("/learner/lr-attempts", {
    method: "POST",
    json: body,
  });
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
