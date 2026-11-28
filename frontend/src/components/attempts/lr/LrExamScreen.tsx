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
import { loadLrExam, submitLrAttempt } from "../../../lib/attempts/lr-api";
import QuestionGroups, { type AnswerApi } from "./QuestionGroups";
import ReadingPassage from "./ReadingPassage";
import HighlightPanel from "./HighlightPanel";
import ListeningPlayer from "./ListeningPlayer";

/** Tải đề theo examId trên URL; không có examId thì dùng đề mẫu. */
export default function LrExamScreen({
  skill,
  sample,
  ...props
}: ScreenProps & { skill: LrSkill; sample: LrExam }) {
  const [exam, setExam] = useState<LrExam>();
  const [failed, setFailed] = useState("");
  const [attempt, setAttempt] = useState(0);
  const begin = useRef(props.onBegin);
  begin.current = props.onBegin;

  useEffect(() => {
    let live = true;
    const examId = new URLSearchParams(location.hash.split("?")[1]).get(
      "examId",
    );
    setFailed("");
    (examId ? loadLrExam(examId, skill) : Promise.resolve(sample))
      .then((loaded) => {
        if (!live) return;
        setExam(loaded);
        // Đồng hồ chỉ chạy khi đề đã hiện.
        begin.current?.();
      })
      .catch((error: unknown) => {
        if (live)
          setFailed(
            error instanceof Error ? error.message : "Không tải được đề.",
          );
      });
    return () => {
      live = false;
    };
  }, [skill, sample, attempt]);

  if (!exam)
    return (
      <div className="attempt-screen attempt-sans lr-screen items-center justify-center gap-4 p-8 text-center">
        <div role={failed ? "alert" : "status"}>{failed || "Đang tải đề…"}</div>
        {failed && (
          <div className="flex gap-3">
            <button
              type="button"
              className="lr-field cursor-pointer font-semibold"
              onClick={props.onExit}
            >
              Thoát
            </button>
            <button
              type="button"
              className="lr-field cursor-pointer font-semibold"
              onClick={() => setAttempt(attempt + 1)}
            >
              Thử lại
            </button>
          </div>
        )}
      </div>
    );
  return <Workspace {...props} skill={skill} exam={exam} />;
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
  const [state, setState] = useState<AttemptState>(() => ({
    ...props.initialState,
    submitId: props.initialState?.submitId ?? crypto.randomUUID(),
  }));
  const patch = useCallback(
    (next: Partial<AttemptState>) => setState((s) => ({ ...s, ...next })),
    [],
  );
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
      // Đề mẫu không có trên máy chủ nên không có gì để chấm.
      submit: exam.examSkillId
        ? async ({ elapsedSeconds }) =>
            (
              await submitLrAttempt({
                clientAttemptId: state.submitId!,
                examSkillId: exam.examSkillId,
                mode: real ? "REAL" : "PRACTICE",
                sections: sections.map((s) => s.orderNo),
                answers: state.ans ?? {},
                elapsedSeconds,
              })
            ).id
        : undefined,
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
  }, [state, sections, exam, real, skill]);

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
    setAnswers: (ans) => patch({ ans }),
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
          savedAt={props.savedAt}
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
