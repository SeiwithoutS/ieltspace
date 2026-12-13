import { useEffect, useMemo, useRef, useState } from "react";
import type { DoneRecording, DoneTask, UploadView } from "../../components/attempts/AttemptDoneSummary";
import { getAttemptSync } from "./attempt-sync";
import { clearAttemptDraft, draftKey, loadDraft } from "./attempt-storage";
import { createDurableRecordingStore, purgeRecordings, recordingScope } from "./recordings";
import { compareRecordingIds, recordingLabel } from "./recording-files";
import { pendingKey, readPendingTexts, toUploadSummary } from "./writing-queue";
import { WRITING_DEFAULT_MIN_WORDS, countWords, taskKeyOf, type WritingTaskKey } from "./writing-text";
import { getAuthUser } from "../auth/auth";

/**
 * Chốt bài Speaking/Writing vừa nộp. Hai trường hợp khi chưa có mã lượt (`attempt`) trên URL:
 * - Draft còn `finished`, bản ghi (Speaking) hoặc văn bản (Writing) còn trên máy: tải lên/lưu nốt và chốt ở nền,
 *   thử lại khi mạng về hoặc theo chu kỳ, dừng hẳn khi máy chủ từ chối cố định; chốt xong mới dọn draft và bản ghi.
 * - Bài làm thử với đề mẫu (`sample=1`): không có lượt trên máy chủ.
 * Chốt xong thì gọi `onSaved` với mã lượt và đổi URL sang `ResultWS?attempt=...` (không tải lại trang).
 */
const partOf = (id: string) => {
  const m = /^p(\d+)q/.exec(id);
  return m ? Math.max(0, Number(m[1]) - 1) : 0;
};

/** Dòng báo cho các câu/Task không lưu được vì quá giờ nhận bài. */
export const expiredNotices = (ids: string[], writing: boolean) => ids.map(id => writing
  ? (id === "task1" ? "Task 1" : "Task 2") + " không lưu lên được vì quá giờ nhận bài."
  : recordingLabel(id) + " không tải lên được vì quá giờ.");

export function useAttemptFinalizer(query: URLSearchParams, onSaved: (serverId: string) => void) {
  const examId = query.get("examId");
  const userId = getAuthUser()?.id;
  const writingMode = query.get("skill") === "writing";
  const writingSkillId = writingMode ? query.get("skillId") ?? undefined : undefined;
  const pageName = writingMode ? "WritingTest" : "SpeakingTest";
  const sample = query.get("sample") === "1";
  const [draft] = useState(() => loadDraft(draftKey(userId, pageName, examId, writingSkillId)).draft);
  const finished = draft?.finished;
  const progress = writingMode ? draft?.state?.writing : draft?.state?.speaking;
  const clientId = progress?.attemptId;

  const [localIds, setLocalIds] = useState<string[]>([]);
  const [upload, setUpload] = useState<UploadView>({ state: "unknown", done: 0, total: 0 });
  const [expiredIds, setExpiredIds] = useState<string[]>(() => (query.get("expired") ?? "").split(",").filter(Boolean));
  const [blocked, setBlocked] = useState(false);
  const retryRef = useRef<() => void>(() => undefined);
  const urls = useRef<string[]>([]);
  const savedRef = useRef(onSaved);
  savedRef.current = onSaved;

  const store = useMemo(
    () => clientId && finished && !writingMode ? createDurableRecordingStore(recordingScope(userId, examId, clientId)) : null,
    [clientId, finished, userId, examId, writingMode],
  );
  const sync = useMemo(
    () => clientId && finished && (store || writingMode) && draft
      ? getAttemptSync({
          userId, examId,
          examSkillId: writingMode ? writingSkillId ?? draft.state?.writing?.examSkillId : draft.state?.speaking?.examSkillId,
          clientAttemptId: clientId, mode: draft.options.mode, limitMinutes: draft.options.limitMinutes ?? 0,
          selectedParts: draft.options.parts, ...(store ? { store } : {}),
          skill: writingMode ? "WRITING" : "SPEAKING", serverId: finished.serverAttemptId ?? progress?.serverAttemptId,
        })
      : null,
    [clientId, finished, store, draft, userId, examId, progress?.serverAttemptId, writingMode, writingSkillId],
  );
  // Writing: văn bản còn trên máy (nháp + bản chờ lưu), để xem lại và để lưu nốt.
  const [localTexts] = useState<Partial<Record<WritingTaskKey, string>>>(() => {
    if (!writingMode || !finished || !clientId) return {};
    const pending = readPendingTexts(localStorage, pendingKey(userId, clientId));
    const out: Partial<Record<WritingTaskKey, string>> = {};
    for (const n of [1, 2] as const) {
      const text = pending[taskKeyOf(n)] ?? draft?.state?.texts?.[n] ?? "";
      if (text) out[taskKeyOf(n)] = text;
    }
    return out;
  });

  useEffect(() => () => {
    urls.current.forEach(u => URL.revokeObjectURL(u));
    store?.close?.();
  }, [store]);

  useEffect(() => {
    if (!sync || (!store && !writingMode) || !finished) return;
    let stopped = false;
    let running = false;
    const summaryOf = () => (sync.texts ? toUploadSummary(sync.texts.summary()) : sync.summary());
    const refreshView = () => {
      if (stopped) return;
      const s = summaryOf();
      setExpiredIds(s.expiredIds);
      setUpload({ state: !sync.serverId || s.failed > 0 || !navigator.onLine ? "incomplete" : "uploading", done: s.done, total: s.total });
    };
    async function tryFinalize() {
      if (running || stopped || !sync || (!store && !writingMode) || !finished) return;
      running = true;
      try {
        const outcome = await sync.finish(finished.elapsedSeconds, finished.reason, 20_000);
        // Máy chủ đã chốt thì dọn máy dù người học vừa rời trang (không để draft `finished` nằm lại).
        if (outcome.status === "completed") {
          if (!stopped) {
            const params = new URLSearchParams(location.hash.split("?")[1]);
            params.set("attempt", outcome.serverId);
            if (outcome.expiredIds.length) params.set("expired", outcome.expiredIds.join(","));
            history.replaceState(history.state, "", "#ResultWS?" + params.toString());
          }
          clearAttemptDraft(userId, pageName, examId, undefined, writingSkillId);
          if (!writingMode) await purgeRecordings(recordingScope(userId, examId, sync.clientAttemptId));
        }
        if (stopped) return;
        if (outcome.status === "incomplete" && outcome.permanent) {
          // Máy chủ từ chối cố định: dừng thử lại để khỏi lặp mãi.
          stopped = true;
          setBlocked(true);
          refreshView();
          return;
        }
        if (outcome.status === "completed") {
          setExpiredIds(outcome.expiredIds);
          sync.dispose();
          setUpload({ state: "done", done: summaryOf().done, total: summaryOf().total });
          savedRef.current(outcome.serverId);
        } else refreshView();
      } finally {
        running = false;
      }
    }
    retryRef.current = () => {
      void (sync.texts ? sync.texts.flush(true) : sync.queue.drain()).then(() => tryFinalize());
      void sync.ensureCreated().then(() => tryFinalize());
    };
    void (async () => {
      if (sync.texts) {
        // Writing: nạp văn bản còn trên máy vào hàng đợi (nếu hàng đợi chưa có), rồi lưu và chốt.
        for (const [key, text] of Object.entries(localTexts) as [WritingTaskKey, string][])
          if (sync.texts.text(key) === undefined) sync.texts.adopt(key, text, false);
        refreshView();
        void tryFinalize();
        return;
      }
      if (!store) return;
      let ids: string[] = [];
      try { ids = await store.ids(); } catch { ids = []; }
      setLocalIds(ids.sort(compareRecordingIds));
      const known = new Set(sync.queue.items().map(i => i.questionId));
      for (const id of ids)
        if (!known.has(id)) sync.queue.enqueue(id, partOf(id), (await store.get(id).catch(() => undefined))?.recordedAt ?? 0);
      refreshView();
      void tryFinalize();
    })();
    const off = sync.subscribe(refreshView);
    const timer = window.setInterval(() => void tryFinalize(), 15_000);
    const online = () => {
      sync.queue.kick();
      sync.texts?.kick();
      void tryFinalize();
    };
    window.addEventListener("online", online);
    window.addEventListener("offline", refreshView);
    return () => {
      stopped = true;
      off();
      window.clearInterval(timer);
      window.removeEventListener("online", online);
      window.removeEventListener("offline", refreshView);
    };
  }, [sync, store, finished, userId, examId, writingMode, localTexts, pageName, writingSkillId]);

  async function loadAudio(id: string): Promise<string | null> {
    // Còn bản ghi trên máy thì nghe ngay, không cần tải về.
    const answer = store ? await store.get(id).catch(() => undefined) : undefined;
    if (!answer) return null;
    const url = URL.createObjectURL(answer.blob);
    urls.current.push(url);
    return url;
  }

  const num = (key: string) => {
    const value = Number(query.get(key));
    return query.get(key) !== null && Number.isFinite(value) && value >= 0 ? value : null;
  };
  const notices: string[] = [];
  if (sample)
    notices.push(writingMode
      ? "Đây là bài làm thử với đề mẫu, không lưu lên máy chủ và không gửi chấm được."
      : "Đây là bài làm thử với đề mẫu, không lưu lên máy chủ. Bản ghi chỉ ở trên máy này và không gửi chấm được.");
  notices.push(...expiredNotices(expiredIds, writingMode));
  if (blocked)
    notices.push("Máy chủ không nhận việc chốt bài này nên hệ thống đã dừng thử lại. " +
      (writingMode ? "Bài viết" : "Bản ghi") + " vẫn còn trên máy; hãy liên hệ hỗ trợ nếu cần.");
  const tasks: DoneTask[] | undefined = writingMode
    ? ([1, 2] as const).map(n => ({ key: taskKeyOf(n), label: "Task " + n,
        words: countWords(localTexts[taskKeyOf(n)] ?? ""), minWords: WRITING_DEFAULT_MIN_WORDS[n] }))
    : undefined;
  const recordings: DoneRecording[] = localIds.map(id => ({ id, label: recordingLabel(id) }));

  return {
    writingMode, sample,
    /** Không có gì để chốt: không phải bài mẫu và không còn draft đã nộp. */
    missing: !finished && !sample,
    elapsed: finished?.elapsedSeconds ?? num("elapsed"),
    answered: sample ? num("answered") : finished?.answered ?? localIds.length,
    upload: sample ? { state: "local", done: 0, total: 0 } as UploadView : upload,
    notices, tasks, recordings, localTexts, loadAudio,
    retry: () => retryRef.current(),
  };
}
