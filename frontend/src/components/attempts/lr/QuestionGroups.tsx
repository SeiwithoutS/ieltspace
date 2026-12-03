import React from "react";
import { ChoiceQuestionCard, ReviewFlag } from "../QuestionControls";
import {
  groupChoices,
  parseBody,
  parseInline,
  toggleMulti,
  type Inline,
  type LrGroup,
  type LrQuestion,
  type LrSection,
  type LrSkill,
} from "../../../lib/attempts/lr-exam";

export interface AnswerApi {
  answers: Record<number, string>;
  flags: number[];
  fontSize: number;
  setAnswers: (next: Record<number, string>) => void;
  toggleFlag: (n: number) => void;
  focus: (n: number) => void;
}

const JUDGE: Record<string, string[]> = {
  TFNG: ["TRUE", "FALSE", "NOT GIVEN"],
  YNNG: ["YES", "NO", "NOT GIVEN"],
};

function flagProps(api: AnswerApi, n: number) {
  const flagged = api.flags.includes(n);
  return {
    flagged,
    flagAria: (flagged ? "Bỏ cờ xem lại câu " : "Gắn cờ xem lại câu ") + n,
    toggleFlag: () => api.toggleFlag(n),
    flagBorder: flagged ? "var(--lr-flag-line)" : "var(--lr-line)",
    flagBg: flagged ? "var(--lr-flag-bg)" : "transparent",
    flagFg: flagged ? "var(--lr-flag-fg)" : "var(--lr-muted)",
    flagFill: flagged ? "currentColor" : "none",
  };
}

function optionStyle(checked: boolean) {
  return {
    styleClass:
      "flex items-center gap-3 rounded-[10px] px-3.5 py-[11px] cursor-pointer box-border",
    style: {
      border: "1.5px solid " + (checked ? "var(--lr-link)" : "var(--lr-opt)"),
      background: checked ? "var(--lr-sel)" : "var(--lr-card)",
      fontWeight: checked ? 600 : 400,
    },
  };
}

const setOne = (api: AnswerApi, n: number, value: string) => {
  const next = { ...api.answers };
  if (value) next[n] = value;
  else delete next[n];
  api.setAnswers(next);
};

/** Ô trả lời của một câu: chọn từ danh sách nếu có lựa chọn, không thì gõ chữ. */
function AnswerField({
  n,
  api,
  choices,
}: {
  n: number;
  api: AnswerApi;
  choices: { value: string; label: string }[];
}) {
  const common = {
    "aria-label": "Đáp án câu " + n,
    "data-attempt-question": n,
    value: api.answers[n] ?? "",
    onFocus: () => api.focus(n),
    style: { fontSize: api.fontSize },
  };
  return choices.length ? (
    <select
      {...common}
      className="lr-field min-w-[76px]"
      onChange={(e) => setOne(api, n, e.target.value)}
    >
      <option value="">Chọn</option>
      {choices.map((c) => (
        <option key={c.value} value={c.value}>
          {c.label}
        </option>
      ))}
    </select>
  ) : (
    <input
      {...common}
      type="text"
      autoComplete="off"
      spellCheck={false}
      maxLength={200}
      className="lr-field w-[160px]"
      onChange={(e) => setOne(api, n, e.target.value)}
    />
  );
}

function InlineParts({
  parts,
  numbers,
  api,
  choices,
}: {
  parts: Inline[];
  numbers: number[];
  api: AnswerApi;
  choices: { value: string; label: string }[];
}) {
  return parts.map((part, i) => {
    if (part.kind === "text")
      return (
        <span
          key={i}
          className={
            (part.bold ? "font-bold " : "") + (part.italic ? "italic" : "")
          }
        >
          {part.text}
        </span>
      );
    const n = numbers[part.index];
    return n === undefined ? (
      <span key={i}>___</span>
    ) : (
      <span
        key={i}
        className="mx-1 inline-flex max-w-full items-center gap-1.5 align-middle"
      >
        <b>{n}</b>
        <AnswerField n={n} api={api} choices={choices} />
      </span>
    );
  });
}

const blanksIn = (parts: Inline[], numbers: number[]) =>
  parts.flatMap((p) =>
    p.kind === "blank" && numbers[p.index] !== undefined
      ? [numbers[p.index]]
      : [],
  );

function LineFlags({ numbers, api }: { numbers: number[]; api: AnswerApi }) {
  return numbers.length ? (
    <span className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-1.5">
      {numbers.map((n) => (
        <span key={n} className="flex items-center gap-1">
          {numbers.length > 1 && (
            <span className="text-[13px] text-[var(--lr-muted)]">{n}</span>
          )}
          <ReviewFlag question={flagProps(api, n)} />
        </span>
      ))}
    </span>
  ) : null;
}

function OptionBank({
  group,
  section,
}: {
  group: LrGroup;
  section: LrSection;
}) {
  const choices = groupChoices(group, section, group.questions[0]);
  // Chữ cái trần (bản đồ, đoạn văn) không cần liệt kê lại.
  if (!choices.some((c) => c.label !== c.value)) return null;
  return (
    <div
      className="lr-card flex flex-col gap-1 px-5 py-4"
      aria-label="Danh sách lựa chọn"
    >
      {choices.map((c) => (
        <div key={c.value}>{c.label}</div>
      ))}
    </div>
  );
}

function MultiQuestion({
  q,
  group,
  api,
}: {
  q: LrQuestion;
  group: LrGroup;
  api: AnswerApi;
}) {
  const numbers = Array.from(
    { length: q.to - q.from + 1 },
    (_, i) => q.from + i,
  );
  const max = group.pick ?? numbers.length;
  const picked = numbers.map((n) => api.answers[n]).filter(Boolean);
  return (
    <section
      tabIndex={-1}
      data-attempt-question={q.from}
      aria-label={`Câu ${q.from} đến ${q.to}`}
      onFocus={() => api.focus(q.from)}
      className="lr-card box-border flex flex-col gap-2 px-5 py-[18px]"
    >
      <div className="flex items-start gap-3">
        <div
          className="min-w-0 flex-1 leading-normal"
          style={{ fontSize: api.fontSize }}
        >
          <strong>
            {q.from}–{q.to}.
          </strong>{" "}
          {q.text || group.prompt}
        </div>
        <LineFlags numbers={numbers} api={api} />
      </div>
      {q.options.map((option) => {
        const checked = picked.includes(option.label);
        const look = optionStyle(checked);
        return (
          <label
            key={option.label}
            className={look.styleClass}
            style={look.style}
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={!checked && picked.length >= max}
              onChange={() =>
                api.setAnswers(toggleMulti(api.answers, q, option.label, max))
              }
            />
            <span style={{ fontSize: api.fontSize }}>
              {option.label}. {option.text}
            </span>
          </label>
        );
      })}
    </section>
  );
}

function ChoiceQuestions({
  group,
  api,
  skill,
}: {
  group: LrGroup;
  api: AnswerApi;
  skill: LrSkill;
}) {
  const judge = JUDGE[group.type];
  const cards = group.questions.map((q) => {
    const options = judge
      ? judge.map((v) => ({ value: v, label: v }))
      : q.options.map((o) => ({
          value: o.label,
          label: `${o.label}. ${o.text}`,
        }));
    return {
      ...flagProps(api, q.from),
      n: q.from,
      text: q.text,
      name: "q" + q.from,
      options: options.map((o) => {
        const checked = api.answers[q.from] === o.value;
        return {
          ...optionStyle(checked),
          label: o.label,
          checked,
          pick: () => setOne(api, q.from, o.value),
        };
      }),
    };
  });
  // Canvas: Reading gộp trong một thẻ ngăn bằng vạch; Listening mỗi câu một thẻ.
  const reading = skill === "READING";
  const list = cards.map((card) => (
    <ChoiceQuestionCard
      key={card.n}
      question={card}
      fontSize={api.fontSize}
      onFocus={() => api.focus(card.n)}
      className={
        reading
          ? "flex flex-col gap-2 border-0 border-b border-solid border-[var(--lr-divider)] py-[18px] last:border-b-0"
          : "lr-card box-border flex flex-col gap-2.5 px-5 py-[18px]"
      }
      style={{}}
    />
  ));
  return reading ? (
    <div className="lr-card px-6 pb-2 pt-1">{list}</div>
  ) : (
    <>{list}</>
  );
}

function GroupBody({
  group,
  section,
  api,
  skill,
}: {
  group: LrGroup;
  section: LrSection;
  api: AnswerApi;
  skill: LrSkill;
}) {
  const numbers = group.questions.map((q) => q.from);

  if (group.body) {
    const choices = group.options.length
      ? groupChoices(group, section, group.questions[0])
      : [];
    // Trong chỗ trống chỉ hiện chữ cái để ô chọn không đẩy vỡ dòng; nội dung ở bảng từ phía trên.
    const letters = choices.map((c) => ({ value: c.value, label: c.value }));
    return (
      <>
        {choices.length > 0 && <OptionBank group={group} section={section} />}
        <div
          className="lr-card box-border flex flex-col gap-3 p-6"
          style={{ fontSize: api.fontSize }}
        >
          {group.title && <div className="font-bold">{group.title}</div>}
          {parseBody(group.body).map((line, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <div
                className={
                  "min-w-0 flex-[1_1_320px] leading-[2.4] " +
                  (line.kind === "heading" ? "font-bold" : "")
                }
              >
                {line.kind === "bullet" && <span aria-hidden="true">• </span>}
                <InlineParts
                  parts={line.parts}
                  numbers={numbers}
                  api={api}
                  choices={letters}
                />
              </div>
              <LineFlags numbers={blanksIn(line.parts, numbers)} api={api} />
            </div>
          ))}
        </div>
      </>
    );
  }

  if (group.rows.length) {
    let count = 0;
    const next = () => count++;
    return (
      <div
        className="lr-card overflow-x-auto p-4"
        style={{ fontSize: api.fontSize }}
      >
        <table className="w-full border-collapse">
          <tbody>
            {group.rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, c) => {
                  const Cell = group.headerCells[r]?.[c] ? "th" : "td";
                  return (
                    <Cell
                      key={c}
                      className="border border-solid border-[var(--lr-line)] p-2 text-left align-top"
                    >
                      <InlineParts
                        parts={parseInline(cell, next)}
                        numbers={numbers}
                        api={api}
                        choices={[]}
                      />
                    </Cell>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 flex">
          <LineFlags numbers={numbers} api={api} />
        </div>
      </div>
    );
  }

  if (group.type === "MCQ_MULTI")
    return (
      <>
        {group.questions.map((q) => (
          <MultiQuestion key={q.from} q={q} group={group} api={api} />
        ))}
      </>
    );

  if (group.type === "MCQ_SINGLE" || JUDGE[group.type])
    return <ChoiceQuestions group={group} api={api} skill={skill} />;

  // Điền câu, trả lời ngắn, nối và gắn nhãn: mỗi câu một dòng.
  return (
    <>
      <OptionBank group={group} section={section} />
      <div
        className="lr-card box-border flex flex-col gap-3 p-6"
        style={{ fontSize: api.fontSize }}
      >
        {group.questions.map((q) => {
          const choices = groupChoices(group, section, q).map((c) => ({
            value: c.value,
            label: c.value,
          }));
          // MATCH_HEADING hiện số La Mã trong ô chọn để khớp bảng tiêu đề.
          const shown =
            group.type === "MATCH_HEADING"
              ? groupChoices(group, section, q).map((c) => ({
                  value: c.value,
                  label: c.label.split(". ")[0],
                }))
              : choices;
          const parts = parseInline(q.text, () => 0);
          const inline = parts.some((p) => p.kind === "blank");
          return (
            <div key={q.from} className="flex flex-wrap items-center gap-2">
              <div className="min-w-0 flex-1 leading-[2.4]">
                {!inline && <b className="mr-2">{q.from}.</b>}
                <InlineParts
                  parts={parts}
                  numbers={[q.from]}
                  api={api}
                  choices={shown}
                />
                {!inline && (
                  <span className="ml-2 inline-flex align-middle">
                    <AnswerField n={q.from} api={api} choices={shown} />
                  </span>
                )}
              </div>
              <LineFlags numbers={[q.from]} api={api} />
            </div>
          );
        })}
      </div>
    </>
  );
}

export default function QuestionGroups({
  section,
  api,
  skill,
}: {
  section: LrSection;
  api: AnswerApi;
  skill: LrSkill;
}) {
  return section.groups.map((group, i) => {
    const range =
      group.from === group.to ? `${group.from}` : `${group.from}–${group.to}`;
    return (
      <React.Fragment key={i}>
        {skill === "READING" ? (
          <div>
            <div className="inline-flex h-[30px] items-center rounded-full bg-[var(--lr-sel)] px-3 text-[13px] font-bold text-[var(--lr-link)]">
              Questions {range}
            </div>
            <div className="mt-2 whitespace-pre-line text-sm font-bold text-[var(--lr-ink)]">
              {group.instruction}
            </div>
          </div>
        ) : (
          <div className="lr-overline">
            Questions {range} ·{" "}
            <span className="font-extrabold text-[var(--lr-ink)]">
              {group.instruction}
            </span>
          </div>
        )}
        {/* Hình của Listening nằm ở cột riêng; Reading đặt ngay trên nhóm câu. */}
        {skill === "READING" && group.imageUrl && (
          <img
            src={group.imageUrl}
            alt={`Hình cho câu ${range}`}
            className="lr-card box-border max-w-full p-3"
          />
        )}
        <GroupBody group={group} section={section} api={api} skill={skill} />
      </React.Fragment>
    );
  });
}
