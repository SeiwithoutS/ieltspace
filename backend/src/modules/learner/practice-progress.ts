import { prisma } from '../../lib/prisma.js';

export type InProgressAttempt = {
  skillAttemptId: string;
  examId: string;
  examSkillId: string;
  skill: 'LISTENING' | 'READING';
  form: 'ACADEMIC' | 'GENERAL' | null;
  examTitle: string;
  setName: string;
  sections: number[];
  mode: 'REAL' | 'PRACTICE';
  answered: number;
  total: number;
  startedAt: string;
};

export async function readInProgressAttempts(db: typeof prisma, userId: string): Promise<InProgressAttempt[]> {
  const rows = await db.$queryRaw<Array<Omit<InProgressAttempt, 'startedAt'> & { startedAt: Date }>>`
    SELECT sa.id AS "skillAttemptId", e.id AS "examId", k.id AS "examSkillId", k.skill, k.form, sa.mode,
      e.title AS "examTitle", es.name AS "setName", a.selected_scope->'sections' AS sections,
      sa.started_at AS "startedAt", sa.total_questions AS total,
      (SELECT count(*)::int FROM public.attempt_answers aa
       CROSS JOIN LATERAL jsonb_array_elements_text(aa.answer_data->'values') AS answer(value)
       WHERE aa.skill_attempt_id = sa.id AND answer.value ~ '[^[:space:]]') AS answered
    FROM public.skill_attempts sa
    JOIN public.attempts a ON a.id = sa.attempt_id
    JOIN public.exam_skills k ON k.id = sa.exam_skill_id
    JOIN public.exams e ON e.id = a.exam_id
    JOIN public.exam_sets es ON es.id = e.exam_set_id
    WHERE a.user_id = ${userId}::uuid AND a.status = 'IN_PROGRESS' AND sa.status = 'IN_PROGRESS'
      AND (sa.deadline_at IS NULL OR sa.deadline_at > statement_timestamp())
      AND k.skill IN ('LISTENING', 'READING') AND a.selected_scope @> '{"lrSession":true}'::jsonb
    ORDER BY sa.started_at DESC, sa.id DESC`;
  return rows.map(row => ({ ...row, startedAt: row.startedAt.toISOString() }));
}
