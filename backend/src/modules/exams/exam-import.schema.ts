import { z } from 'zod';
import { lrPatchSchema, saveSkillContentSchema } from './exams.schemas.js';

const common = {
  testNo: z.number().int().min(1),
  fileName: z.string().trim().min(1).max(255),
  expectedTest: z.object({ id: z.string().uuid(), updatedAt: z.string().datetime() }).nullable(),
};
const form = z.enum(['ACADEMIC', 'GENERAL']);
const lrContent = lrPatchSchema.pick({ sections: true, upsertGroups: true }).required().strict();
const { writing, speaking } = saveSkillContentSchema.innerType().shape;

export const examImportSchema = z.discriminatedUnion('skill', [
  z.object({ ...common, skill: z.literal('READING'), form, content: lrContent }).strict(),
  z.object({ ...common, skill: z.literal('LISTENING'), content: lrContent }).strict(),
  z.object({ ...common, skill: z.literal('WRITING'), form, content: writing.unwrap() }).strict(),
  z.object({ ...common, skill: z.literal('SPEAKING'), content: speaking.unwrap() }).strict(),
]).superRefine((input, ctx) => {
  if (input.skill !== 'READING' && input.skill !== 'LISTENING') return;
  const count = input.skill === 'READING' ? 3 : 4;
  const sections = new Set(input.content.sections.map(section => section.orderNo));
  if (input.content.sections.length !== count || sections.size !== count || Math.max(...sections) !== count) {
    ctx.addIssue({ code: 'custom', path: ['content', 'sections'], message: `Tệp phải có đúng ${count} phần, đánh số từ 1 đến ${count}.` });
  }
  input.content.upsertGroups.forEach((group, index) => {
    if (group.id || !sections.has(group.sectionOrderNo)) {
      ctx.addIssue({ code: 'custom', path: ['content', 'upsertGroups', index], message: 'Nhóm câu nhập phải là nhóm mới và thuộc một phần trong tệp.' });
    }
  });
});

export const undoExamImportParams = z.object({ id: z.string().uuid(), requestKey: z.string().uuid() });
export const undoExamImportSchema = z.object({ undoToken: z.string().uuid() }).strict();
export type ExamImportInput = z.infer<typeof examImportSchema>;
