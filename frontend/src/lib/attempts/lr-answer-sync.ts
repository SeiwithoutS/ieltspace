import type { LrAnswers, LrChanges } from "./lr-api";

export function lrAnswerChanges(saved: LrAnswers, edited: LrAnswers): LrChanges {
  const changes: LrChanges = {};
  for (const key of new Set([...Object.keys(saved), ...Object.keys(edited)])) {
    const number = Number(key);
    const previous = saved[number] ?? "";
    const value = edited[number] ?? "";
    if (previous !== value) changes[number] = { previous, value };
  }
  return changes;
}

/** Bảo toàn phần người học sửa trong lúc yêu cầu lưu đang được gửi. */
export function mergeLrReply(sent: LrAnswers, current: LrAnswers, remote: LrAnswers): LrAnswers {
  const merged = { ...remote };
  for (const [key, change] of Object.entries(lrAnswerChanges(sent, current))) {
    if (change.value) merged[Number(key)] = change.value;
    else delete merged[Number(key)];
  }
  return merged;
}

/** Chỉ áp lại bản nháp còn khớp với giá trị gốc hoặc đã được máy chủ nhận. */
export function restoreLrAnswers(base: LrAnswers, local: LrAnswers, remote: LrAnswers) {
  const answers = { ...remote };
  const conflicts: number[] = [];
  for (const [key, change] of Object.entries(lrAnswerChanges(base, local))) {
    const n = Number(key);
    const saved = remote[n] ?? "";
    if (saved === change.value) continue;
    if (saved !== change.previous) conflicts.push(n);
    else if (change.value) answers[n] = change.value;
    else delete answers[n];
  }
  return { answers, conflicts };
}
