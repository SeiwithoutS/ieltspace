/** Dữ liệu đề Listening/Reading cho màn làm bài và các hàm thuần đi kèm. */
export type LrSkill = "LISTENING" | "READING";

export interface LrOption {
  label: string;
  text: string;
}
export interface LrQuestion {
  from: number;
  to: number;
  text: string;
  options: LrOption[];
}
export interface LrGroup {
  type: string;
  title: string | null;
  instruction: string;
  from: number | null;
  to: number | null;
  imageUrl: string | null;
  options: string[];
  pick: number | null;
  wordLimit: number | null;
  body: string;
  rows: string[][];
  headerCells: boolean[][];
  prompt: string;
  questions: LrQuestion[];
}
export interface LrSection {
  orderNo: number;
  title: string;
  paragraphs: { label: string; text: string }[];
  images: { url: string; caption: string }[];
  audioUrl: string | null;
  groups: LrGroup[];
}
export interface LrExam {
  examSkillId: string;
  skill: LrSkill;
  form: string | null;
  title: string;
  setName: string;
  durationMinutes: number;
  sections: LrSection[];
}

/** Mọi số câu của một section, theo thứ tự (MCQ chọn nhiều chiếm một dải số). */
export function sectionNumbers(section: LrSection): number[] {
  const numbers = section.groups.flatMap((group) =>
    group.questions.flatMap((q) =>
      Array.from({ length: q.to - q.from + 1 }, (_, i) => q.from + i),
    ),
  );
  return [...new Set(numbers)].sort((a, b) => a - b);
}

/** Practice chỉ làm các section đã chọn (chỉ số từ 0); Real Test luôn làm đủ. */
export function visibleSections(
  sections: LrSection[],
  real: boolean,
  selected: number[] | undefined,
): LrSection[] {
  if (real || !selected?.length) return sections;
  const chosen = sections.filter((_, i) => selected.includes(i));
  return chosen.length ? chosen : sections;
}

export type Inline =
  | { kind: "text"; text: string; bold: boolean; italic: boolean }
  | { kind: "blank"; index: number };
export interface BodyLine {
  kind: "heading" | "bullet" | "text";
  parts: Inline[];
}

const TOKEN = /(_{3,}|\*\*[^*]+\*\*|\*[^*]+\*)/;
const INVISIBLE = /[\uFEFF\u200B]/g;

/** Một dòng markdown nhẹ (**đậm**, *nghiêng*, ___). `next` cấp số thứ tự chỗ trống. */
export function parseInline(line: string, next: () => number): Inline[] {
  return line
    .replace(INVISIBLE, "")
    .split(TOKEN)
    .filter(Boolean)
    .map((token): Inline => {
      if (/^_{3,}$/.test(token)) return { kind: "blank", index: next() };
      const bold =
        token.length > 4 && token.startsWith("**") && token.endsWith("**");
      const italic =
        !bold &&
        token.length > 2 &&
        token.startsWith("*") &&
        token.endsWith("*");
      const cut = bold ? 2 : italic ? 1 : 0;
      return {
        kind: "text",
        text: token.slice(cut, token.length - cut),
        bold,
        italic,
      };
    });
}

/** Nội dung điền chỗ trống: "## " tiêu đề, "- " gạch đầu dòng, chỗ trống đánh số từ 0. */
export function parseBody(body: string): BodyLine[] {
  let count = 0;
  const next = () => count++;
  return body
    .replace(INVISIBLE, "")
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => {
      const kind = line.startsWith("## ")
        ? "heading"
        : line.startsWith("- ")
          ? "bullet"
          : "text";
      const rest =
        kind === "heading"
          ? line.slice(3)
          : kind === "bullet"
            ? line.slice(2)
            : line;
      return { kind, parts: parseInline(rest, next) };
    });
}

const ROMAN = [
  "i",
  "ii",
  "iii",
  "iv",
  "v",
  "vi",
  "vii",
  "viii",
  "ix",
  "x",
  "xi",
  "xii",
  "xiii",
  "xiv",
  "xv",
];

export interface Choice {
  value: string;
  label: string;
}

/** Lựa chọn cho dạng chọn từ danh sách. Giá trị lưu là chữ cái, khớp nhãn phương án trong CSDL. */
export function groupChoices(
  group: LrGroup,
  section: LrSection,
  question?: LrQuestion,
): Choice[] {
  const own = question?.options.length ? question.options : null;
  const source: LrOption[] =
    own ??
    (group.options.length
      ? group.options.map((text, i) => ({
          label: String.fromCharCode(65 + i),
          text,
        }))
      : group.type === "MATCH_INFO"
        ? section.paragraphs
            .filter((p) => p.label)
            .map((p) => ({ label: p.label, text: p.label }))
        : []);
  return source.map((option, i) => ({
    value: option.label,
    label:
      group.type === "MATCH_HEADING"
        ? `${ROMAN[i] ?? i + 1}. ${option.text}`
        : option.text && option.text !== option.label
          ? `${option.label}. ${option.text}`
          : option.label,
  }));
}

/** Đáp án chọn nhiều nằm lần lượt ở các số câu của dải, để mỗi chữ cái tính một câu đã làm. */
export function toggleMulti(
  answers: Record<number, string>,
  question: LrQuestion,
  value: string,
  max: number,
): Record<number, string> {
  const numbers = Array.from(
    { length: question.to - question.from + 1 },
    (_, i) => question.from + i,
  );
  const picked = numbers.map((n) => answers[n]).filter(Boolean);
  const nextPicked = picked.includes(value)
    ? picked.filter((v) => v !== value)
    : picked.length < Math.min(max, numbers.length)
      ? [...picked, value].sort()
      : picked;
  const next = { ...answers };
  numbers.forEach((n, i) => {
    if (nextPicked[i]) next[n] = nextPicked[i];
    else delete next[n];
  });
  return next;
}
