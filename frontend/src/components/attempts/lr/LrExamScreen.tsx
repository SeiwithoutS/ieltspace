import { useCallback, useEffect, useRef, useState } from "react";
import "./lr.css";
import TestTopbar from "../TestTopbar";
import TestProgressBar from "../TestProgressBar";
import { attemptAppearance } from "../appearance";
import { focusAttemptQuestion, SHOW_QUESTION_EVENT } from "../focus-question";
import type { AttemptState, PassageHighlight, ScreenProps } from "../types";
import {
  sectionNumbers,
  visibleSections,
  type LrExam,
  type LrSkill,
} from "../../../lib/attempts/lr-exam";
import { completeLrAttempt, saveLrAnswers, type LrAnswers, type LrChanges, type LrSession } from "../../../lib/attempts/lr-api";
import { lrAnswerChanges, mergeLrReply, restoreLrAnswers } from "../../../lib/attempts/lr-answer-sync";
import QuestionGroups, { type AnswerApi } from "./QuestionGroups";
import ReadingPassage from "./ReadingPassage";
import HighlightPanel from "./HighlightPanel";
import ListeningPlayer from "./ListeningPlayer";

export default function LrExamScreen({
  skill,
  sample,
  ...props
}: ScreenProps & { skill: LrSkill; sample: LrExam }) {
  const exam = props.lrSession?.exam ?? sample;
  const begin = useRef(props.onBegin);
  begin.current = props.onBegin;
  useEffect(() => { begin.current?.(); }, []);
  return <Workspace {...props} skill={skill} exam={exam} />;
}

function conflictMessage(conflicts: number[]) {
  return conflicts.length
    ? "Câu " + [...new Set(conflicts)].join(", ") + " đã được lưu ở tab hoặc thiết bị khác. Hãy kiểm tra lại đáp án."
    : "";
}

function useOffline() {
  const [offline, setOffline] = useState(() => !navigator.onLine);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return offline;
}

function Workspace({
  skill,
  exam,
  ...props
}: ScreenProps & { skill: LrSkill; exam: LrExam }) {
  const reading = skill === "READING";
  const real = props.cheDo !== "practice";
  const session = props.lrSession;
  const [restored] = useState(() => session
    ? restoreLrAnswers(props.initialState?.lr?.synced ?? {}, props.initialState?.ans ?? {}, session.answers)
    : undefined);
  const [state, setState] = useState<AttemptState>(() => ({
    ...props.initialState,
    ...(session && restored ? {
      ans: restored.answers,
      lr: { id: session.id, examSkillId: session.examSkillId, synced: session.answers },
    } : {}),
  }));
  const stateRef = useRef(state);
  const patch = useCallback((next: Partial<AttemptState>) => {
    stateRef.current = { ...stateRef.current, ...next };
    setState(stateRef.current);
  }, []);
  const [saveIssue, setSaveIssue] = useState(() => conflictMessage(restored?.conflicts ?? []));
  const [serverSavedAt, setServerSavedAt] = useState<number>();
  const saving = useRef<Promise<LrSession | undefined>>();
  const unconfirmed = useRef<{ sent: LrAnswers; changes: LrChanges }>();
  const settled = useRef(false);
  const completed = useRef(props.onLrCompleted);
  completed.current = props.onLrCompleted;
  const sync = useCallback((observe = false, keepalive = false) => {
    if (!session || settled.current) return Promise.resolve(undefined);
    if (saving.current) return saving.current;
    const sent = stateRef.current.ans ?? {};
    const changes = lrAnswerChanges(stateRef.current.lr?.synced ?? {}, sent);
    const request = unconfirmed.current ?? { sent, changes };
    if (!observe && !Object.keys(request.changes).length) return Promise.resolve(undefined);
    unconfirmed.current = request;
    saving.current = saveLrAnswers(session.id, request.changes, keepalive).then(reply => {
      unconfirmed.current = undefined;
      if (reply.status === "COMPLETED") {
        settled.current = true;
        completed.current?.(reply.id);
      } else if (reply.status === "ABANDONED") {
        settled.current = true;
        setSaveIssue("Lượt làm này đã bị hủy ở tab khác.");
      } else {
        patch({
          ans: mergeLrReply(request.sent, stateRef.current.ans ?? {}, reply.answers),
          lr: { id: session.id, examSkillId: session.examSkillId, synced: reply.answers },
        });
        if (reply.conflicts.length) setSaveIssue(conflictMessage(reply.conflicts));
        if (Object.keys(request.changes).length) setServerSavedAt(Date.now());
      }
      return reply;
    }).finally(() => { saving.current = undefined; });
    return saving.current;
  }, [session, patch]);

  const [sections] = useState(() =>
    visibleSections(exam.sections, real, props.selectedParts),
  );
  const [view, setView] = useState(() =>
    Math.max(
      0,
      sections.findIndex((s) =>
        sectionNumbers(s).includes(props.initialState?.current ?? -1),
      ),
    ),
  );
  const [color, setColor] = useState("vang");
  const [activeNote, setActiveNote] = useState<string | null>(null);
  const offline = useOffline();
  // Canvas: Reading 100%, Listening 90%.
  const { fontPct, fs, dark, accent } = attemptAppearance(
    { ...props, coChu: props.coChu ?? (reading ? 100 : 90) },
    state,
  );

  const section = sections[view] ?? sections[0];
  const answers = state.ans ?? {};
  const flags = state.flag ?? [];
  const highlights = state.highlights ?? [];
  const current =
    state.current && sectionNumbers(section).includes(state.current)
      ? state.current
      : sectionNumbers(section)[0];

  const publish = useRef(props.onSnapshot);
  publish.current = props.onSnapshot;
  useEffect(() => {
    publish.current?.({
      state,
      submit: session ? async ({ timedOut = false }) => {
        if (timedOut) {
          const reply = await completeLrAttempt(session.id, true);
          if (reply.status !== "COMPLETED") throw new Error("Lượt làm này đã bị hủy.");
          settled.current = true;
          return reply.id;
        }
        const first = await sync();
        if (first?.status === "COMPLETED") return session.id;
        const latest = await sync();
        if (latest?.status === "COMPLETED") return session.id;
        const conflicts = [...(first?.conflicts ?? []), ...(latest?.conflicts ?? [])];
        if (conflicts.length) throw new Error(conflictMessage(conflicts));
        const reply = await completeLrAttempt(session.id, false);
        if (reply.status !== "COMPLETED") throw new Error("Lượt làm này đã bị hủy.");
        settled.current = true;
        return reply.id;
      } : undefined,
      flush: session ? async () => {
        await sync();
        await sync();
      } : undefined,
      model: {
        scope: sections
          .map(
            (s) =>
              `${skill === "READING" ? "Passage" : "Section"} ${s.orderNo}`,
          )
          .join(", "),
        questions: sections.flatMap(sectionNumbers).map((n) => ({
          n,
          flagged: !!state.flag?.includes(n),
          value: state.ans?.[n] ?? "",
        })),
      },
    });
  }, [state, sections, skill, session, sync]);
  useEffect(() => {
    if (!session) return;
    const save = () => { void sync().catch(() => undefined); };
    const observe = () => { void sync(true).catch(() => undefined); };
    const hide = () => {
      if (document.visibilityState === "hidden") void sync(false, true).catch(() => undefined);
      else observe();
    };
    const leave = () => { void sync(false, true).catch(() => undefined); };
    save();
    const timer = window.setInterval(save, 3000);
    const refresh = window.setInterval(() => {
      if (document.visibilityState === "visible") observe();
    }, 15000);
    window.addEventListener("online", observe);
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(refresh);
      window.removeEventListener("online", observe);
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [session, sync]);
  useEffect(() => { void sync().catch(() => undefined); }, [view, sync]);

  /** Chuyển tới section chứa câu rồi đưa con trỏ vào câu đó. */
  const show = useCallback(
    (n: number) => {
      const target = sections.findIndex((s) => sectionNumbers(s).includes(n));
      if (target < 0) return;
      setView(target);
      patch({ current: n });
      requestAnimationFrame(() => focusAttemptQuestion(n, false));
    },
    [sections, patch],
  );
  useEffect(() => {
    const listen = (event: Event) =>
      show((event as CustomEvent<number>).detail);
    window.addEventListener(SHOW_QUESTION_EVENT, listen);
    return () => window.removeEventListener(SHOW_QUESTION_EVENT, listen);
  }, [show]);

  const api: AnswerApi = {
    answers,
    flags,
    fontSize: fs,
    setAnswers: (ans) => {
      if (props.timeExpired || settled.current) return;
      setSaveIssue("");
      patch({ ans });
    },
    toggleFlag: (n) =>
      patch({
        flag: flags.includes(n) ? flags.filter((x) => x !== n) : [...flags, n],
      }),
    focus: (n) => patch({ current: n }),
  };

  // Cột Highlight và thanh chia đôi của Reading.
  const panelOpen = reading && !!state.panelOpen;
  const split = state.split ?? 50;
  const asideWidth = panelOpen ? 340 : 0;
  const dragging = useRef(false);
  const clamp = (v: number) => Math.max(30, Math.min(70, v));
  const setHighlights = (next: PassageHighlight[]) =>
    patch({ highlights: next });
  function openNote(id: string) {
    setActiveNote(id);
    patch({ panelOpen: true });
    requestAnimationFrame(() => document.getElementById("note-" + id)?.focus());
  }
  function jumpTo(h: PassageHighlight) {
    setActiveNote(h.id);
    setView(
      Math.max(
        0,
        sections.findIndex((s) => s.orderNo === h.section),
      ),
    );
    requestAnimationFrame(() =>
      document
        .querySelector(`[data-highlight="${CSS.escape(h.id)}"]`)
        ?.scrollIntoView({ block: "center" }),
    );
  }

  const unit = reading ? "Passage" : "Section";
  const groups = sections.map((s) => {
    const numbers = sectionNumbers(s);
    return {
      label: `${unit} ${s.orderNo}`,
      from: numbers[0],
      to: numbers[numbers.length - 1],
      answered: numbers.filter((n) => answers[n]?.trim()),
      flagged: numbers.filter((n) => flags.includes(n)),
    };
  });
  const name = reading ? "Reading" : "Listening";
  const figures = reading ? [] : section.groups.filter((g) => g.imageUrl);

  return (
    <div className="attempt-screen attempt-sans lr-screen" data-dark={dark}>
      <div className="relative z-30">
        <TestTopbar
          onExit={props.onExit}
          onSubmit={props.onSubmit}
          skill={name.toLowerCase()}
          cheDo={real ? "real" : "practice"}
          title={
            `${name} · ${exam.setName} · ${exam.title}` +
            (real || sections.length > 1 ? "" : ` · ${unit} ${section.orderNo}`)
          }
          crumb={`Thư viện đề / ${exam.setName} / ${exam.title}`}
          timeText={props.timeText}
          timeWarn={props.timeWarn}
          countdown={props.countdown}
          savedAt={session ? serverSavedAt : props.savedAt}
          offline={offline}
          tool={state.congCu ?? "cursor"}
          setTool={(congCu) => patch({ congCu })}
          colorId={color}
          setColor={setColor}
          panelOpen={panelOpen}
          setPanelOpen={(open) => patch({ panelOpen: open })}
          hlCount={highlights.length}
          fontPct={fontPct}
          setFont={(value) => patch({ fontPct: value })}
          dark={dark}
          setDark={(value) => patch({ dark: value })}
          submitLabel="Nộp bài"
          accent={accent}
        />
      </div>
      {saveIssue && (
        <div role="status" className="bg-[var(--lr-note)] px-4 py-2 text-sm text-[var(--lr-sub)]">{saveIssue}</div>
      )}
      {!reading && (
        <ListeningPlayer
          sections={sections}
          real={real}
          viewing={view}
          saved={state.audio}
          onProgress={(audio) => patch({ audio })}
          volume={state.vol ?? 70}
          setVolume={(vol) => patch({ vol })}
          speed={state.speed ?? "1"}
          setSpeed={(speed) => patch({ speed })}
          stopped={props.timeExpired}
        />
      )}
      <div className="attempt-workspace flex items-stretch bg-[var(--lr-page)]">
        {reading ? (
          <>
            <div
              key={"passage-" + section.orderNo}
              className="box-border min-w-0 overflow-y-auto px-7 py-6"
              style={{
                flex: `0 0 calc((100% - ${asideWidth + 12}px) * ${split / 100})`,
              }}
            >
              <ReadingPassage
                section={section}
                fontSize={fs}
                dark={dark}
                tool={state.congCu ?? "cursor"}
                color={color}
                highlights={highlights}
                setHighlights={setHighlights}
                openNote={openNote}
              />
            </div>
            <div
              role="separator"
              className="lr-rsz box-border flex w-3 flex-[0_0_12px] cursor-col-resize touch-none items-center justify-center border-0 border-x-[1.5px] border-solid border-[var(--lr-line)] bg-[var(--lr-bg)]"
              aria-orientation="vertical"
              aria-label="Kéo để đổi độ rộng bài đọc và câu hỏi"
              aria-valuemin={30}
              aria-valuemax={70}
              aria-valuenow={Math.round(split)}
              tabIndex={0}
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                dragging.current = true;
              }}
              onPointerMove={(e) => {
                if (!dragging.current) return;
                const box =
                  e.currentTarget.parentElement!.getBoundingClientRect();
                const usable = box.width - asideWidth - 12;
                if (usable > 0)
                  patch({
                    split: clamp(((e.clientX - box.left - 6) / usable) * 100),
                  });
              }}
              onPointerUp={() => (dragging.current = false)}
              onPointerCancel={() => (dragging.current = false)}
              onKeyDown={(e) => {
                const next = {
                  ArrowLeft: split - 2,
                  ArrowRight: split + 2,
                  Home: 30,
                  End: 70,
                }[e.key];
                if (next === undefined) return;
                e.preventDefault();
                patch({ split: clamp(next) });
              }}
            >
              <span className="lr-grip h-9 w-1 rounded-sm bg-[var(--lr-muted)] opacity-60" />
            </div>
          </>
        ) : figures.length ? (
          <div
            key={"figure-" + section.orderNo}
            className="box-border flex min-w-0 flex-1 flex-col gap-3 overflow-auto border-0 border-r-[1.5px] border-solid border-[var(--lr-line)] px-6 py-8"
          >
            {figures.map((g) => (
              <div key={g.imageUrl} className="lr-card p-4">
                <img
                  src={g.imageUrl!}
                  alt={`Hình cho câu ${g.from}–${g.to}`}
                  className="block h-auto max-w-full"
                />
              </div>
            ))}
          </div>
        ) : null}
        <div
          key={"questions-" + section.orderNo}
          className={
            "box-border min-w-0 flex-1 overflow-y-auto " +
            (reading ? "px-7 py-6" : "px-6 pb-10 pt-8")
          }
        >
          <div
            className={
              "mx-auto flex flex-col " + (reading ? "gap-3.5" : "gap-4")
            }
            style={{
              maxWidth: reading ? undefined : figures.length ? 640 : 760,
            }}
          >
            <QuestionGroups section={section} api={api} skill={skill} />
            <div className="rounded-[10px] bg-[var(--lr-note)] px-3.5 py-3 text-sm text-[var(--lr-sub)]">
              Câu bỏ trống được tính là chưa đúng.
            </div>
          </div>
        </div>
        {panelOpen && (
          <HighlightPanel
            sections={sections}
            highlights={highlights}
            dark={dark}
            active={activeNote}
            pick={jumpTo}
            change={setHighlights}
            close={() => patch({ panelOpen: false })}
          />
        )}
      </div>
      <TestProgressBar
        groups={groups}
        current={current}
        dark={dark}
        accent={accent}
        setCurrent={show}
      />
    </div>
  );
}
