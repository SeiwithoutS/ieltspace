// Tóm tắt "một band" của bài Writing/Speaking từ điểm Giáo viên đã công bố hoặc kết quả chấm AI.
// Hàm thuần, không phụ thuộc React để kiểm thử trực tiếp.

export const criterionNames = {
  TASK_ACHIEVEMENT: 'Mức độ hoàn thành Task 1',
  TASK_RESPONSE: 'Mức độ đáp ứng Task 2',
  COHERENCE_COHESION: 'Mạch lạc và liên kết',
  FLUENCY_COHERENCE: 'Độ trôi chảy và mạch lạc',
  LEXICAL_RESOURCE: 'Từ vựng',
  GRAMMATICAL_RANGE_ACCURACY: 'Ngữ pháp',
  PRONUNCIATION: 'Phát âm',
} as const;


/** Nhãn thống nhất cho điểm do AI dự đoán, dùng ở mọi nơi hiển thị. */
export const AI_BAND_LABEL = 'AI dự đoán · chỉ để tham khảo';

export type BandSource = 'TEACHER' | 'AI';
export type CriterionScore = { key: string; name: string; score: number | null };
/** `partialLabel` có khi bài chỉ một Task/Part: band đó không phải band toàn kỹ năng và không vào band trung bình. */
export type BandView = { source: BandSource; band: number | null; criteria: CriterionScore[]; partialLabel?: string };

type AiResult = { overallBand: number | null; groups: { sectionNumber: number | null; band: number | null;
  criteria: { code: keyof typeof criterionNames; score: number | null }[] }[] };
type TeacherReview = { overall: number | null; scores: { criterionId: string; score: number }[] };

const halfStep = (value: number) => Math.round(value * 2) / 2;
const mean = (values: number[]) => values.length ? halfStep(values.reduce((sum, value) => sum + value, 0) / values.length) : null;

/** Hai tiêu chí nội dung của Writing (Task 1/Task 2) gộp thành một tiêu chí khi xem cả bài. */
const taskCodes = ['TASK_ACHIEVEMENT', 'TASK_RESPONSE'];
const taskName = 'Hoàn thành yêu cầu Task';

/** "Band Task 2", "Band Part 1" cho bài chỉ một phần. */
export const partialBandLabel = (writing: boolean, sections: number[]) =>
  `Band ${writing ? 'Task' : 'Part'} ${sections.join(', ')}`;

/** Chỉ ghép band phần cũ khi bản chép lời mới thuộc đúng phần đó. */
export function savedAiScores(main?: JobScores, legacy?: JobScores) {
  const scores = (job?: JobScores) => job?.result ?? job?.retainedScores ?? job?.previousTranscript?.result;
  const primary = scores(main);
  const previous = scores(legacy);
  if (!primary || !previous || primary.overallBand !== null) return primary ?? previous;
  const current = primary.groups.length === 1 ? primary.groups[0] : undefined;
  if (current?.sectionNumber != null) {
    const old = previous.groups.length === 1 ? previous.groups[0] : undefined;
    if (current.band == null && old?.sectionNumber === current.sectionNumber && old.band != null) {
      return { ...primary, groups: [{ ...current, band: old.band }] };
    }
    return primary;
  }
  return previous.overallBand != null ? previous : primary;
}
type JobScores = { status: string; result?: AiResult | null; retainedScores?: AiResult; previousTranscript?: { result: AiResult } };

export function aiBandView(result: AiResult, writing: boolean): BandView {
  const keys: string[] = [];
  const scores = new Map<string, { name: string; values: number[] }>();
  for (const group of result.groups) for (const item of group.criteria) {
    const merged = taskCodes.includes(item.code) && result.groups.length > 1;
    const key = merged ? 'TASK' : item.code;
    if (!scores.has(key)) {
      keys.push(key);
      scores.set(key, { name: merged ? taskName : criterionNames[item.code], values: [] });
    }
    if (item.score !== null) scores.get(key)!.values.push(item.score);
  }
  const criteria = keys.map(key => ({ key, name: scores.get(key)!.name, score: mean(scores.get(key)!.values) }));
  // Band lớn chỉ là band toàn kỹ năng. Bài một phần hiện band phần đó kèm nhãn riêng.
  if (result.overallBand === null && result.groups.length === 1 && result.groups[0].sectionNumber !== null) {
    return { source: 'AI', band: result.groups[0].band, criteria,
      partialLabel: partialBandLabel(writing, [result.groups[0].sectionNumber]) };
  }
  return { source: 'AI', band: result.overallBand, criteria };
}

export function teacherBandView(review: TeacherReview, rubric: { id: string; name: string }[], partialLabel?: string): BandView {
  return { source: 'TEACHER', band: review.overall, partialLabel,
    criteria: rubric.map(item => ({ key: item.id, name: item.name,
      score: mean(review.scores.filter(score => score.criterionId === item.id).map(score => score.score)) })) };
}

/** Mỗi bài một band: đã có phiếu Giáo viên công bố thì luôn dùng phiếu đó (band có thể là "—"), không lấy AI. */
export function pickBandView(teacher: BandView | null, ai: BandView | null): BandView | null {
  return teacher ?? ai;
}
