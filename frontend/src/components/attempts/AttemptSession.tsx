import {focusAttemptQuestion} from "./focus-question";
import AttemptConfirmation, {
  type ConfirmationKind,
} from "./AttemptConfirmation";
import React, { useEffect, useRef, useState } from "react";
import StartTestDialog from "./StartTestDialog";
import {
  getAuthUser,
  isSigningOut,
  navigate,
  onLogoutElsewhere,
} from "../../lib/auth/auth";
import {
  errorStatus,
  getSkillAttempt,
  getSkillAttemptTimed,
  type SkillAttemptDetail,
} from "../../lib/attempts/skill-attempts-api";
import {
  applyServerRules,
  estimateOffsetMs,
  resolveClock,
  serverAttemptRules,
  WRITING_REAL_LIMIT_SECONDS,
  type ServerAttemptTime,
} from "../../lib/attempts/server-clock";
import "./attempt.css";

export { default as Popup } from "./Popup";
import Popup from "./Popup";

import type { AttemptMode, Snapshot, ScreenProps } from "./types";
import {
  parseAttemptDraft,
  type AttemptOptions,
  type FinishedInfo,
} from "../../lib/attempts/attempt-draft";
import { ApiError } from "../../lib/shared/api";
import { getLrSession, loadLrExam, startLrAttempt, type LrSession } from "../../lib/attempts/lr-api";
import { visibleSections } from "../../lib/attempts/lr-exam";
import { clampElapsed } from "../../lib/attempts/finish-flow";
import { useAttemptTimer } from "./AttemptTimer";
import {
  purgeRecordings,
  recordingPrefix,
} from "../../lib/attempts/recordings";
import {
  clearAttemptDraft,
  clearLrLocalDrafts,
  draftKey,
  loadDraft,
  moveLegacyWritingDraft,
  readLrLocalDraft,
  rememberLrLocalDraft,
  speakingBegan,
  speakingEpoch,
  sweepAttemptStorage,
} from "../../lib/attempts/attempt-storage";
/** Người học đã trả lời, gắn cờ, tô đoạn hoặc đã nghe audio. */
function hasProgress(state: Snapshot["state"]): boolean {
  return !!(
    state &&
    (Object.keys(state.ans ?? {}).length ||
      state.flag?.length ||
      state.highlights?.length ||
      state.audio)
  );
}
/** Cả 4 kỹ năng lưu draft bền (localStorage, hạn 24 giờ); Speaking còn có bản ghi âm ở IndexedDB. */
function draftStorage(): Storage {
  return localStorage;
}
/** Tự lưu draft Speaking không dày hơn mức này (đổi phase liên tiếp gộp thành một lần ghi). */
const AUTOSAVE_MIN_MS = 1000;
function readDraft(
  key: string,
  skill: string,
  userId: string | undefined,
  examId: string | null,
) {
  const { draft, expired } = loadDraft(key);
  // Draft hết hạn: Speaking bỏ luôn bản ghi âm của đề này, không để giọng nói nằm lại máy.
  if (expired && skill === "Speaking")
    void purgeRecordings(recordingPrefix(userId, examId));
  return draft;
}
/** Giờ Thi thật của draft cũ (chưa lưu mức thời gian). */
const LEGACY_REAL_MINUTES: Record<string, number> = {
  Speaking: 14,
  Listening: 30,
  Writing: 60,
  Reading: 60,
};
/** Trang xác nhận hoàn thành bài Speaking/Writing (trang Người học, tên theo tiền tố Student). */
function doneUrl(
  examId: string | null,
  extra: Record<string, string>,
  skill = "Speaking",
  writingSkillId?: string,
): string {
  const params = new URLSearchParams(extra);
  if (skill === "Writing") params.set("skill", "writing");
  if (writingSkillId) params.set("skillId", writingSkillId);
  if (examId) params.set("examId", examId);
  return "StudentAttemptDone?" + params.toString();
}
export interface AttemptResult {
  elapsedSeconds: number;
  mode: AttemptMode;
  limitMinutes: number;
}
type AttemptSessionProps = {
  page: string;
  Screen: React.ComponentType<ScreenProps>;
  onFinish?: (result: AttemptResult) => void;
};

export default function AttemptSession(props: AttemptSessionProps) {
  return props.page === "WritingTest" ? <WritingDraftGate {...props} /> : <Session {...props} />;
}

function WritingDraftGate(props: AttemptSessionProps) {
  const [query] = useState(() => new URLSearchParams(location.hash.split("?")[1]));
  const examId = query.get("examId");
  const skillId = query.get("skillId");
  const userId = getAuthUser()?.id;
  const [legacy] = useState(() => {
    if (!userId || !examId || !skillId || loadDraft(draftKey(userId, props.page, examId, skillId)).draft) return null;
    return loadDraft(draftKey(userId, props.page, examId)).draft;
  });
  const progress = legacy?.state?.writing;
  const oldServerId = legacy?.finished?.serverAttemptId ?? progress?.serverAttemptId;
  const [checking, setChecking] = useState(!!progress && !!(progress.examSkillId || oldServerId));

  useEffect(() => {
    if (!userId || !examId || !skillId || !progress || (!progress.examSkillId && !oldServerId)) return;
    let active = true;
    const timer = window.setTimeout(() => { active = false; setChecking(false); }, 5000);
    const known = progress.examSkillId ?? (oldServerId ? getSkillAttempt(oldServerId).then(detail => detail.examSkillId) : undefined);
    void Promise.resolve(known).then(version => {
      if (active && version === skillId) moveLegacyWritingDraft(userId, examId, skillId, progress.attemptId);
    }).catch(() => {
      // Không xác minh được phiên bản: giữ nháp cũ cho luồng tiếp tục cũ.
    }).finally(() => {
      if (active) setChecking(false);
      window.clearTimeout(timer);
    });
    return () => { active = false; window.clearTimeout(timer); };
  }, [examId, oldServerId, progress, skillId, userId]);

  if (checking) return <div role="status" className="attempt-sans [padding:40px_32px] text-center [color:var(--attempt-text-706473)]">Đang tải đề…</div>;
  return <Session {...props} />;
}

function Session({ page, Screen, onFinish }: AttemptSessionProps) {
  const skill = page.replace("Test", "");
  // Speaking và Writing có lượt làm trên máy chủ và tính giờ theo mốc tuyệt đối (đồng hồ chạy cả khi rời đi).
  const epoched = skill === "Speaking" || skill === "Writing";
  const objectiveSkill = skill === "Reading" || skill === "Listening";
  const [query] = useState(() => new URLSearchParams(location.hash.split("?")[1]));
  const userId = getAuthUser()?.id;
  const examId = query.get("examId");
  const resumeId = objectiveSkill ? query.get("attempt") : null;
  const writingSkillId = skill === "Writing" && examId ? query.get("skillId") ?? undefined : undefined;
  const skillScope = objectiveSkill ? query.get("skillId") ?? undefined : writingSkillId;
  const serverObjective = objectiveSkill && !!(resumeId || examId);
  const key = draftKey(userId, page, resumeId ? "lr:" + resumeId : examId, resumeId ? undefined : skillScope);
  const activeKey = useRef(key);
  const storage = draftStorage();
  const [draft] = useState(() => resumeId
    ? readLrLocalDraft(userId, page, resumeId)?.draft ?? null
    : readDraft(key, skill, userId, examId));
  const [tabDraftId] = useState(() => serverObjective ? crypto.randomUUID() : undefined);
  const [lrSession, setLrSession] = useState<LrSession>();
  const [lrError, setLrError] = useState("");
  const [lrRetry, setLrRetry] = useState(0);
  const [lrInitial, setLrInitial] = useState(draft?.state);
  const lrStartId = useRef<string>();
  const [options, setOptions] = useState<AttemptOptions | undefined>(() => {
    if (!draft) return undefined;
    const legacy = draft.options.limitMinutes === undefined;
    return {
      ...draft.options,
      limitMinutes: legacy
        ? draft.options.mode === "real"
          ? (LEGACY_REAL_MINUTES[skill] ?? 0)
          : 0
        : draft.options.limitMinutes,
    };
  });
  // Mốc bắt đầu tính giờ của bài Speaking/Writing đã bắt đầu (draft cũ hoặc đặt lúc onBegin).
  const [initialEpoch] = useState(() =>
    draft && epoched && speakingBegan(draft)
      ? speakingEpoch(draft)
      : undefined,
  );
  // Vào lại bài đã có lượt trên máy chủ: gốc thời gian là startedAt/deadlineAt của máy chủ
  // (nháp sửa được nên chỉ là dự phòng), xem server-clock.ts.
  const serverAttemptId =
    epoched && draft && !draft.finished && initialEpoch !== undefined
      ? (draft.state?.speaking?.serverAttemptId ??
        draft.state?.writing?.serverAttemptId)
      : undefined;
  const [clock, setClock] = useState<
    "none" | "checking" | "server" | "draft" | "completed" | "gone"
  >(serverAttemptId ? "checking" : "none");
  const clockRef = useRef(clock);
  clockRef.current = clock;
  // Mốc đang dùng cho đồng hồ (đổi khi áp mốc máy chủ) và giới hạn do máy chủ quy định (giây).
  const [epoch, setEpoch] = useState(initialEpoch);
  const [serverLimit, setServerLimit] = useState<number | null>(null);
  const startEpoch = useRef<number | undefined>(initialEpoch);
  const [initialElapsed] = useState(() => {
    if (!draft) return 0;
    if (initialEpoch !== undefined)
      return Math.max(0, Math.floor((Date.now() - initialEpoch) / 1000));
    return draft.options.limitMinutes === undefined &&
      draft.options.mode === "real"
      ? Math.max(0, (LEGACY_REAL_MINUTES[skill] ?? 0) * 60 - draft.seconds)
      : draft.seconds;
  });
  // Vào lại bài Speaking đã hết giờ: hiện hộp hết giờ ngay, không xin micro nữa.
  const [dialog, setDialog] = useState<ConfirmationKind | "start" | "">(() =>
    !draft && !resumeId
      ? "start"
      : // Đang chờ máy chủ: chưa kết luận hết giờ, sẽ quyết định khi có gốc thời gian.
        !serverAttemptId &&
          epoched &&
          (options?.limitMinutes ?? 0) > 0 &&
          initialElapsed >= (options?.limitMinutes ?? 0) * 60
        ? "expired"
        : "",
  );
  const snapshot = useRef<Snapshot>({ state: draft?.state, model: null });
  // Speaking/Writing đã Hoàn thành/Lưu nhưng chưa chốt được trên máy chủ: mở lại đề thì sang trang xác nhận.
  const redirectDone = epoched && !!draft?.finished;
  const finishedInfo = useRef<FinishedInfo | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  useEffect(() => {
    if (redirectDone) navigate(doneUrl(examId, {}, skill, writingSkillId));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const real = options?.mode === "real";
  // Giới hạn do máy chủ quy định (từ deadlineAt) thắng mức đã chọn trong nháp.
  const limitSeconds = serverLimit ?? (options?.limitMinutes ?? 0) * 60;
  const limitMinutes = Math.ceil(limitSeconds / 60);
  // Speaking kiểm tra micro trước; đồng hồ chỉ chạy khi trang gọi onBegin.
  // Vào lại bài Speaking đã bắt đầu thì đồng hồ chạy ngay (kể cả lúc kiểm tra lại micro).
  // Reading/Listening chờ trang tải xong đề rồi mới chạy đồng hồ.
  const [begun, setBegun] = useState(
    skill === "Speaking" ? !!draft && speakingBegan(draft) : !objectiveSkill,
  );
  const timer = useAttemptTimer({
    active: !!options && begun && (clock === "none" || clock === "server" || clock === "draft"),
    limitSeconds,
    initialElapsed,
    epoch,
    onExpire: () => setDialog("expired"),
  });
  const elapsedRef = useRef(timer.elapsedSeconds);
  elapsedRef.current = timer.elapsedSeconds;
  const written = ["Writing", "Speaking"].includes(skill);
  useEffect(() => {
    void sweepAttemptStorage();
  }, [skill]);
  useEffect(() => {
    // Speaking và Writing không dùng hộp mất mạng: bài vẫn chạy và tự lưu khi có mạng lại.
    if (!options || epoched || serverObjective) return;
    function offline() {
      setDialog((current) => (current === "expired" ? current : "offline"));
    }
    function online() {
      setDialog((current) => (current === "offline" ? "" : current));
    }
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
    };
  }, [options, skill, epoched, serverObjective]);
  function exit() {
    if (serverObjective) {
      navigate("FullTests");
      return;
    }
    navigate(
      "ExamDetail" +
        (!serverObjective && query.has("examId")
          ? "?examId=" + encodeURIComponent(query.get("examId") || "")
          : ""),
    );
  }
  /** Xóa draft và bản ghi âm đã lưu trên máy của đề này (hoàn thành, hủy, hết hạn). */
  async function clearStored() {
    // Từ đây mọi đường ghi draft (autosave, pagehide, unmount) bị chặn.
    ended.current = true;
    window.clearTimeout(writeTimer.current);
    if (serverObjective) {
      const id = lrSession?.id ?? resumeId ?? snapshot.current.state?.lr?.id;
      if (id) clearLrLocalDrafts(userId, page, id);
      removeLocalDraft();
    } else {
      clearAttemptDraft(userId, page, examId, undefined, writingSkillId);
      if (skill === "Speaking") {
        await purgeRecordings(recordingPrefix(userId, examId));
        clearAttemptDraft(userId, page, examId);
      }
    }
  }
  function removeLocalDraft() {
    try {
      storage.removeItem(activeKey.current);
    } catch {
      // Trình duyệt có thể chặn truy cập kho nháp.
    }
  }
  function showLrResult(id: string) {
    if (ending.current) return;
    ending.current = true;
    void clearStored().then(() => navigate("ResultLR?attempt=" + encodeURIComponent(id)));
  }
  // Sau khi hoàn thành/hủy/lưu thoát: không ghi lại draft nữa (kể cả khi trang còn phát snapshot muộn).
  const ended = useRef(redirectDone);
  const ending = useRef(false);
  const lastWrite = useRef(0);
  const [savedAt, setSavedAt] = useState<number>();
  // Đã đăng xuất (tab này hoặc tab khác): dữ liệu local đã bị dọn, không ghi lại nữa.
  const loggedOut = useRef(false);
  useEffect(
    () =>
      onLogoutElsewhere((who) => {
        if (who === undefined || who === userId) loggedOut.current = true;
      }),
    [userId],
  );
  const writeTimer = useRef<number | undefined>(undefined);
  /** Ghi draft ngay bây giờ; ném lỗi nếu trình duyệt không lưu được. */
  function writeDraft(force = false) {
    if (!options) return;
    // Đã chốt/hủy: không ghi lại draft (chỉ lần ghi bản `finished` chủ động mới được vượt).
    if (ended.current && !force) return;
    // Phiên đã đổi/đang đăng xuất: không ghi bài của người dùng cũ xuống máy.
    if (loggedOut.current || isSigningOut() || getAuthUser()?.id !== userId)
      throw new Error("Phiên đăng nhập đã thay đổi");
    const now = Date.now();
    const epoch = epoched || serverObjective ? startEpoch.current : undefined;
    storage.setItem(
      activeKey.current,
      JSON.stringify({
        options,
        // Speaking: giây đã dùng tính tại đúng lúc lưu từ mốc tuyệt đối.
        seconds:
          epoch !== undefined
            ? Math.max(0, Math.floor((now - epoch) / 1000))
            : elapsedRef.current,
        state: snapshot.current.state,
        savedAt: now,
        ...(epoch !== undefined ? { startedAtEpoch: epoch } : {}),
        ...(finishedInfo.current ? { finished: finishedInfo.current } : {}),
      }),
    );
    lastWrite.current = now;
    if (objectiveSkill) setSavedAt(now);
  }
  const writeRef = useRef<() => void>(() => writeDraft());
  writeRef.current = () => writeDraft();
  /**
   * Speaking và Writing tự lưu draft mỗi khi vị trí/bản ghi/văn bản đổi và khi rời trang, để F5,
   * đóng tab hay trình duyệt sập đều vào lại được (Thi thật không lách được bằng F5).
   */
  function autosave(immediate = false) {
    if (ended.current) return;
    if (objectiveSkill) {
      // Chưa làm gì thì chưa tạo nháp, để vào lại vẫn được chọn chế độ.
      // Đã có nháp thì vẫn ghi khi người học xóa hết, để vào lại không hiện đáp án cũ.
      if (!serverObjective && !draft && !lastWrite.current && !hasProgress(snapshot.current.state)) return;
    } else if (
      !epoched ||
      startEpoch.current === undefined ||
      !(snapshot.current.state?.speaking || snapshot.current.state?.writing)
    )
      return;
    const wait = immediate
      ? 0
      : lastWrite.current + AUTOSAVE_MIN_MS - Date.now();
    const run = () => {
      window.clearTimeout(writeTimer.current);
      writeTimer.current = undefined;
      if (ended.current) return;
      try {
        writeRef.current();
      } catch {
        // Tự lưu im lặng; lỗi chỉ báo khi người học chủ động Lưu và thoát.
      }
    };
    if (wait <= 0) run();
    else if (writeTimer.current === undefined)
      writeTimer.current = window.setTimeout(run, wait);
  }
  const autosaveRef = useRef(autosave);
  autosaveRef.current = autosave;
  useEffect(() => {
    if ((!epoched && !objectiveSkill) || !options) return;
    const flushNow = () => autosaveRef.current(true);
    const hidden = () => {
      if (document.visibilityState === "hidden") flushNow();
    };
    window.addEventListener("pagehide", flushNow);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("pagehide", flushNow);
      document.removeEventListener("visibilitychange", hidden);
      // Rời trang bằng đường khác (liên kết): chốt lần cuối.
      flushNow();
      window.clearTimeout(writeTimer.current);
    };
  }, [skill, options]);
  // Vào lại bài Speaking đã có lượt trên máy chủ: hỏi máy chủ để lấy gốc thời gian.
  // Chưa hỏi được (mất mạng, lỗi) thì dùng mốc trong nháp, thử lại khi có mạng và áp mốc máy chủ khi hỏi được.
  useEffect(() => {
    if (!serverObjective || lrSession || (!options && !resumeId)) return;
    let live = true;
    setLrError("");
    async function prepare() {
      const lrSkill = skill === "Reading" ? "READING" : "LISTENING";
      const previous = snapshot.current.state;
      const id = resumeId ?? previous?.lr?.id;
      let ready: LrSession;
      if (id) {
        ready = await getLrSession(id);
      } else {
        const exam = previous?.lr ? undefined : await loadLrExam(examId!, lrSkill);
        const examSkillId = previous?.lr?.examSkillId ?? exam?.examSkillId;
        if (!examSkillId) throw new Error("Không tìm thấy phiên bản đề.");
        const selected = options!;
        const sections = exam
          ? visibleSections(exam.sections, selected.mode === "real", selected.parts).map(section => section.orderNo)
          : selected.parts.map(index => index + 1);
        if (!live) return;
        lrStartId.current ??= previous?.lr ? previous.submitId ?? crypto.randomUUID() : crypto.randomUUID();
        snapshot.current.state = {
          ...previous,
          submitId: lrStartId.current,
          lr: { examSkillId, synced: previous?.lr?.synced ?? {} },
        };
        try { writeDraft(true); } catch { /* Vẫn có thể bắt đầu khi trình duyệt chặn nháp. */ }
        ready = await startLrAttempt({
          clientAttemptId: lrStartId.current,
          examSkillId,
          mode: selected.mode === "real" ? "REAL" : "PRACTICE",
          sections,
          limitMinutes: selected.mode === "practice" ? selected.limitMinutes || null : null,
        });
        if (ready.status === "IN_PROGRESS") {
          ready = exam ? { ...ready, exam } : await getLrSession(ready.id);
        }
      }
      if (!live || loggedOut.current || getAuthUser()?.id !== userId) return;
      if (ready.skill !== lrSkill) throw new Error("Lượt làm thuộc kỹ năng khác.");
      if (ready.status === "COMPLETED") {
        showLrResult(ready.id);
        return;
      }
      if (ready.status === "ABANDONED") throw new Error("Lượt làm này đã bị hủy.");
      const exam = ready.exam;
      if (!exam) throw new Error("Không tải được đề của lượt làm.");
      const parts = exam.sections.flatMap((section, index) => ready.sections.includes(section.orderNo) ? [index] : []);
      const started = Date.parse(ready.startedAt);
      const seconds = ready.deadlineAt ? Math.round((Date.parse(ready.deadlineAt) - started) / 1000) : 0;
      const syncedEpoch = Date.now() - Math.max(0, Date.parse(ready.serverNow) - started);
      const rules: AttemptOptions = { mode: ready.mode === "REAL" ? "real" : "practice", parts, limitMinutes: seconds / 60 };

      const saved = snapshot.current.state;
      const initial = saved && (!saved.lr?.id || saved.lr.id === ready.id) ? saved : undefined;
      const stored = { ...initial, lr: { id: ready.id, examSkillId: ready.examSkillId, synced: initial?.lr?.synced ?? {} } };
      activeKey.current = draftKey(userId, page, "lr:" + ready.id, tabDraftId);
      try {
        storage.setItem(activeKey.current, JSON.stringify({
          options: rules, seconds: Math.floor((Date.now() - syncedEpoch) / 1000),
          state: stored, savedAt: Date.now(), startedAtEpoch: syncedEpoch,
        }));
        rememberLrLocalDraft(userId, page, ready.id, activeKey.current);
        if (!resumeId && key !== activeKey.current) storage.removeItem(key);
      } catch {
        // Kho nháp có thể bị chặn. Mã lượt vẫn nằm trên URL và máy chủ.
      }
      const params = new URLSearchParams({ examId: ready.examId, skillId: ready.examSkillId, attempt: ready.id });
      history.replaceState(history.state, "", "#" + page + "?" + params);
      startEpoch.current = syncedEpoch;
      setEpoch(syncedEpoch);
      setServerLimit(seconds);
      setOptions(rules);
      setLrInitial(stored);
      setLrSession(ready);
    }
    void prepare().catch((error: unknown) => {
      if (live) setLrError(error instanceof Error ? error.message : "Không mở được lượt làm.");
    });
    return () => { live = false; };
  }, [serverObjective, lrSession, options, resumeId, lrRetry]); // Lượt giữ nguyên trên cùng một URL.

  useEffect(() => {
    if (!serverAttemptId) return;
    let live = true;
    let inFlight = false;
    let retry: number | undefined;
    let giveUp: number | undefined;
    const draftLimit = (options?.limitMinutes ?? 0) * 60;
    const expiredAt = (from: number | undefined, limit: number) =>
      from !== undefined &&
      limit > 0 &&
      Math.floor((Date.now() - from) / 1000) >= limit;
    const stop = () => {
      window.clearTimeout(giveUp);
      window.clearInterval(retry);
      window.removeEventListener("online", check);
    };
    function fallback() {
      if (clockRef.current !== "checking" || retry !== undefined) return;
      setClock("draft");
      if (expiredAt(initialEpoch, draftLimit)) setDialog("expired");
      retry = window.setInterval(() => void check(), 10000);
      window.addEventListener("online", check);
    }
    async function check() {
      if (inFlight || ended.current || clockRef.current === "server") return;
      inFlight = true;
      let server: ServerAttemptTime;
      let offsetMs = 0;
      let detail: SkillAttemptDetail | undefined;
      try {
        const got = await getSkillAttemptTimed(serverAttemptId as string);
        detail = got.detail;
        server = {
          ok: true,
          status: got.detail.status,
          startedAt: got.detail.startedAt,
          deadlineAt: got.detail.deadlineAt,
          mode: got.detail.mode,
        };
        offsetMs = estimateOffsetMs({
          sentAt: got.timing.sentAt,
          receivedAt: got.timing.receivedAt,
          dateHeader: got.timing.date,
        });
      } catch (e) {
        server = { ok: false, httpStatus: errorStatus(e) };
      }
      inFlight = false;
      if (!live || ended.current) return;
      const result = resolveClock({
        server,
        draftEpoch: initialEpoch,
        now: Date.now(),
        offsetMs,
      });
      if (result.kind === "completed") {
        // Đã chốt ở thiết bị/tab khác: sang trang xác nhận và dọn nháp, bản ghi trên máy.
        stop();
        setClock("completed");
        const uploaded =
          skill === "Writing"
            ? (detail?.tasks ?? []).filter((t) => t.wordCount > 0).length
            : (detail?.recordings ?? []).filter((r) => r.status === "UPLOADED")
                .length;
        await clearStored();
        navigate(
          doneUrl(
            examId,
            {
              attempt: serverAttemptId as string,
              elapsed: String(detail?.elapsedSeconds ?? 0),
              answered: String(uploaded),
            },
            skill,
            writingSkillId,
          ),
        );
      } else if (result.kind === "gone") {
        // Lượt đã bị xóa/hủy: nháp này không còn dùng được, mở lại như bài mới.
        stop();
        setClock("gone");
        await clearStored();
        window.setTimeout(() => location.reload(), 2500);
      } else if (result.kind === "server") {
        stop();
        const first = clockRef.current === "checking";
        startEpoch.current = result.epoch;
        setEpoch(result.epoch);
        // Máy chủ giữ mode và giới hạn: bỏ giá trị trong nháp (sửa nháp không đổi được luật ghi âm).
        const rules = result.mode
          ? serverAttemptRules(
              result.mode,
              result.limitSeconds,
              skill === "Writing" ? WRITING_REAL_LIMIT_SECONDS : undefined,
            )
          : null;
        if (rules) {
          setServerLimit(rules.limitSeconds);
          setOptions((current) =>
            current ? applyServerRules(current, rules) : current,
          );
        } else if (result.limitSeconds !== null) setServerLimit(result.limitSeconds);
        setClock("server");
        // Lần đầu có gốc thời gian: hết giờ thì mở hộp hết giờ ngay, không xin micro.
        if (
          first &&
          expiredAt(result.epoch, rules ? rules.limitSeconds : (result.limitSeconds ?? draftLimit))
        )
          setDialog("expired");
      } else if (clockRef.current === "checking") {
        fallback();
      }
    }
    giveUp = window.setTimeout(fallback, 4000);
    void check();
    return () => {
      live = false;
      stop();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /** Chờ bản ghi đang lưu dở xong và chặn bản ghi mới, để dọn xong không còn bản ghi mồ côi. */
  async function sealRecordings() {
    try {
      await snapshot.current.flush?.({ seal: true });
    } catch {
      // Lưu bản ghi lỗi: vẫn dọn.
    }
  }
  async function finish() {
    if (!options || ending.current) return;
    ending.current = true;
    ended.current = true;
    setBusy(true);
    window.clearTimeout(writeTimer.current);
    await sealRecordings();
    const epoch = startEpoch.current;
    let elapsedSeconds =
      epoched && epoch !== undefined
        ? Math.max(0, Math.floor((Date.now() - epoch) / 1000))
        : timer.elapsedSeconds;
    if (limitSeconds > 0) elapsedSeconds = Math.min(elapsedSeconds, limitSeconds);
    elapsedSeconds = clampElapsed(elapsedSeconds);
    const result: AttemptResult = {
      elapsedSeconds,
      mode: options.mode,
      limitMinutes,
    };
    onFinish?.(result);
    if (serverObjective) {
      setSubmitError("");
      try {
        const submit = snapshot.current.submit;
        if (!submit) throw new Error("Đang mở lượt làm bài. Hãy thử lại.");
        const id = await submit({ elapsedSeconds, timedOut: dialog === "expired" });
        await clearStored();
        navigate("ResultLR?attempt=" + encodeURIComponent(id));
      } catch (error) {
        // Chưa nộp được: giữ nguyên bài và nháp để nộp lại.
        ending.current = false;
        ended.current = false;
        setBusy(false);
        if (!(error instanceof ApiError && error.code === "ATTEMPT_TIME_REMAINING")) {
          setSubmitError(
            dialog === "expired"
              ? "Chưa mở được kết quả. Hãy thử lại khi có kết nối."
              : (error instanceof Error ? error.message : "Không nộp được bài.") +
                " Bài làm vẫn được giữ trên máy.",
          );
        }
      }
      return;
    }
    if (epoched && snapshot.current.complete) {
      // Chỉ dọn bản ghi/văn bản và draft sau khi tải lên đủ và chốt thành công trên máy chủ.
      const reason = dialog === "expired" ? "TIME_UP" : "SUBMITTED";
      const outcome = await snapshot.current.complete({ elapsedSeconds, reason });
      if (outcome.status === "local") {
        // Đề mẫu: không có gì trên máy chủ, dọn máy rồi báo đây là bài làm thử.
        await clearStored();
        navigate(
          doneUrl(
            examId,
            {
              sample: "1",
              elapsed: String(elapsedSeconds),
              answered: String(outcome.answered),
            },
            skill,
            writingSkillId,
          ),
        );
      } else if (outcome.status === "completed") {
        await clearStored();
        navigate(
          doneUrl(
            examId,
            {
              attempt: outcome.serverId,
              elapsed: String(outcome.durationSeconds),
              answered: String(outcome.answered),
              ...(outcome.expiredIds.length
                ? { expired: outcome.expiredIds.join(",") }
                : {}),
            },
            skill,
            writingSkillId,
          ),
        );
      } else {
        // Giữ draft và bản ghi trên máy; trang xác nhận tiếp tục tải lên và chốt ở nền.
        finishedInfo.current = {
          elapsedSeconds,
          reason,
          answered: outcome.answered,
          finishedAt: Date.now(),
          ...(outcome.serverId ? { serverAttemptId: outcome.serverId } : {}),
        };
        try {
          writeDraft(true);
        } catch {
          // Không ghi được draft: bản ghi vẫn còn trong IndexedDB/bộ nhớ của phiên này.
        }
        navigate(doneUrl(examId, { elapsed: String(elapsedSeconds) }, skill, writingSkillId));
      }
      return;
    }
    await clearStored();
    navigate(
      written
        ? "MyWS"
        : "ResultLR?skill=" +
            skill.toLowerCase() +
            "&mode=" +
            options.mode +
            "&elapsed=" +
            result.elapsedSeconds,
    );
  }
  async function discard() {
    if (ending.current) return;
    ending.current = true;
    ended.current = true;
    window.clearTimeout(writeTimer.current);
    await sealRecordings();
    // "Không lưu": hủy lượt Writing/Speaking rồi dọn dữ liệu trên máy.
    try {
      await snapshot.current.cancel?.();
    } catch {
      // Không chặn người học thoát.
    }
    await clearStored();
    exit();
  }
  const saving = useRef(false);
  async function save() {
    if (!options || saving.current) return;
    saving.current = true;
    try {
      // Chờ bản ghi âm đang lưu dở (IndexedDB) xong rồi mới chốt draft.
      try {
        await snapshot.current.flush?.();
      } catch {
        // Lưu bản ghi lỗi: draft vẫn ghi; câu thiếu bản ghi sẽ được làm lại khi vào lại.
      }
      if (ended.current) return;
      writeDraft(true);
      ended.current = true;
      window.clearTimeout(writeTimer.current);
      exit();
    } catch {
      setDialog("saveError");
    } finally {
      saving.current = false;
    }
  }
  useEffect(() => {
    if (!lrSession || dialog !== "expired") return;
    const retry = () => { void finish(); };
    retry();
    const timer = window.setInterval(() => {
      if (navigator.onLine && document.visibilityState === "visible") retry();
    }, 3000);
    window.addEventListener("online", retry);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", retry);
    };
  }, [lrSession, dialog]); // finish đọc snapshot mới nhất khi đồng hồ hết giờ.

  if (redirectDone) return null;
  if (clock === "checking" || clock === "completed" || clock === "gone")
    return (
      <div
        role="status"
        className="attempt-sans [padding:40px_32px] text-center [color:var(--attempt-text-706473)]"
      >
        {clock === "gone"
          ? "Bài làm này không còn trên máy chủ (đã hủy hoặc bị xóa). Đang mở lại như bài mới…"
          : clock === "completed"
            ? "Bài làm này đã được hoàn thành ở nơi khác. Đang chuyển sang trang xác nhận…"
            : "Đang đối chiếu giờ làm bài với máy chủ…"}
      </div>
    );
  return (
    <>
      {clock === "draft" && (
        <div
          role="status"
          className="fixed z-50 [bottom:12px] [left:50%] [transform:translateX(-50%)] [max-width:560px] [padding:10px_14px] rounded-xl [background:var(--attempt-bg-fbdcd3)] [color:var(--attempt-text-9d301e)] [font-size:13px]"
        >
          {
            "Chưa đối chiếu được giờ làm bài với máy chủ nên đồng hồ đang tính theo dữ liệu trên máy này. Khi có kết nối, giờ sẽ được cập nhật theo máy chủ và có thể thay đổi vài giây."
          }
        </div>
      )}
      {serverObjective && !lrSession && (options || resumeId) && (
        <div role={lrError ? "alert" : "status"} className="attempt-sans p-8 text-center">
          <p>{lrError || "Đang mở lượt làm bài…"}</p>
          {lrError && (
            <div className="mt-4 flex justify-center gap-3">
              <button type="button" className="dialog-btn secondary" onClick={exit}>Thoát</button>
              <button type="button" className="dialog-btn primary" onClick={() => setLrRetry(value => value + 1)}>Thử lại</button>
            </div>
          )}
        </div>
      )}
      {options && (!serverObjective || lrSession) && (
        <Screen
          onSnapshot={(value) => {
            const changed = value.state?.ans !== snapshot.current.state?.ans;
            snapshot.current = value;
            autosave(serverObjective && changed);
          }}
          initialState={serverObjective ? lrInitial : draft?.state}
          examId={examId}
          examSkillId={writingSkillId}
          lrSession={lrSession}
          onLrCompleted={showLrResult}
          savedAt={savedAt}
          timeText={timer.timeText}
          timeWarn={timer.timeWarn}
          countdown={timer.countdown}
          timeExpired={dialog === "expired"}
          limitMinutes={limitMinutes}
          onBegin={() => {
            if (epoched && startEpoch.current === undefined) {
              // Draft Writing cũ (chưa có mốc): đổi sang tính mốc từ số giây đã dùng, không mất giờ đã làm.
              startEpoch.current =
                skill === "Writing"
                  ? Date.now() - initialElapsed * 1000
                  : Date.now();
              if (skill === "Writing") setEpoch(startEpoch.current);
            }
            setBegun(true);
            autosave();
          }}
          task={(options.parts[0] ?? 0) + 1}
          selectedParts={options.parts}
          cheDo={
            skill === "Speaking"
              ? real
                ? "Bài thi đầy đủ"
                : "Luyện tập"
              : options.mode
          }
          onExit={() => setDialog("exit")}
          onSubmit={() => setDialog("submit")}
        />
      )}
      {dialog === "start" && (
        <Popup title="Bắt đầu làm bài" onCancel={exit}>
          <StartTestDialog
            serverObjective={serverObjective}
            skill={
              page === "ReadingTest"
                ? "reading"
                : page === "ListeningTest"
                  ? "listening"
                  : page === "WritingTest"
                    ? "writing"
                    : "speaking"
            }
            title={skill}
            section={query.get("section")}
            onClose={exit}
            onStart={(mode: AttemptMode, parts: number[], limit: number) => {
              setOptions({ mode, parts, limitMinutes: limit });
              // Writing bắt đầu tính giờ ngay khi chọn xong (Speaking chờ kiểm tra micro, báo qua onBegin).
              if (skill === "Writing") {
                startEpoch.current = Date.now();
                setEpoch(startEpoch.current);
              }
              setDialog("");
            }}
          />
        </Popup>
      )}
      {options && dialog && dialog !== "start" && (!serverObjective || lrSession) && (
        <Popup
          labelledBy="attempt-confirm-title"
          title={skill}
          onCancel={dialog === "expired" ? undefined : () => setDialog("")}
        >
          <AttemptConfirmation
            kind={dialog}
            serverObjective={!!lrSession}
            skill={skill}
            real={real}
            busy={busy}
            error={submitError}
            memoryOnly={
              snapshot.current.persistent
                ? !snapshot.current.persistent()
                : false
            }
            model={dialog === "submit" ? snapshot.current.model : null}
            back={() => setDialog("")}
            save={save}
            finish={finish}
            discard={discard}
            jump={(n) => {
              setDialog("");
              requestAnimationFrame(()=>focusAttemptQuestion(n));
            }}
          />
        </Popup>
      )}
    </>
  );
}
