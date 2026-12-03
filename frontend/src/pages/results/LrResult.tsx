import { useEffect, useRef, useState } from "react";
import LearnerHeader from "../../components/navigation/LearnerHeader";
import PageLink from "../../components/navigation/PageLink";
import { getLrResult, type LrResultDto } from "../../lib/attempts/lr-api";

// Token theo ResultLR trên canvas; bố cục hai cột theo yêu cầu ngày 28/11/2026.
const card =
  "box-border [border:1.5px_solid_var(--attempt-line-d6d4d0)] [border-radius:22px] [background:var(--attempt-bg-ffffff)] [box-shadow:0_1px_2px_rgba(53,_38,_55,_0.04),_0_6px_16px_rgba(53,_38,_55,_0.07)]";
const button =
  "inline-flex items-center justify-center [height:42px] [padding:0_20px] rounded-full box-border font-semibold [font-size:14px] no-underline whitespace-nowrap";
const outline =
  " [border:1.5px_solid_var(--attempt-line-d6d4d0)] [background:var(--attempt-bg-ffffff)] [color:var(--attempt-text-352637)]";
const muted = "[color:var(--attempt-text-706473)]";
const rowLine = "[border-top:1px_solid_var(--attempt-line-e6e4e0)]";
/** Hai khung đối chiếu cuộn riêng trên màn rộng, xếp chồng trên màn hẹp. */
const pane = card + " flex min-w-0 flex-col overflow-hidden lg:h-[70vh]";
const paneTitle =
  "flex-none [padding:18px_24px_14px] [font-size:18px] font-semibold";

const TYPE_NAMES: Record<string, string> = {
  SENTENCE_COMP: "Sentence Completion",
  SHORT_ANSWER: "Short Answer",
  SUMMARY_COMP: "Summary Completion",
  NOTE_COMP: "Note Completion",
  SUMMARY_BOX: "Summary Completion (Box)",
  TABLE_COMP: "Table Completion",
  DIAGRAM_COMP: "Diagram / Map",
  MATCH_HEADING: "Matching Headings",
  MATCH_INFO: "Matching Information",
  MATCH_ENDING: "Matching Endings",
  MATCH_FEATURE: "Matching Features",
  MCQ_SINGLE: "Multiple Choice",
  MCQ_MULTI: "Multiple Choice (nhiều đáp án)",
  YNNG: "Yes/No/Not Given",
  TFNG: "True/False/Not Given",
};

const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

type Question = LrResultDto["questions"][number];

/** Tô các cụm từ khóa của câu trả lời trong một đoạn transcript. */
function markKeys(text: string, keys: string[]) {
  const wanted = keys.filter(Boolean);
  if (!wanted.length) return text;
  const pattern = new RegExp(
    "(" +
      wanted.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") +
      ")",
    "gi",
  );
  return text.split(pattern).map((part, i) =>
    i % 2 ? (
      <mark
        key={i}
        className="[background:#FCE8A6] [color:#352637] [padding:0_2px] [border-radius:3px]"
      >
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

/** Một đoạn được chọn từ cột đáp án: cuộn khung bài đọc/transcript tới đoạn đó và tô nền. */
type Focus = { n: number; para: number; tick: number };

function Transcript({
  section,
  transcript,
  questions,
  reading,
  focus,
}: {
  section: number;
  transcript?: LrResultDto["transcripts"][number];
  questions: Question[];
  reading: boolean;
  focus: Focus | null;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focus) return;
    const holder = box.current;
    const line = holder?.querySelector<HTMLElement>(`[data-para="${focus.para}"]`);
    if (!holder || !line) return;
    // Cuộn trong khung của đoạn, không kéo cả trang.
    const top =
      line.getBoundingClientRect().top -
      holder.getBoundingClientRect().top +
      holder.scrollTop -
      holder.clientHeight / 3;
    holder.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }, [focus]);
  return (
    <section
      aria-label={
        reading ? `Bài đọc Passage ${section}` : `Transcript Section ${section}`
      }
      className={pane}
    >
      <h2 className={"m-0 " + paneTitle}>
        {reading
          ? `Bài đọc · Passage ${section}${transcript?.title ? ` · ${transcript.title}` : ""}`
          : `Transcript · Section ${section}`}
      </h2>
      <div ref={box} className="min-h-0 flex-1 overflow-y-auto" tabIndex={0}>
        {!transcript?.lines.length && (
          <div
            className={`${rowLine} [padding:14px_24px] [font-size:14px] ${muted}`}
          >
            Đang cập nhật
          </div>
        )}
        {transcript?.lines.map((line, index) => {
          const hits = questions.flatMap((q) =>
            q.evidence
              .filter((e) => e.para === index)
              .map((e) => ({ n: q.from, keys: e.keys })),
          );
          return (
            <div
              key={index}
              data-para={index}
              className={`${rowLine} flex items-start [gap:14px] [padding:14px_24px] ${
                focus?.para === index ? "[background:var(--attempt-bg-f3f0ea)]" : ""
              }`}
            >
              <span
                className={`[flex:0_0_46px] tabular-nums [font-size:13px] [padding-top:2px] ${
                  reading ? "font-bold [font-size:15px]" : ""
                } ${muted}`}
              >
                {reading
                  ? (line.label ?? String.fromCharCode(65 + index))
                  : line.startSec === null
                    ? ""
                    : clock(Math.floor(line.startSec))}
              </span>
              <div className="min-w-0 flex-1 break-words [line-height:1.7]">
                {hits.map((h) => (
                  <span
                    key={h.n}
                    className="mr-2 inline-flex items-center h-6 [padding:0_8px] rounded-full [border:1.5px_solid_var(--attempt-line-d6d4d0)] [font-size:12px] font-bold whitespace-nowrap"
                  >
                    Câu {h.n}
                  </span>
                ))}
                {markKeys(
                  line.text,
                  hits.flatMap((h) => h.keys),
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Lời giải: in đậm tiêu đề, rút gọn 2 dòng nếu dài và mở rộng khi nhấp. */
function Explanation({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 140;
  return (
    <div className="[font-size:13px]">
      <b>Lời giải:</b>{" "}
      <span
        className={!open && long ? "line-clamp-2" : ""}
        style={!open && long ? { display: "-webkit-box" } : undefined}
      >
        {text || "Đang cập nhật"}
      </span>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(!open);
          }}
          className="mt-0.5 cursor-pointer border-0 bg-transparent p-0 [font-size:13px] font-semibold [color:var(--attempt-text-2963cc)]"
        >
          {open ? "Thu gọn" : "Xem thêm"}
        </button>
      )}
    </div>
  );
}

function Answers({
  questions,
  reading,
  onFocus,
  focused,
}: {
  questions: Question[];
  reading: boolean;
  onFocus: (question: Question) => void;
  focused: number | null;
}) {
  return (
    <section aria-label="Đáp án từng câu" className={pane}>
      <h2 className={"m-0 " + paneTitle}>Đáp án từng câu</h2>
      <div className="min-h-0 flex-1 overflow-y-auto" tabIndex={0}>
        {questions.map((q) => {
          const wrong = q.correct.some((ok) => !ok);
          const right = q.correct.filter(Boolean).length;
          // Reading ghi rõ chữ cái đoạn; Listening đã đánh dấu ngay trong transcript.
          const where = reading
            ? q.evidence
                .map((e) => e.label ?? String.fromCharCode(65 + e.para))
                .join(", ")
            : "";
          const hasPara = q.evidence.length > 0;
          const keys = [...new Set(q.evidence.flatMap((e) => e.keys).filter(Boolean))];
          return (
            <div
              key={q.from}
              role={hasPara ? "button" : undefined}
              tabIndex={hasPara ? 0 : undefined}
              aria-label={
                hasPara
                  ? `Câu ${q.from}: xem đoạn chứa đáp án`
                  : undefined
              }
              onClick={() => hasPara && onFocus(q)}
              onKeyDown={(e) => {
                if (hasPara && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  onFocus(q);
                }
              }}
              className={`${rowLine} flex [gap:14px] [padding:16px_24px] ${
                hasPara ? "cursor-pointer" : ""
              } ${focused === q.from ? "[background:var(--attempt-bg-f3f0ea)]" : ""}`}
            >
              <span className="font-bold [min-width:28px]">
                {q.from === q.to ? q.from : `${q.from}–${q.to}`}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1 break-words">
                <div className="[font-size:14px]">
                  <b>Bạn chọn:</b>{" "}
                  {q.display.filter(Boolean).join(", ") || "Bỏ trống"}
                </div>
                {wrong && (
                  <div className="[font-size:13px]">
                    <b>Đáp án đúng:</b>{" "}
                    {q.accepted.join(q.from === q.to ? " / " : ", ") ||
                      "Đang cập nhật"}
                  </div>
                )}
                {where && (
                  <div className="[font-size:13px]">
                    <b>Đoạn chứa đáp án:</b> {where}
                  </div>
                )}
                {keys.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 [font-size:13px]">
                    <b>Từ khóa:</b>
                    {keys.map((key) => (
                      <mark
                        key={key}
                        className="inline-block max-w-full [background:#FCE8A6] [color:#352637] [padding:3px_12px] [border-radius:14px] [line-height:1.45] font-semibold break-words"
                      >
                        {key}
                      </mark>
                    ))}
                  </div>
                )}
                <Explanation text={q.notes.join(" ")} />
              </div>
              <span
                className={
                  "inline-flex self-start items-center [height:26px] [padding:0_10px] rounded-full [border:1.5px_solid_var(--attempt-line-d6d4d0)] [font-size:13px] font-semibold whitespace-nowrap " +
                  (wrong
                    ? "[background:var(--attempt-bg-fbdcd3)] [color:var(--attempt-text-c0412a)]"
                    : "[background:var(--attempt-bg-dcede2)] [color:var(--attempt-text-2e6a48)]")
                }
              >
                {q.correct.length > 1
                  ? `Đúng ${right}/${q.correct.length}`
                  : wrong
                    ? "Sai"
                    : "Đúng"}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Nền và chữ theo bảng màu chip kỹ năng của DESIGN, tự đổi theo chế độ tối. */
const tones = {
  sky: "[background:var(--attempt-bg-dde8fc)] [color:var(--attempt-text-2a55b8)]",
  mint: "[background:var(--attempt-bg-dcede2)] [color:var(--attempt-text-2e6a48)]",
  butter:
    "[background:var(--attempt-bg-fbedbf)] [color:var(--attempt-text-7a5a0e)]",
  lavender:
    "[background:var(--attempt-bg-e8e4fa)] [color:var(--attempt-text-5543b0)]",
  danger:
    "[background:var(--attempt-bg-fbdcd3)] [color:var(--attempt-text-9d301e)]",
};

/** Chênh lệch với lượt trước: Thi thật so band, Practice so tỷ lệ đúng. */
function improvement(result: LrResultDto) {
  const real = result.mode === "REAL";
  const now = real ? result.band : (100 * result.correct) / result.total;
  const before = real ? result.previous?.band : result.previous?.accuracy;
  if (now === null) return null;
  if (before === null || before === undefined)
    return {
      text: real ? "Bài thi thật đầu tiên" : "Lượt luyện đầu tiên",
      tone: "",
    };
  const delta = real
    ? Math.round((now - before) * 10) / 10
    : Math.round(now - before);
  const amount = real ? Math.abs(delta).toFixed(1) : `${Math.abs(delta)}%`;
  const since = real ? "so với bài thi trước" : "so với lượt luyện trước";
  if (!delta)
    return { text: `Bằng ${real ? "bài thi" : "lượt luyện"} trước`, tone: "" };
  return delta > 0
    ? { text: `▲ +${amount} ${since}`, tone: tones.mint }
    : { text: `▼ −${amount} ${since}`, tone: tones.danger };
}

/** Một bảng: hàng trên là các chỉ số, hàng dưới là kết quả theo dạng câu hỏi chia hai cột. */
function Summary({ result }: { result: LrResultDto }) {
  const reading = result.skill === "READING";
  const real = result.mode === "REAL";
  const unit = reading ? "Passage" : "Section";
  const change = improvement(result);
  const percent = Math.round((100 * result.correct) / result.total);
  const stats: {
    label: string;
    value: string;
    sub?: string;
    tone: string;
    change?: boolean;
  }[] = [
    ...(real
      ? [
          {
            label: "Band",
            value: result.band === null ? "—" : result.band.toFixed(1),
            sub:
              result.band === null
                ? "Chưa có thang band cho đề này"
                : undefined,
            tone: tones.sky,
            change: true,
          },
        ]
      : []),
    {
      label: "Đúng",
      value: `${result.correct}/${result.total}`,
      sub: `${percent}%`,
      tone: tones.mint,
      change: !real,
    },
    {
      label: "Thời gian",
      value: clock(result.durationSeconds ?? 0),
      sub: real ? "Thi thật" : "đồng hồ đếm lên",
      tone: tones.butter,
    },
    {
      label: "Phần đã làm",
      value: real
        ? "Full Test"
        : result.sections.map((n) => `${unit} ${n}`).join(", "),
      sub: `${result.total} câu`,
      tone: tones.lavender,
    },
  ];

  const byType = new Map<string, { right: number; all: number }>();
  for (const q of result.questions) {
    const row = byType.get(q.type) ?? { right: 0, all: 0 };
    row.right += q.correct.filter(Boolean).length;
    row.all += q.correct.length;
    byType.set(q.type, row);
  }

  return (
    <div className={card + " overflow-hidden"}>
      <div className="flex flex-wrap gap-3 p-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={
              "box-border min-w-[160px] flex-1 rounded-[16px] px-5 py-4 " +
              stat.tone
            }
          >
            <div className="[font-size:13px] font-semibold">{stat.label}</div>
            <div
              className={
                "font-bold [line-height:1.25] tabular-nums " +
                (stat.value.length > 12
                  ? "[font-size:18px] py-1"
                  : "[font-size:28px]")
              }
            >
              {stat.value}
            </div>
            {stat.sub && <div className="[font-size:13px]">{stat.sub}</div>}
            {stat.change && change && (
              <div
                className={
                  "mt-1.5 inline-block rounded-full px-2.5 py-0.5 [font-size:12px] font-bold " +
                  (change.tone
                    ? change.tone + " [box-shadow:0_0_0_1.5px_currentColor]"
                    : "[background:var(--attempt-bg-ffffff)] [color:var(--attempt-text-706473)]")
                }
              >
                {change.text}
              </div>
            )}
          </div>
        ))}
      </div>
      <div
        className={rowLine + " flex flex-col gap-3 [padding:18px_24px_22px]"}
      >
        <div className="[font-size:18px] font-semibold">Theo dạng câu hỏi</div>
        <div className="grid grid-cols-1 gap-x-10 gap-y-3 md:grid-cols-2">
          {[...byType].map(([type, row]) => {
            const share = row.right / row.all;
            const bar =
              share >= 0.7 ? "2e6a48" : share >= 0.4 ? "7a5a0e" : "9d301e";
            return (
              <div
                key={type}
                className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1"
              >
                <div className="[width:190px] [font-size:14px]">
                  {TYPE_NAMES[type] ?? type}
                </div>
                <div className="h-2 min-w-[80px] flex-1 overflow-hidden [border-radius:4px] [background:var(--attempt-bg-f3f0ea)]">
                  <div
                    className="h-full"
                    style={{
                      width: `${100 * share}%`,
                      background: `var(--attempt-text-${bar})`,
                    }}
                  />
                </div>
                <span className="w-11 text-right [font-size:14px] font-semibold tabular-nums">
                  {row.right}/{row.all}
                </span>
              </div>
            );
          })}
        </div>
        <PageLink
          page={reading ? "PracticeReading" : "PracticeListening"}
          className={button + outline + " mt-1 self-end"}
        >
          Luyện thêm dạng yếu
        </PageLink>
      </div>
    </div>
  );
}

/** Đối chiếu theo section: Listening có transcript bên trái, đáp án bên phải. */
function Review({ result }: { result: LrResultDto }) {
  const reading = result.skill === "READING";
  const [picked, setPicked] = useState(result.sections[0]);
  const section = result.sections.includes(picked)
    ? picked
    : result.sections[0];
  const unit = reading ? "Passage" : "Section";
  const questions = result.questions.filter((q) => q.section === section);
  const [focus, setFocus] = useState<Focus | null>(null);

  return (
    <div className="flex flex-col gap-4">
      {result.sections.length > 1 && (
        <div
          role="group"
          aria-label={`Chọn ${unit}`}
          className="flex flex-wrap gap-2"
        >
          {result.sections.map((n) => {
            const mine = result.questions
              .filter((q) => q.section === n)
              .flatMap((q) => q.correct);
            return (
              <button
                key={n}
                type="button"
                aria-pressed={n === section}
                onClick={() => setPicked(n)}
                className={
                  button +
                  " cursor-pointer gap-2 " +
                  (n === section
                    ? "[border:1.5px_solid_var(--attempt-line-352637)] [background:var(--attempt-bg-352637)] [color:var(--attempt-text-on-352637)]"
                    : outline)
                }
              >
                {unit} {n}
                <span className="tabular-nums font-medium">
                  {mine.filter(Boolean).length}/{mine.length}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {/* key: đổi section thì cả hai khung cuộn về đầu. */}
      <div
        key={section}
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2"
      >
        <Transcript
          section={section}
          transcript={result.transcripts.find((t) => t.section === section)}
          questions={questions}
          reading={reading}
          focus={focus}
        />
        <Answers
          questions={questions}
          reading={reading}
          focused={focus?.n ?? null}
          onFocus={(q) =>
            setFocus({ n: q.from, para: q.evidence[0].para, tick: Date.now() })
          }
        />
      </div>
    </div>
  );
}

export default function LrResult({ attemptId }: { attemptId: string }) {
  const [result, setResult] = useState<LrResultDto>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let live = true;
    setError("");
    getLrResult(attemptId)
      .then((value) => live && setResult(value))
      .catch(
        (e: unknown) =>
          live &&
          setError(e instanceof Error ? e.message : "Không tải được kết quả."),
      );
    return () => {
      live = false;
    };
  }, [attemptId, retry]);

  const page = (children: React.ReactNode) => (
    <div className="attempt-sans [color:var(--attempt-text-352637)] [background:var(--attempt-bg-fcfbf7)] [font-size:15px] [line-height:1.6] min-h-screen">
      <LearnerHeader />
      <main className="box-border [max-width:1320px] [margin:0_auto] [padding:36px_24px_56px] flex flex-col gap-6">
        {children}
      </main>
    </div>
  );

  if (!result)
    return page(
      <div
        role={error ? "alert" : "status"}
        className="flex flex-col items-start gap-3"
      >
        {error || "Đang tải kết quả…"}
        {error && (
          <button
            type="button"
            className={button + outline + " cursor-pointer"}
            onClick={() => setRetry(retry + 1)}
          >
            Thử lại
          </button>
        )}
      </div>,
    );

  const reading = result.skill === "READING";
  const name = reading ? "Reading" : "Listening";

  return page(
    <>
      <div className={"[font-size:13px] " + muted}>
        Kết quả / {result.setName} · {result.title} / {name}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 [font-size:28px] [line-height:1.25] attempt-sans [letter-spacing:-0.015em]">
            Kết quả {name}
          </h1>
          <div className={"mt-1 " + muted}>
            Nộp lúc{" "}
            {new Date(result.completedAt).toLocaleString("vi-VN", {
              timeZone: "Asia/Ho_Chi_Minh",
            })}
            {result.mode === "REAL" ? "" : " · Practice không tính band"}
          </div>
        </div>
        <div className="flex [gap:10px]">
          <PageLink
            page={reading ? "ReadingTest" : "ListeningTest"}
            query={"examId=" + encodeURIComponent(result.examId)}
            className={button + outline}
          >
            Làm lại
          </PageLink>
          <PageLink
            page="PracticeHistory"
            className={
              button + " [background:var(--attempt-bg-352637)] [color:#FFFFFF]"
            }
          >
            Về lịch sử
          </PageLink>
        </div>
      </div>
      <Summary result={result} />
      <Review result={result} />
    </>,
  );
}
