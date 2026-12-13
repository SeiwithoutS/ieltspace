/** Đường dẫn sau khi nộp bài Speaking/Writing: trang kết quả ResultWS (chưa có mã lượt thì trang tự chốt bài). */
export function doneUrl(examId: string | null, extra: Record<string, string>, skill = "Speaking", writingSkillId?: string): string {
  const params = new URLSearchParams(extra);
  if (skill === "Writing") params.set("skill", "writing");
  if (writingSkillId) params.set("skillId", writingSkillId);
  if (examId) params.set("examId", examId);
  return "ResultWS?" + params.toString();
}

/** Hash cũ `#StudentAttemptDone?...` (link, bookmark, draft cũ) đổi sang `#ResultWS?...`, giữ nguyên query. */
export const upgradeLegacyDoneHash = (hash: string) => hash.replace(/^#StudentAttemptDone(?=\?|$)/, "#ResultWS");
