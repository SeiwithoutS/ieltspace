import { z } from 'zod';
import { createHash } from 'node:crypto';
import { env } from '../../config.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http.js';

type Key = { project: string; secret: string };
export const geminiFeedbackModels = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.6-flash',
  'gemini-3.8-flash', 'gemini-2.5-flash-lite'];
const keyRefs = z.array(z.object({
  project: z.string().regex(/^[a-z][a-z0-9-]{2,62}$/),
  keyEnv: z.string().regex(/^GEMINI_API_KEY(?:_[A-Z0-9_]+)?$/),
}).strict()).max(8);
const providerDetails = z.object({
  error: z.object({ message: z.string().optional(), details: z.array(z.object({
    reason: z.string().optional(), retryDelay: z.string().optional(),
    metadata: z.object({ quota_limit: z.string().optional(), quota_metric: z.string().optional() }).optional(),
    violations: z.array(z.object({ quotaId: z.string().optional(), quotaMetric: z.string().optional() })).optional(),
  })).optional() }),
});
const unavailable = () => new HttpError(503, 'FEEDBACK_PROVIDER_UNAVAILABLE', 'Dịch vụ chấm Gemini chưa sẵn sàng.');

function configuredKeys(raw: string, projectRefs: string): Key[] {
  if (raw.includes(',') || !projectRefs.trim()) {
    const secrets = new Set(raw.split(',').map(secret => secret.trim()).filter(Boolean));
    // A plain list does not identify which keys share a Gemini project.
    return [...secrets].map(secret => ({ secret, project: `key:${createHash('sha256').update(secret).digest('hex')}` }));
  }
  try {
    const refs = keyRefs.parse(JSON.parse(projectRefs));
    const keys = refs.map(({ project, keyEnv }) => ({ project, secret: process.env[keyEnv]?.trim() ?? '' }))
      .filter(({ secret }) => secret);
    if (new Set(keys.map(({ secret }) => secret)).size === keys.length) return keys;
  } catch {
    // Dừng gửi nếu cấu hình lỗi. Thông tin cấu hình và khóa không đi vào lỗi API.
  }
  return [];
}

const pacific = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric', month: 'numeric',
  day: 'numeric', hour: 'numeric', hourCycle: 'h23' });

function nextPacificMidnight(now: Date) {
  const { year, month, day } = Object.fromEntries(pacific.formatToParts(now).map(({ type, value }) => [type, Number(value)]));
  const guess = Date.UTC(year, month - 1, day + 1, 7);
  return pacific.formatToParts(guess).some(part => part.type === 'hour' && part.value === '00') ? guess : guess + 3_600_000;
}

function retryAt(response: Response, delays: (string | undefined)[], daily: boolean, now: Date) {
  const header = response.headers.get('retry-after');
  const headerTime = header && /^\d+$/.test(header) ? now.getTime() + Number(header) * 1_000 : Date.parse(header ?? '');
  const detailTimes = delays.flatMap(delay => delay && /^\d+(\.\d+)?s$/.test(delay) ? [now.getTime() + Number.parseFloat(delay) * 1_000] : []);
  const future = [headerTime, ...detailTimes].filter(value => value > now.getTime() && value <= Date.UTC(9999, 11, 31));
  if (daily) future.push(nextPacificMidnight(now));
  return new Date(future.length ? Math.max(...future) : now.getTime() + 60_000);
}

export function createGeminiFeedbackPilot({ db = prisma, keys, fallbackModels = geminiFeedbackModels, clock = () => new Date() }: {
  db?: Pick<typeof prisma, '$queryRaw'>; keys: Key[]; fallbackModels?: readonly string[]; clock?: () => Date;
}) {
  const invalidKeys = new Set<Key>();
  function assertConfigured() {
    if (!keys.some(key => !invalidKeys.has(key))) throw unavailable();
  }

  async function request(preferredModel: string, send: (model: string, key: string) => Promise<Response>, signal?: AbortSignal) {
    assertConfigured();
    let quota = false;
    let temporary = false;
    for (const model of new Set([preferredModel, ...fallbackModels])) {
      signal?.throwIfAborted();
      const cooldowns = await db.$queryRaw<{ project: string }[]>`SELECT project
        FROM public.ai_feedback_gemini_cooldowns WHERE model=${model} AND retry_at>${clock()}::timestamptz`;
      const blocked = new Set(cooldowns.map(row => row.project));
      let retriedServiceError = false;
      for (const key of keys) {
        if (invalidKeys.has(key)) continue;
        if (blocked.has(key.project)) {
          quota = true;
          continue;
        }
        signal?.throwIfAborted();
        let response: Response;
        try {
          response = await send(model, key.secret);
        } catch (error) {
          signal?.throwIfAborted();
          if (!(error instanceof TypeError) && !(error instanceof Error && error.name === 'TimeoutError')) throw error;
          temporary = true;
          break;
        }
        if (response.ok) return { response, model };
        if (response.status === 408 || response.status >= 500) {
          void response.body?.cancel().catch(() => undefined);
          temporary = true;
          if (retriedServiceError) break;
          retriedServiceError = true;
          continue;
        }
        const parsed = providerDetails.safeParse(await response.json().catch(() => null));
        const error = parsed.success ? parsed.data.error : undefined;
        const details = error?.details ?? [];
        if (response.status === 401 || ([400, 403].includes(response.status) &&
          (details.some(detail => detail.reason?.startsWith('API_KEY_')) || /\bAPI key not valid\b/i.test(error?.message ?? '')))) {
          invalidKeys.add(key);
          continue;
        }
        if (response.status === 402 || response.status === 429) {
          const metrics = details.flatMap(({ reason, metadata, violations }) => [reason, metadata?.quota_limit,
            metadata?.quota_metric, ...(violations ?? []).flatMap(item => [item.quotaId, item.quotaMetric])]).join(' ');
          const daily = /per.?day|daily/i.test(`${metrics} ${error?.message ?? ''}`);
          const until = retryAt(response, details.map(detail => detail.retryDelay), daily, clock());
          await db.$queryRaw`INSERT INTO public.ai_feedback_gemini_cooldowns (project,model,retry_at)
            VALUES (${key.project},${model},${until}::timestamptz)
            ON CONFLICT (project,model) DO UPDATE SET retry_at=GREATEST(ai_feedback_gemini_cooldowns.retry_at,EXCLUDED.retry_at)
            RETURNING retry_at`;
          blocked.add(key.project);
          quota = true;
          continue;
        }
        if (response.status === 403 || response.status === 404) continue;
        throw new HttpError(422, 'FEEDBACK_PROVIDER_FAILED', 'Gemini từ chối định dạng yêu cầu nhận xét.');
      }
    }
    if (temporary) throw new HttpError(503, 'FEEDBACK_UNAVAILABLE', 'Dịch vụ chấm AI chưa sẵn sàng. Hãy thử lại sau.');
    if (quota) throw new HttpError(429, 'FEEDBACK_QUOTA_EXHAUSTED', 'Các model Gemini đang dùng đã chạm hạn mức.');
    throw unavailable();
  }

  return { assertConfigured, request };
}

export const geminiFeedbackPilot = createGeminiFeedbackPilot({
  keys: env.GEMINI_FEEDBACK_FREE_TIER_CONFIRMED
    ? configuredKeys(env.GEMINI_API_KEY, env.GEMINI_FEEDBACK_PROJECT_KEYS) : [],
});
