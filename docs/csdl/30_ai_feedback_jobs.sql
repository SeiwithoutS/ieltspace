-- AI-WS-02. Sau 26. Chỉ backend đọc và ghi dữ liệu job AI.
begin;

create table if not exists public.ai_feedback_jobs (
  id uuid primary key default gen_random_uuid(),
  skill_attempt_id uuid not null unique references public.skill_attempts(id) on delete cascade,
  exam_skill_id uuid not null references public.exam_skills(id),
  rubric_rule_id uuid references public.grading_rules(id),
  mode text not null check (mode in ('WRITING_TEXT','SPEAKING_TRANSCRIPT','SPEAKING_AUDIO')),
  sections integer[] not null check (
    cardinality(sections) > 0 and array_position(sections, null) is null and
    sections <@ (case when mode = 'WRITING_TEXT' then array[1,2] else array[1,2,3] end)
  ),
  status text not null default 'QUEUED' check (status in
    ('QUEUED','PROCESSING','RETRY_SCHEDULED','FAILED','EXPIRED','COMPLETED','INSUFFICIENT_EVIDENCE')),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  revision integer not null default 0 check (revision >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    case
      when status = 'COMPLETED' then coalesce(jsonb_typeof(details -> 'result') = 'object', false)
      when status = 'INSUFFICIENT_EVIDENCE' then coalesce(jsonb_typeof(details -> 'result') in ('object','null'), false)
      when status in ('FAILED','RETRY_SCHEDULED') then details ? 'reason' and not (details ? 'result')
      else details = '{}'::jsonb
    end
  )
);

alter table public.ai_feedback_jobs enable row level security;
revoke all on public.ai_feedback_jobs from public, anon, authenticated;

commit;
