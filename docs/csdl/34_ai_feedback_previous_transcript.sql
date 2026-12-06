begin;

alter table public.ai_feedback_jobs
  add column previous_transcript jsonb,
  add constraint ai_feedback_previous_transcript_check check (
    previous_transcript is null or (
      mode = 'SPEAKING_AUDIO' and status <> 'EXPIRED'
      and coalesce(jsonb_typeof(previous_transcript -> 'result') = 'object', false)
    )
  );

commit;
