// Điểm AI làm giá trị tham khảo cho Giáo viên khi chấm. Hàm thuần, không phụ thuộc React.

export type AiReferenceCode = 'TASK_ACHIEVEMENT' | 'TASK_RESPONSE' | 'COHERENCE_COHESION' | 'FLUENCY_COHERENCE'
  | 'LEXICAL_RESOURCE' | 'GRAMMATICAL_RANGE_ACCURACY' | 'PRONUNCIATION';
export type AiReference = {
  mode: string; updatedAt: string; overallBand: number | null; summary: string; combined: boolean;
  groups: { sectionNumber: number | null; band: number | null;
    criteria: { code: AiReferenceCode; score: number | null; comment: string }[] }[];
};
type RubricCriterion = { id: string; name: string; minimum: number; maximum: number; step: number };
type RubricGroup = { sectionId: string | null; number: number | null };

// Rubric chuẩn có đúng bốn tiêu chí, API trả theo order_no. Vị trí là cách ghép chính; tên chỉ là dự phòng.
const positional = {
  WRITING: ['TASK', 'COHERENCE_COHESION', 'LEXICAL_RESOURCE', 'GRAMMATICAL_RANGE_ACCURACY'],
  SPEAKING: ['FLUENCY_COHERENCE', 'LEXICAL_RESOURCE', 'GRAMMATICAL_RANGE_ACCURACY', 'PRONUNCIATION'],
} as const;
export type CriterionOrder = { skill: 'WRITING' | 'SPEAKING'; index: number; total: number };

/** Mã tiêu chí AI của tiêu chí rubric ở vị trí `order` (theo order_no); không khớp bốn tiêu chí chuẩn thì dùng tên. */
export function aiCriterionCodeAt(order: CriterionOrder | undefined, name: string, sectionNumber: number | null): AiReferenceCode | null {
  const key = order && order.total === 4 ? positional[order.skill][order.index] : undefined;
  if (key === 'TASK') return sectionNumber === 1 ? 'TASK_ACHIEVEMENT' : sectionNumber === 2 ? 'TASK_RESPONSE' : null;
  return key ?? aiCriterionCode(name, sectionNumber);
}

/** Tiêu chí rubric của Giáo viên (theo tên) ứng với mã tiêu chí của AI trong một Task/Part. */
export function aiCriterionCode(name: string, sectionNumber: number | null): AiReferenceCode | null {
  const text = name.toLowerCase();
  if (text.includes('fluency')) return 'FLUENCY_COHERENCE';
  if (text.includes('task')) return sectionNumber === 1 ? 'TASK_ACHIEVEMENT' : sectionNumber === 2 ? 'TASK_RESPONSE' : null;
  if (text.includes('coherence')) return 'COHERENCE_COHESION';
  if (text.includes('lexical')) return 'LEXICAL_RESOURCE';
  if (text.includes('grammatical')) return 'GRAMMATICAL_RANGE_ACCURACY';
  if (text.includes('pronunciation')) return 'PRONUNCIATION';
  return null;
}

function snap(value: number, criterion: RubricCriterion) {
  const steps = Math.round((value - criterion.minimum) / criterion.step);
  return Math.min(criterion.maximum, Math.max(criterion.minimum, Number((criterion.minimum + steps * criterion.step).toFixed(2))));
}

/**
 * Điểm AI cho một tiêu chí của một phần chấm. Phần Task/Part lấy đúng nhóm của AI;
 * phần chấm cả kỹ năng (number = null) lấy trung bình các nhóm có điểm. Null nếu AI chưa có điểm.
 */
export function aiScoreFor(ai: AiReference, group: RubricGroup, criterion: RubricCriterion, order?: CriterionOrder) {
  if (ai.mode === 'SPEAKING_AUDIO' || ai.mode === 'SPEAKING_AZURE') return null;
  const values: number[] = [];
  for (const source of ai.groups) {
    if (group.number !== null && source.sectionNumber !== null && source.sectionNumber !== group.number) continue;
    const code = aiCriterionCodeAt(order, criterion.name, source.sectionNumber ?? group.number);
    if (code === 'FLUENCY_COHERENCE' || code === 'PRONUNCIATION') return null;
    const score = source.criteria.find(item => item.code === code)?.score;
    if (typeof score === 'number') values.push(score);
  }
  return values.length ? snap(values.reduce((sum, value) => sum + value, 0) / values.length, criterion) : null;
}

/** Điểm điền sẵn cho mọi tiêu chí của mọi phần chấm mà AI có điểm. */
export function prefillScoresFromAi(rubric: { criteria: RubricCriterion[]; groups: RubricGroup[] }, ai: AiReference, skill: 'WRITING' | 'SPEAKING') {
  return rubric.groups.flatMap(group => rubric.criteria.flatMap((criterion, index) => {
    const score = aiScoreFor(ai, group, criterion, { skill, index, total: rubric.criteria.length });
    return score === null ? [] : [{ sectionId: group.sectionId, criterionId: criterion.id, score }];
  }));
}
