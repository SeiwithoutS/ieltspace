-- AI-WS-03. Sau 30. Lease phục hồi tác vụ và số lần đã nhận dùng chung giữa các worker.
begin;

alter table public.ai_feedback_jobs
  add column if not exists lease_until timestamptz,
  add column if not exists run_count integer not null default 0 check (run_count >= 0);

create index if not exists ai_feedback_jobs_ready on public.ai_feedback_jobs(created_at, id)
  where status in ('QUEUED','RETRY_SCHEDULED','PROCESSING');

commit;
