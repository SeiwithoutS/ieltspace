import { randomUUID } from 'node:crypto';
import { prisma } from '../../lib/prisma.js';
import type { TranscriptionParagraph } from '../../integrations/ai/transcription.js';
import { HttpError } from '../../utils/http.js';

type Source = { actorId: string; skillId: string; orderNo: number; audioPath: string };
type Job = Source & {
  id: string; createdAt: Date; status: 'processing' | 'done' | 'error';
  paragraphs?: TranscriptionParagraph[];
};
const hour = 3600_000;
const deadline = 300_000;
const sameSource = (a: Source, b: Source) => a.actorId === b.actorId && a.skillId === b.skillId &&
  a.orderNo === b.orderNo && a.audioPath === b.audioPath;

// Khi chưa có migration 39, tác vụ vẫn có thể thử lại trong phiên hiện tại.
export function transcriptionStore(db = prisma) {
  const pending = new Map<string, Job>();
  async function persistent() {
    const [state] = await db.$queryRaw<{ ready: boolean }[]>`SELECT to_regclass('public.listening_transcription_jobs') IS NOT NULL AS ready`;
    return state.ready;
  }
  function prune() {
    for (const [id, job] of pending) if (Date.now() - job.createdAt.getTime() >= hour) pending.delete(id);
  }
  async function start(source: Source, run: () => Promise<TranscriptionParagraph[]>) {
    const id = randomUUID();
    const saved = await persistent();
    if (saved) {
      await db.$executeRaw`DELETE FROM public.listening_transcription_jobs WHERE created_at <= now() - interval '1 hour'`;
      const [row] = await db.$queryRaw<{ id: string }[]>`
        INSERT INTO public.listening_transcription_jobs AS j (id, actor_id, skill_id, section_no, audio_path, status)
        VALUES (${id}::uuid,${source.actorId}::uuid,${source.skillId}::uuid,${source.orderNo}::int,${source.audioPath},'processing')
        ON CONFLICT (actor_id,skill_id,section_no,audio_path) DO UPDATE
          SET id=excluded.id, status='processing', paragraphs=NULL, created_at=now()
          WHERE j.status='error' OR (j.status='processing' AND j.created_at <= now() - interval '5 minutes')
        RETURNING id`;
      if (!row) {
        const [current] = await db.$queryRaw<{ id: string }[]>`SELECT id FROM public.listening_transcription_jobs
          WHERE actor_id=${source.actorId}::uuid AND skill_id=${source.skillId}::uuid
          AND section_no=${source.orderNo}::int AND audio_path=${source.audioPath}`;
        if (!current) throw new HttpError(409, 'JOB_CHANGED', 'Tác vụ vừa thay đổi. Vui lòng thử lại.');
        return { jobId: current.id };
      }
    } else {
      prune();
      for (const job of pending.values()) {
        if (sameSource(job, source) && (job.status === 'done' ||
          (job.status === 'processing' && Date.now() - job.createdAt.getTime() < deadline))) return { jobId: job.id };
      }
      pending.set(id, { ...source, id, createdAt: new Date(), status: 'processing' });
    }
    async function finish(paragraphs?: TranscriptionParagraph[]) {
      const status = paragraphs?.length ? 'done' : 'error';
      if (saved) {
        await db.$executeRaw`UPDATE public.listening_transcription_jobs
          SET status=${status}, paragraphs=${status === 'done' ? JSON.stringify(paragraphs) : null}::jsonb
          WHERE id=${id}::uuid AND status='processing'`;
      } else {
        const job = pending.get(id);
        if (job) Object.assign(job, { status, paragraphs });
      }
    }
    void Promise.resolve().then(run).then(finish, () => finish()).catch(() => {
      console.error('Không lưu được trạng thái phiên âm Listening.');
    });
    return { jobId: id };
  }

  async function read(id: string, actorId: string) {
    prune();
    const job = pending.get(id) ?? (await persistent() ? (await db.$queryRaw<Job[]>`
      SELECT actor_id AS "actorId", created_at AS "createdAt", status, paragraphs
      FROM public.listening_transcription_jobs WHERE id=${id}::uuid AND created_at > now() - interval '1 hour'`)[0] : undefined);
    if (!job) throw new HttpError(404, 'JOB_NOT_FOUND', 'Tác vụ phiên âm bị gián đoạn hoặc đã hết hạn. Hãy thử lại với bản ghi hiện tại.');
    if (job.actorId !== actorId) throw new HttpError(403, 'FORBIDDEN', 'Bạn không có quyền xem tác vụ này.');
    if (job.status === 'error' || (job.status === 'processing' && Date.now() - job.createdAt.getTime() >= deadline)) {
      return { status: 'error', message: 'Phiên âm bị gián đoạn. Hãy thử lại với bản ghi hiện tại.' };
    }
    return job.status === 'done' ? { status: 'done', paragraphs: job.paragraphs } : { status: 'processing' };
  }
  return { start, read };
}
