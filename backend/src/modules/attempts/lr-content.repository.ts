import type { prisma } from '../../lib/prisma.js';
import type { LrExamRows } from './lr-content.js';

// Phiên bản cũ chỉ được truyền từ một lượt đã kiểm chủ sở hữu.
export async function findLrExam(
  db: typeof prisma,
  examSkillId: string,
  skill: 'LISTENING' | 'READING',
  resume = false,
): Promise<LrExamRows | null> {
  const row = await db.exam_skills.findFirst({
    where: {
      id: examSkillId, skill,
      ...(resume
        ? { status: { in: ['PUBLISHED', 'HIDDEN', 'ARCHIVED'] } }
        : { status: 'PUBLISHED', exam: { exam_set: { status: 'PUBLISHED' } } }),
    },
    select: {
      id: true,
      form: true,
      duration_minutes: true,
      exam: { select: { title: true, exam_set: { select: { name: true } } } },
      sections: {
        orderBy: { order_no: 'asc' },
        select: {
          order_no: true,
          title: true,
          content: true,
          audio_path: true,
          groups: {
            orderBy: { order_no: 'asc' },
            select: {
              question_type: true,
              title: true,
              instruction: true,
              question_from: true,
              question_to: true,
              image_path: true,
              config: true,
              content: true,
              questions: {
                orderBy: { order_no: 'asc' },
                select: {
                  number_from: true,
                  number_to: true,
                  content: true,
                  options: { orderBy: { order_no: 'asc' }, select: { label: true, content: true } },
                },
              },
            },
          },
        },
      },
    },
  });
  if (!row) return null;
  return {
    id: row.id,
    form: row.form,
    durationMinutes: row.duration_minutes,
    examTitle: row.exam.title,
    setName: row.exam.exam_set.name,
    sections: row.sections,
  };
}
