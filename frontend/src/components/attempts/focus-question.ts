/** Câu cần tới nằm ở section đang ẩn: nhờ trang làm bài chuyển section trước. */
export const SHOW_QUESTION_EVENT = "attempt:show-question";

export function focusAttemptQuestion(number: number, askPage = true) {
  const target = document.querySelector<HTMLElement>(
    `.attempt-screen [data-attempt-question="${number}"]`,
  );
  if (!target && askPage) {
    window.dispatchEvent(new CustomEvent(SHOW_QUESTION_EVENT, { detail: number }));
    return;
  }
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: "nearest" });
}
