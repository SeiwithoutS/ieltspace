/**
 * Chấm và đọc kết quả của lượt Listening/Reading.
 */
import { z } from 'zod';
import type { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http.js';
import { bandFor, gradeQuestion, type GradingQuestion } from './lr-grading.js';

export const submitLrSchema = z
  .object({
    clientAttemptId: z.string().uuid(),
    examSkillId: z.string().uuid(),
    mode: z.enum(['REAL', 'PRACTICE']),
    /** order_no các section đã làm (Practice). Thi thật luôn chấm đủ đề. */
    sections: z.array(z.number().int().positive()).max(10),
    answers: z.record(z.string().regex(/^\d{1,3}$/), z.string().max(200)),
    elapsedSeconds: z.number().int().min(0).max(86400),
  })
  .strict();
export type SubmitLrInput = z.infer<typeof submitLrSchema>;

type Db = typeof prisma;
const strings = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);

const items = (value: unknown): Record<string, unknown>[] => {
  const list = (value as { items?: unknown } | null)?.items;
  return Array.isArray(list) ? list.filter((i): i is Record<string, unknown> => !!i && typeof i === 'object') : [];
};

const transcriptOf = (value: unknown) =>
  (Array.isArray(value) ? value : []).map((p: { text?: unknown; startSec?: unknown } | null) => ({
    text: typeof p?.text === 'string' ? p.text : '',
    startSec: typeof p?.startSec === 'number' ? p.startSec : null,
  }));

/** Các đoạn của bài đọc Reading (A, B, C...), cùng dạng với dòng transcript để kết quả dùng chung một khung đối chiếu. */
const passageOf = (value: unknown) => {
  const list = (value as { paragraphs?: unknown } | null)?.paragraphs;
  return (Array.isArray(list) ? list : []).map((p: { label?: unknown; text?: unknown } | null, index) => ({
    text: typeof p?.text === 'string' ? p.text : '',
    startSec: null,
    label: typeof p?.label === 'string' && p.label ? p.label : String.fromCharCode(65 + index),
  }));
};

export async function readLrSkill(db: Pick<Db, 'exam_skills'>, examSkillId: string) {
  // Đề đã bị thay hoặc ẩn trong lúc làm vẫn nộp được; bản nháp thì không.
  const skill = await db.exam_skills.findFirst({
    where: { id: examSkillId, skill: { in: ['LISTENING', 'READING'] }, status: { in: ['PUBLISHED', 'HIDDEN', 'ARCHIVED'] } },
    select: {
      id: true,
      skill: true,
      exam_id: true,
      band_scale_id: true,
      exam: { select: { title: true, exam_set: { select: { name: true } } } },
      sections: {
        orderBy: { order_no: 'asc' },
        select: {
          id: true,
          order_no: true,
          title: true,
          transcript: true,
          content: true,
          groups: {
            orderBy: { order_no: 'asc' },
            select: {
              question_type: true,
              config: true,
              questions: {
                orderBy: { order_no: 'asc' },
                select: {
                  id: true,
                  number_from: true,
                  number_to: true,
                  explanation: true,
                  options: { orderBy: { order_no: 'asc' }, select: { label: true, content: true } },
                  answer: { select: { accepted_answers: true, evidence: true } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!skill) throw new HttpError(404, 'EXAM_SKILL_NOT_FOUND', 'Đề không tồn tại.');
  const questions: GradingQuestion[] = skill.sections.flatMap((section) =>
    section.groups.flatMap((group) =>
      group.questions.flatMap((q) =>
        q.number_from === null
          ? []
          : [
              {
                id: q.id,
                sectionOrderNo: section.order_no,
                type: group.question_type,
                from: q.number_from,
                to: q.number_to ?? q.number_from,
                options: q.options.map((o) => ({ label: o.label, text: o.content })),
                groupOptions: strings((group.config as { opts?: unknown } | null)?.opts),
                accepted: strings(q.answer?.accepted_answers),
                notes: items(q.explanation).map((i) => String(i.note ?? '').trim()).filter(Boolean),
                evidence: items(q.answer?.evidence).flatMap((i) =>
                  typeof i.para === 'number'
                    ? [{ para: i.para, label: typeof i.label === 'string' ? i.label : null, keys: strings(i.keys) }]
                    : [],
                ),
              },
            ],
      ),
    ),
  );
  return { skill, questions };
}

// Phiên bản client cũ chỉ còn có thể tìm lại kết quả đã ghi trước khi đổi luồng.
export async function submitLrAttempt(db: Db, userId: string, input: SubmitLrInput) {
  const [existing] = await db.$queryRaw<Array<{ id: string; examSkillId: string; mode: string; status: string }>>`
    SELECT sa.id, sa.exam_skill_id AS "examSkillId", sa.mode, sa.status
    FROM public.attempts a JOIN public.skill_attempts sa ON sa.attempt_id = a.id
    JOIN public.exam_skills k ON k.id = sa.exam_skill_id AND k.skill IN ('LISTENING', 'READING')
    WHERE a.user_id = ${userId}::uuid AND a.client_attempt_id = ${input.clientAttemptId}::uuid`;
  if (!existing || existing.status !== 'COMPLETED' || existing.examSkillId !== input.examSkillId || existing.mode !== input.mode)
    throw new HttpError(409, 'ATTEMPT_SESSION_REQUIRED', 'Hãy tải lại trang để lưu hoặc nộp lượt làm bài.');
  return { id: existing.id };
}

export async function scoreLrAttempt(
  db: Pick<Db, 'band_scales' | '$executeRaw'>,
  id: string,
  bandScaleId: string | null,
  real: boolean,
  questions: GradingQuestion[],
  answers: Record<string, string>,
  now: Date,
) {
  const graded = questions.map(question => gradeQuestion(question, answers));
  const total = graded.reduce((sum, question) => sum + question.correct.length, 0);
  if (!total) throw new HttpError(400, 'VALIDATION_ERROR', 'Không có câu hỏi nào để chấm.');
  const correct = graded.reduce((sum, question) => sum + question.correct.filter(Boolean).length, 0);
  const scale = real && bandScaleId
    ? await db.band_scales.findUnique({ where: { id: bandScaleId }, select: { id: true, conversion_rules: true } })
    : null;
  const band = scale ? bandFor(scale.conversion_rules, correct) : null;
  const values = graded.map(question => ({
    question_id: question.questionId,
    answer_data: { values: question.values },
    correct_count: question.correct.filter(Boolean).length,
  }));
  await db.$executeRaw`
    INSERT INTO public.attempt_answers (skill_attempt_id, question_id, answer_data, earned_score, correct_count, updated_at)
    SELECT ${id}::uuid, entry.question_id, entry.answer_data, entry.correct_count, entry.correct_count, ${now}
    FROM jsonb_to_recordset(${JSON.stringify(values)}::jsonb) AS entry(question_id uuid, answer_data jsonb, correct_count integer)
    ON CONFLICT (skill_attempt_id, question_id) DO UPDATE
      SET answer_data = excluded.answer_data, earned_score = excluded.earned_score,
          correct_count = excluded.correct_count, updated_at = excluded.updated_at`;
  return { correct, total, accuracy: Math.round((correct / total) * 10000) / 100, band, scaleId: band === null ? null : scale?.id ?? null };
}

type ResultRow = {
  id: string;
  examSkillId: string;
  examId: string;
  mode: string | null;
  completedAt: Date;
  durationSeconds: number | null;
  correct: number;
  total: number;
  band: number | null;
};

export async function readLrResult(db: Db, userId: string, id: string) {
  const [row] = await db.$queryRaw<ResultRow[]>`
    SELECT sa.id, sa.exam_skill_id AS "examSkillId", a.exam_id AS "examId", sa.mode, sa.completed_at AS "completedAt",
      sa.duration_seconds AS "durationSeconds", sa.correct_count AS correct, sa.total_questions AS total,
      sa.band_score::float8 AS band
    FROM public.skill_attempts sa
    JOIN public.attempts a ON a.id = sa.attempt_id
    JOIN public.exam_skills k ON k.id = sa.exam_skill_id AND k.skill IN ('LISTENING', 'READING')
    WHERE sa.id = ${id}::uuid AND a.user_id = ${userId}::uuid AND sa.status = 'COMPLETED'`;
  if (!row) throw new HttpError(404, 'ATTEMPT_NOT_FOUND', 'Không tìm thấy kết quả.');
  const saved = await db.$queryRaw<Array<{ questionId: string; answerData: { values?: unknown } }>>`
    SELECT question_id AS "questionId", answer_data AS "answerData" FROM public.attempt_answers
    WHERE skill_attempt_id = ${id}::uuid`;
  const { skill, questions } = await readLrSkill(db, row.examSkillId);
  const byId = new Map(saved.map((s) => [s.questionId, strings(s.answerData?.values)]));
  // Đề đã đăng là bất biến nên chấm lại để dựng bảng đối chiếu cho kết quả đã lưu.
  const graded = questions
    .filter((q) => byId.has(q.id))
    .map((q) => gradeQuestion(q, Object.fromEntries(byId.get(q.id)!.map((v, i) => [String(q.from + i), v]))));
  const done = new Set(questions.filter((q) => byId.has(q.id)).map((q) => q.sectionOrderNo));
  // Lượt gần nhất trước đó cùng kỹ năng, cùng form và cùng chế độ, để tính mức cải thiện.
  const [previous] = await db.$queryRaw<Array<{ band: number | null; accuracy: number | null }>>`
    SELECT p.band_score::float8 AS band, p.accuracy::float8 AS accuracy
    FROM public.skill_attempts p
    JOIN public.attempts a ON a.id = p.attempt_id
    JOIN public.exam_skills k ON k.id = p.exam_skill_id
    JOIN public.exam_skills cur ON cur.id = ${row.examSkillId}::uuid AND cur.skill = k.skill AND cur.form IS NOT DISTINCT FROM k.form
    WHERE a.user_id = ${userId}::uuid AND p.status = 'COMPLETED' AND p.mode = ${row.mode}
      AND p.completed_at < ${row.completedAt}::timestamptz
      AND (p.mode <> 'REAL' OR p.band_score IS NOT NULL)
    ORDER BY p.completed_at DESC LIMIT 1`;
  return {
    ...row,
    previous: previous ?? null,
    // Transcript (Listening) hoặc bài đọc (Reading) chỉ trả sau khi nộp, và chỉ cho các section đã làm.
    transcripts: skill.sections
      .filter((x) => done.has(x.order_no))
      .map((x) => ({
        section: x.order_no,
        title: x.title,
        lines: skill.skill === 'LISTENING' ? transcriptOf(x.transcript) : passageOf(x.content),
      })),
    skill: skill.skill as 'LISTENING' | 'READING',
    title: skill.exam.title,
    setName: skill.exam.exam_set.name,
    sections: [...done],
    questions: graded.map(({ questionId, values: _values, ...q }) => ({
      ...q,
      section: questions.find((x) => x.id === questionId)!.sectionOrderNo,
    })),
  };
}
