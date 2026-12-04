import { Router } from 'express';
import { z, type ZodType } from 'zod';
import { env } from '../../config.js';
import { publicUrl } from '../../integrations/storage/supabase-storage.js';
import { supabaseRecordingStorage } from '../../integrations/storage/recording-storage.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { asyncHandler, HttpError } from '../../utils/http.js';
import { createAttemptsRepository } from './attempts.repository.js';
import {
  completeAttemptSchema, createAttemptSchema, createRecordingSchema, examSkillParamSchema, idParamSchema, putWritingSchema, recordingParamSchema, writingTaskParamSchema,
} from './attempts.schemas.js';
import { createAttemptsService, type AttemptsDeps } from './attempts.service.js';
import { createGradingService } from '../grading/grading.service.js';
import { findLrExam } from './lr-content.repository.js';
import { toLearnerLrExam } from './lr-content.js';
import { readLrResult, submitLrAttempt, submitLrSchema } from './lr-attempts.service.js';
import { createLrSessions, saveLrSchema, startLrSchema } from './lr-sessions.service.js';

function parse<T>(schema: ZodType<T>, value: unknown, code = 'VALIDATION_ERROR'): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(400, code, 'Dữ liệu gửi lên không hợp lệ.');
  return result.data;
}

// Gắn dưới /api/learner. Người học chỉ thao tác trên lượt của chính mình (kiểm ở service).
export function createAttemptsRouter(deps?: Partial<AttemptsDeps>, db: typeof prisma = prisma) {
  const grading = createGradingService(db, deps?.clock);
  const lr = createLrSessions(db, deps?.clock);
  const service = createAttemptsService({
    repo: deps?.repo ?? createAttemptsRepository(db),
    storage: deps?.storage ?? supabaseRecordingStorage,
    clock: deps?.clock,
    imageUrl: deps?.imageUrl ?? ((path) => publicUrl(path) || null),
  });
  const router = Router();
  router.use(['/skill-attempts', '/lr-attempts'], (_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  router.use(['/skill-attempts', '/lr-attempts', '/exam-skills'], requireAuth, requireRole('LEARNER'));
  router.use(['/skill-attempts', '/lr-attempts'], (req, _res, next) => {
    if (req.method !== 'GET' && req.headers.origin !== env.FRONTEND_ORIGIN) {
      return next(new HttpError(403, 'INVALID_ORIGIN', 'Nguồn gửi yêu cầu không được phép.'));
    }
    next();
  });
  const uid = (req: { appUser?: { id: string } }) => req.appUser!.id;

  router.get('/exam-skills/:examSkillId/speaking', asyncHandler(async (req, res) => {
    const { examSkillId } = parse(examSkillParamSchema, req.params, 'EXAM_SKILL_NOT_FOUND');
    const ownerAttempt = req.query.attempt === undefined ? undefined : {
      userId: uid(req), id: parse(idParamSchema, { id: req.query.attempt }, 'ATTEMPT_NOT_FOUND').id,
    };
    res.setHeader('Cache-Control', 'no-store');
    res.json(await service.getSpeakingContent(examSkillId, ownerAttempt));
  }));

  router.get('/exam-skills/:examSkillId/writing', asyncHandler(async (req, res) => {
    const { examSkillId } = parse(examSkillParamSchema, req.params, 'EXAM_SKILL_NOT_FOUND');
    res.setHeader('Cache-Control', 'no-store');
    res.json(await service.getWritingContent(examSkillId));
  }));

  // Đề Listening/Reading để làm bài: không kèm đáp án (xem lr-content.ts).
  for (const skill of ['LISTENING', 'READING'] as const) {
    router.get(`/exam-skills/:examSkillId/${skill.toLowerCase()}`, asyncHandler(async (req, res) => {
      const { examSkillId } = parse(examSkillParamSchema, req.params, 'EXAM_SKILL_NOT_FOUND');
      const rows = await findLrExam(db, examSkillId, skill);
      if (!rows) throw new HttpError(404, 'EXAM_SKILL_NOT_FOUND', 'Đề không tồn tại hoặc chưa được đăng.');
      res.setHeader('Cache-Control', 'no-store');
      res.json(toLearnerLrExam(skill, rows, (path) => publicUrl(path) || null));
    }));
  }

  const lrId = (params: unknown) => parse(idParamSchema, params, 'ATTEMPT_NOT_FOUND').id;

  router.post('/lr-attempts/start', asyncHandler(async (req, res) => {
    const result = await lr.start(uid(req), parse(startLrSchema, req.body));
    res.status(result.created ? 201 : 200).json(result.session);
  }));

  router.get('/lr-attempts/:id/session', asyncHandler(async (req, res) => {
    const session = await lr.read(uid(req), lrId(req.params));
    if (session.status !== 'IN_PROGRESS') {
      res.json(session);
      return;
    }
    const rows = await findLrExam(db, session.examSkillId, session.skill, true);
    if (!rows) throw new HttpError(404, 'EXAM_SKILL_NOT_FOUND', 'Không tìm thấy phiên bản đã lưu.');
    res.json({ ...session, exam: toLearnerLrExam(session.skill, rows, (path) => publicUrl(path) || null) });
  }));

  router.patch('/lr-attempts/:id/answers', asyncHandler(async (req, res) => {
    const { changes } = parse(saveLrSchema, req.body);
    res.json(await lr.save(uid(req), lrId(req.params), changes));
  }));

  router.post('/lr-attempts/:id/complete', asyncHandler(async (req, res) => {
    const { timedOut } = parse(z.object({ timedOut: z.boolean().default(false) }).strict(), req.body ?? {});
    res.json(await lr.complete(uid(req), lrId(req.params), timedOut));
  }));

  router.post('/lr-attempts', asyncHandler(async (req, res) => {
    res.json(await submitLrAttempt(db, uid(req), parse(submitLrSchema, req.body)));
  }));

  router.get('/lr-attempts/:id', asyncHandler(async (req, res) => {
    res.json(await readLrResult(db, uid(req), parse(idParamSchema, req.params, 'ATTEMPT_NOT_FOUND').id));
  }));

  router.post('/skill-attempts', asyncHandler(async (req, res) => {
    const result = await service.createAttempt(uid(req), parse(createAttemptSchema, req.body));
    res.status(result.created ? 201 : 200).json(result.body);
  }));

  router.get('/skill-attempts/:id', asyncHandler(async (req, res) => {
    res.json(await service.getAttempt(uid(req), parse(idParamSchema, req.params, 'ATTEMPT_NOT_FOUND').id));
  }));

  router.post('/skill-attempts/:id/recordings', asyncHandler(async (req, res) => {
    const { id } = parse(idParamSchema, req.params, 'ATTEMPT_NOT_FOUND');
    res.json(await service.createRecording(uid(req), id, parse(createRecordingSchema, req.body)));
  }));

  router.post('/skill-attempts/:id/recordings/:questionId/confirm', asyncHandler(async (req, res) => {
    const { id, questionId } = parse(recordingParamSchema, req.params, 'RECORDING_NOT_FOUND');
    res.json(await service.confirmRecording(uid(req), id, questionId));
  }));

  router.get('/skill-attempts/:id/recordings/:questionId/url', asyncHandler(async (req, res) => {
    const { id, questionId } = parse(recordingParamSchema, req.params, 'RECORDING_NOT_FOUND');
    res.json(await service.getRecordingUrl(uid(req), id, questionId));
  }));

  // Thân yêu cầu chứa bài viết: không log nội dung (docs/RULES.md).
  router.put('/skill-attempts/:id/writing/:taskKey', asyncHandler(async (req, res) => {
    const { id, taskKey } = parse(writingTaskParamSchema, req.params, 'TASK_NOT_FOUND');
    res.json(await service.putWritingText(uid(req), id, taskKey, parse(putWritingSchema, req.body)));
  }));

  router.get('/skill-attempts/:id/writing', asyncHandler(async (req, res) => {
    const { id } = parse(idParamSchema, req.params, 'ATTEMPT_NOT_FOUND');
    res.json(await service.getSavedWriting(uid(req), id));
  }));

  router.get('/skill-attempts/:id/writing/:taskKey', asyncHandler(async (req, res) => {
    const { id, taskKey } = parse(writingTaskParamSchema, req.params, 'TASK_NOT_FOUND');
    res.json(await service.getWritingText(uid(req), id, taskKey));
  }));

  router.post('/skill-attempts/:id/complete', asyncHandler(async (req, res) => {
    const { id } = parse(idParamSchema, req.params, 'ATTEMPT_NOT_FOUND');
    res.json(await service.completeAttempt(uid(req), id, parse(completeAttemptSchema, req.body)));
  }));

  router.delete('/skill-attempts/:id', asyncHandler(async (req, res) => {
    const parsed = idParamSchema.safeParse(req.params);
    if (parsed.success) await service.deleteAttempt(uid(req), parsed.data.id);
    res.status(204).end();
  }));

  router.get('/skill-attempts/:id/grading-request', asyncHandler(async (req, res) => {
    const { id } = parse(idParamSchema, req.params, 'ATTEMPT_NOT_FOUND');
    res.json({ request: await grading.requestStatus(uid(req), id) });
  }));

  router.post('/skill-attempts/:id/grading-request', asyncHandler(async (req, res) => {
    const { id } = parse(idParamSchema, req.params, 'ATTEMPT_NOT_FOUND');
    const { retryOf } = parse(z.object({ retryOf: z.string().uuid().optional() }).strict(), req.body ?? {});
    const result = await grading.submit(uid(req), id, retryOf);
    res.status(result.created ? 201 : 200).json(result.request);
  }));

  return router;
}
