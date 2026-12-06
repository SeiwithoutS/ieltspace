begin;

alter table public.ai_feedback_jobs
  add column transcript_rows jsonb,
  add constraint ai_feedback_transcript_rows_check check (
    transcript_rows is null or (
      mode = 'SPEAKING_TRANSCRIPT' and status in ('PROCESSING','RETRY_SCHEDULED','FAILED')
      and jsonb_typeof(transcript_rows) = 'array'
    )
  ) not valid;

alter table public.ai_feedback_jobs validate constraint ai_feedback_transcript_rows_check;

commit;
