import type { Prisma } from '@prisma/client';
import { HttpError } from '../../utils/http.js';

export const weeklyGradingCredits = 5;

export async function weekWindow(db: Prisma.TransactionClient, at: Date) {
  const [week] = await db.$queryRaw<{ monday: string; start: Date; end: Date; bonusEnd: Date }[]>`
    WITH w AS (SELECT date_trunc('week', ${at}::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS monday)
    SELECT monday::text AS monday, monday::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh' AS start,
      (monday+7)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh' AS "end",
      (monday+14)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh' AS "bonusEnd" FROM w`;
  return week;
}

export async function claimGradingCredit(tx: Prisma.TransactionClient, userId: string, now: Date) {
  const week = await weekWindow(tx, now);
  await tx.$executeRaw`INSERT INTO public.support_credits(user_id,credit_type,week_start,valid_from,expires_at,weekly_slot)
    SELECT ${userId}::uuid,'FREE_WEEKLY',${week.monday}::date,${week.start}::timestamptz,${week.end}::timestamptz,slot
    FROM generate_series(1,${weeklyGradingCredits}::int) AS slot ORDER BY slot
    ON CONFLICT (user_id,week_start,weekly_slot) WHERE credit_type='FREE_WEEKLY' DO NOTHING`;
  const [used] = await tx.$queryRaw<{ id: string }[]>`
    UPDATE public.support_credits SET used_at=${now}::timestamptz WHERE id=(SELECT id FROM public.support_credits
      WHERE user_id=${userId}::uuid AND used_at IS NULL AND valid_from<=${now}::timestamptz AND expires_at>${now}::timestamptz
        AND (credit_type='BONUS' OR week_start=${week.monday}::date)
      ORDER BY expires_at,credit_type='FREE_WEEKLY' DESC,weekly_slot,id LIMIT 1 FOR UPDATE) RETURNING id`;
  if (!used) throw new HttpError(409, 'NO_GRADING_CREDIT', 'Bạn đã hết lượt hỗ trợ chấm còn hiệu lực.');
  return used.id;
}
