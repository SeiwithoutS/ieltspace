begin;

create table public.listening_transcription_jobs (
  id uuid primary key,
  actor_id uuid not null references public.users(id) on delete cascade,
  skill_id uuid not null references public.exam_skills(id) on delete cascade,
  section_no integer not null check (section_no between 1 and 4),
  audio_path text not null,
  status text not null check (status in ('processing','done','error')),
  paragraphs jsonb,
  created_at timestamptz not null default now(),
  unique (actor_id, skill_id, section_no, audio_path),
  check ((status = 'done') = (paragraphs is not null))
);
create index listening_transcription_expiry on public.listening_transcription_jobs(created_at);
alter table public.listening_transcription_jobs enable row level security;
revoke all on public.listening_transcription_jobs from public, anon, authenticated;

commit;
