import { useEffect, useRef, useState } from "react";
import PageLink from "../../components/navigation/PageLink";
import { listInProgressInfo } from "../../lib/attempts/attempt-storage";
import { getAuthUser } from "../../lib/auth/auth";
import { getInProgress, skillPage, startExam } from "../../lib/exams/exam-catalog";

export default function LandingStudyActions({ userId, accent, onAccent, onBlocked }: {
  userId: string; accent: string; onAccent: string; onBlocked: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const request = useRef(0);
  useEffect(() => () => { request.current += 1; }, []);

  async function resume() {
    if (busy) return;
    const currentRequest = ++request.current;
    setBusy(true);
    setStatus("");
    const server = await getInProgress().catch(() => null);
    if (currentRequest !== request.current || getAuthUser()?.id !== userId) return;
    setBusy(false);

    const latestLr = server?.[0];
    const latestWs = [...listInProgressInfo(userId).values()]
      .filter(draft => draft.page === "WritingTest" || draft.page === "SpeakingTest")
      .sort((left, right) => right.startedAt - left.startedAt)[0];
    if (latestWs && (!latestLr || latestWs.startedAt > Date.parse(latestLr.startedAt))) {
      const page = latestWs.page === "WritingTest" ? "WritingTest" : "SpeakingTest";
      if (!startExam(page, latestWs.examId, { skillId: latestWs.skillId })) onBlocked();
    } else if (latestLr) {
      if (!startExam(skillPage(latestLr.skill), latestLr.examId, {
        skillId: latestLr.examSkillId, attempt: latestLr.skillAttemptId,
      })) onBlocked();
    } else {
      setStatus(server ? "Bạn chưa có bài đang làm dở." : "Chưa kiểm tra được bài đang làm dở. Hãy bấm lại để thử.");
    }
  }

  return <>
    <div className="mt-auto pt-2.5 flex flex-col sm:flex-row gap-3">
      <button type="button" aria-disabled={busy} aria-busy={busy} onClick={() => void resume()}
        className="w-full box-border sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full border-solid border-[1.5px] border-[var(--attempt-line-d6d4d0,#D6D4D0)] font-semibold text-sm no-underline whitespace-nowrap cursor-pointer"
        style={{ background: accent, color: onAccent, fontFamily: "inherit" }}>
        Làm tiếp bài dở
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </button>
      <PageLink page="FullTests"
        className="w-full box-border sm:w-auto inline-flex items-center justify-center h-11 px-5 rounded-xl border-solid border-[1.5px] border-white text-white font-semibold text-sm no-underline whitespace-nowrap hover:bg-white/10">
        Chọn đề mới
      </PageLink>
    </div>
    {status && <p className="m-0 text-sm" role="status">{status}</p>}
  </>;
}
