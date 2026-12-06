begin;

alter table public.ai_feedback_jobs
  drop constraint ai_feedback_jobs_skill_attempt_id_key,
  drop constraint ai_feedback_jobs_mode_check,
  add constraint ai_feedback_jobs_attempt_mode_key unique (skill_attempt_id, mode),
  add constraint ai_feedback_jobs_mode_check
    check (mode in ('WRITING_TEXT', 'SPEAKING_TRANSCRIPT', 'SPEAKING_AUDIO', 'SPEAKING_AZURE'));

commit;
