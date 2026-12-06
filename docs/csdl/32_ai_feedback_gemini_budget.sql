-- Sau 31. Bộ đếm dùng chung cho các worker thử và API nhận xét mẫu.
begin;

create table if not exists public.ai_feedback_gemini_budget (
  singleton boolean primary key default true check (singleton),
  reserved_requests integer not null default 0,
  reserved_tokens integer not null default 0,
  reserved_audio_seconds integer not null default 0,
  reported_tokens bigint not null default 0
);
insert into public.ai_feedback_gemini_budget (singleton) values (true) on conflict do nothing;

create table if not exists public.ai_feedback_gemini_cooldowns (
  project text not null,
  model text not null,
  retry_at timestamptz not null,
  primary key (project, model)
);

alter table public.ai_feedback_gemini_budget enable row level security;
alter table public.ai_feedback_gemini_cooldowns enable row level security;
revoke all on public.ai_feedback_gemini_budget, public.ai_feedback_gemini_cooldowns from public, anon, authenticated;

commit;
