/** Chấm Reading/Listening (BR-ATTEMPT-002): hàm thuần, câu bỏ trống tính sai và vẫn nằm trong mẫu số. */
export type GradingQuestion = {
  id: string;
  sectionOrderNo: number;
  type: string;
  from: number;
  to: number;
  options: { label: string; text: string }[];
  groupOptions: string[];
  accepted: string[];
  /** Lời giải và đoạn chứa đáp án do người soạn nhập; chỉ trả ở trang kết quả. */
  notes?: string[];
  evidence?: { para: number; label: string | null; keys: string[] }[];
};

export type GradedQuestion = {
  questionId: string;
  type: string;
  from: number;
  to: number;
  /** Đáp án người học theo thứ tự số câu, '' là bỏ trống. */
  values: string[];
  /** Nội dung phương án tương ứng, để xem lại. */
  display: string[];
  accepted: string[];
  correct: boolean[];
  notes: string[];
  evidence: { para: number; label: string | null; keys: string[] }[];
};

export const normalizeAnswer = (value: string) =>
  value
    .replace(/[\uFEFF\u200B]/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

/** Nội dung phương án ứng với chữ cái đã chọn (đáp án trong CSDL lưu nội dung, màn làm bài gửi chữ cái). */
function optionText(question: GradingQuestion, value: string): string | undefined {
  const own = question.options.find((o) => o.label === value);
  if (own) return own.text;
  return /^[A-Z]$/.test(value) ? question.groupOptions[value.charCodeAt(0) - 65] : undefined;
}

export function gradeQuestion(question: GradingQuestion, answers: Record<string, string>): GradedQuestion {
  const accepted = new Set(question.accepted.map(normalizeAnswer));
  const used = new Set<string>();
  const values: string[] = [];
  const display: string[] = [];
  const correct: boolean[] = [];
  for (let n = question.from; n <= question.to; n++) {
    const value = (answers[String(n)] ?? '').trim();
    const text = value ? optionText(question, value) : undefined;
    const hit = [value, text ?? '']
      .map(normalizeAnswer)
      .find((candidate) => candidate !== '' && accepted.has(candidate));
    // Chọn nhiều: mỗi đáp án đúng chỉ được tính một lần.
    const ok = hit !== undefined && !used.has(hit);
    if (ok) used.add(hit!);
    values.push(value);
    display.push(text && text !== value ? `${value}. ${text}` : value);
    correct.push(ok);
  }
  return {
    questionId: question.id,
    type: question.type,
    from: question.from,
    to: question.to,
    values,
    display,
    accepted: question.accepted,
    correct,
    notes: question.notes ?? [],
    evidence: question.evidence ?? [],
  };
}

/** Band theo `conversion_rules.rows`; thang chưa có dữ liệu thì trả null, không đoán. */
export function bandFor(rules: unknown, correct: number): number | null {
  const rows = (rules as { rows?: unknown } | null)?.rows;
  if (!Array.isArray(rows)) return null;
  const row = rows.find(
    (r) => r && typeof r === 'object' && correct >= Number((r as { min: unknown }).min) && correct <= Number((r as { max: unknown }).max),
  ) as { band?: unknown } | undefined;
  const band = Number(row?.band);
  return row && Number.isFinite(band) && band >= 0 && band <= 9 ? band : null;
}
