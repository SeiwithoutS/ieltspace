/**
 * Nộp và xem kết quả lượt Reading/Listening. Máy chủ chấm; client chỉ gửi đáp án.
 * Lượt được ghi một lần lúc nộp, idempotent theo (user_id, client_attempt_id).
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

async function readSkill(db: Db, examSkillId: string) {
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

async function findByClientId(db: Pick<Db, '$queryRaw'>, userId: string, clientAttemptId: string) {
  const [row] = await db.$queryRaw<Array<{ id: string | null }>>`
    SELECT sa.id FROM public.attempts a LEFT JOIN public.skill_attempts sa ON sa.attempt_id = a.id
    WHERE a.user_id = ${userId}::uuid AND a.client_attempt_id = ${clientAttemptId}::uuid`;
  return row;
}

export async function submitLrAttempt(db: Db, userId: string, input: SubmitLrInput, now = new Date()) {
  const existing = await findByClientId(db, userId, input.clientAttemptId);
  if (existing?.id) return { created: false, id: existing.id };

  const { skill, questions } = await readSkill(db, input.examSkillId);
  const real = input.mode === 'REAL';
  const sections = skill.sections.filter((s) => real || input.sections.includes(s.order_no));
  const chosen = new Set(sections.map((s) => s.order_no));
  const graded = questions.filter((q) => chosen.has(q.sectionOrderNo)).map((q) => gradeQuestion(q, input.answers));
  const total = graded.reduce((sum, q) => sum + q.correct.length, 0);
  if (!total) throw new HttpError(400, 'VALIDATION_ERROR', 'Không có câu hỏi nào để chấm.');
  const correct = graded.reduce((sum, q) => sum + q.correct.filter(Boolean).length, 0);

  const scale = real && skill.band_scale_id
    ? await db.band_scales.findUnique({ where: { id: skill.band_scale_id }, select: { id: true, conversion_rules: true } })
    : null;
  const band = scale ? bandFor(scale.conversion_rules, correct) : null;
  const accuracy = Math.round((correct / total) * 10000) / 100;
  const startedAt = new Date(now.getTime() - input.elapsedSeconds * 1000);
  const scope = JSON.stringify({ sections: [...chosen] });

  return db.$transaction(async (tx) => {
    const [attempt] = await tx.$queryRaw<Array<{ id: string }>>`
      INSERT INTO public.attempts (user_id, exam_id, attempt_type, selected_scope, status, started_at, completed_at, client_attempt_id)
      VALUES (${userId}::uuid, ${skill.exam_id}::uuid, ${real ? 'FULL_SKILL' : 'SECTION'}, ${scope}::jsonb, 'COMPLETED',
        ${startedAt}::timestamptz, ${now}::timestamptz, ${input.clientAttemptId}::uuid)
      ON CONFLICT (user_id, client_attempt_id) DO NOTHING
      RETURNING id`;
    if (!attempt) {
      // Bên gọi song song đã ghi trước.
      const row = await findByClientId(tx, userId, input.clientAttemptId);
      if (!row?.id) throw new HttpError(409, 'CLIENT_ATTEMPT_ID_CONFLICT', 'Mã lượt làm đã được dùng cho lượt khác.');
      return { created: false, id: row.id };
    }
    const sectionId = !real && sections.length === 1 ? sections[0].id : null;
    const [skillAttempt] = await tx.$queryRaw<Array<{ id: string }>>`
      INSERT INTO public.skill_attempts (attempt_id, exam_skill_id, section_id, status, started_at, completed_at,
        duration_seconds, correct_count, total_questions, accuracy, band_score, band_scale_id, mode)
      VALUES (${attempt.id}::uuid, ${skill.id}::uuid, ${sectionId}::uuid, 'COMPLETED', ${startedAt}::timestamptz,
        ${now}::timestamptz, ${input.elapsedSeconds}::integer, ${correct}::integer, ${total}::integer,
        ${accuracy}::numeric, ${band}::numeric, ${band === null ? null : scale!.id}::uuid, ${input.mode})
      RETURNING id`;
    const answers = JSON.stringify(
      graded.map((q) => ({
        question_id: q.questionId,
        answer_data: { values: q.values },
        correct_count: q.correct.filter(Boolean).length,
      })),
    );
    await tx.$executeRaw`
      INSERT INTO public.attempt_answers (skill_attempt_id, question_id, answer_data, earned_score, correct_count, updated_at)
      SELECT ${skillAttempt.id}::uuid, x.question_id, x.answer_data, x.correct_count, x.correct_count, ${now}::timestamptz
      FROM jsonb_to_recordset(${answers}::jsonb) AS x(question_id uuid, answer_data jsonb, correct_count integer)`;
    return { created: true, id: skillAttempt.id };
  });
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
  const { skill, questions } = await readSkill(db, row.examSkillId);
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
    // Transcript chỉ trả sau khi nộp, và chỉ cho các section đã làm.
    transcripts:
      skill.skill === 'LISTENING'
        ? skill.sections
            .filter((x) => done.has(x.order_no))
            .map((x) => ({ section: x.order_no, title: x.title, lines: transcriptOf(x.transcript) }))
        : [],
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
