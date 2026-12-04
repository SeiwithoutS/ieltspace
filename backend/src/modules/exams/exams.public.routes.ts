import { Router } from 'express';
import { z } from 'zod';
import { listPracticeItems, listPublicSets, QUESTION_TYPE_CODES } from './exams.catalog.service.js';
import { TOPIC_MAX_LENGTH, WRITING_ESSAY_TYPE_CODES } from './exam-labels.js';
import { prisma } from '../../lib/prisma.js';
import { asyncHandler, HttpError } from '../../utils/http.js';
import { idParamSchema } from './exams.schemas.js';
import { toExamSetPublicDto } from './exams.mapper.js';

export const publicExamsRouter = Router();

const practiceQuerySchema = z.object({
  skill: z.enum(['LISTENING', 'READING', 'WRITING', 'SPEAKING']),
  questionType: z.enum(QUESTION_TYPE_CODES).optional(),
  essayType: z.enum(WRITING_ESSAY_TYPE_CODES).optional(),
  topic: z.string().trim().min(1).max(TOPIC_MAX_LENGTH).optional(),
});

const completedAttemptCount = { select: { attempts: { where: { status: 'COMPLETED' } } } };

// P0: GET /exam-sets (danh sách bộ đề công khai, không cần đăng nhập)
publicExamsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json({ items: await listPublicSets() });
  })
);

// P0b: GET /exam-sets/practice-items?skill=WRITING (các ô kỹ năng đã đăng để luyện)
publicExamsRouter.get(
  '/practice-items',
  asyncHandler(async (req, res) => {
    const q = practiceQuerySchema.safeParse(req.query);
    if (!q.success) {
      throw new HttpError(400, 'VALIDATION_ERROR', 'Kỹ năng hoặc bộ lọc không hợp lệ.');
    }
    res.json(
      await listPracticeItems(q.data.skill, {
        questionType: q.data.questionType,
        essayType: q.data.essayType,
        topic: q.data.topic,
      })
    );
  })
);

// P1: GET /exam-sets/:id
publicExamsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const pParam = idParamSchema.safeParse(req.params);
    if (!pParam.success) {
      throw new HttpError(404, 'EXAM_SET_NOT_FOUND', 'Bộ đề không tồn tại hoặc chưa công khai.');
    }

    const set = await prisma.exam_sets.findFirst({
      relationLoadStrategy: 'join',
      where: {
        id: pParam.data.id,
        status: 'PUBLISHED',
      },
      include: {
        category: true,
        exams: {
          include: {
            skills: true,
            _count: completedAttemptCount,
          },
        },
      },
    });

    if (!set) {
      throw new HttpError(404, 'EXAM_SET_NOT_FOUND', 'Bộ đề không tồn tại hoặc chưa công khai.');
    }

    // Lấy danh sách liên quan: tối đa 5 bộ PUBLISHED cùng category_id, khác id, mới đăng trước
    const relatedSets = await prisma.exam_sets.findMany({
      where: {
        category_id: set.category_id,
        status: 'PUBLISHED',
        id: { not: set.id },
      },
      orderBy: { published_at: 'desc' },
      take: 5,
      select: {
        id: true,
        name: true,
        cover_url: true,
        exams: {
          select: {
            _count: completedAttemptCount,
          },
        },
      },
    });

    res.json(toExamSetPublicDto(set, relatedSets));
  })
);

