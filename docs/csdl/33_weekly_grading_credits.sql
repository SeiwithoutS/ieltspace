-- Sau 32. Giữ lượt tuần hiện có ở ô số 1.
begin;

alter table public.support_credits
  add column weekly_slot smallint not null default 1 check (weekly_slot between 1 and 5);
create unique index grading_credit_per_week_slot on public.support_credits(user_id, week_start, weekly_slot)
  where credit_type='FREE_WEEKLY';
drop index public.one_free_credit_per_week;

alter table public.ai_feedback_jobs
  add column used_credit_id uuid unique references public.support_credits(id) on delete set null;

commit;
