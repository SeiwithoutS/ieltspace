begin;

alter table public.ai_feedback_jobs
  drop constraint ai_feedback_jobs_mode_check,
  drop constraint ai_feedback_jobs_check1,
  add constraint ai_feedback_jobs_mode_check check (
    mode in ('WRITING_TEXT', 'SPEAKING_TRANSCRIPT', 'SPEAKING_AUDIO', 'SPEAKING_AZURE', 'SPEAKING_RETRANSCRIPTION')
  ),
  add constraint ai_feedback_job_state_details_check check (
    case
      when status = 'COMPLETED' and mode = 'SPEAKING_RETRANSCRIPTION'
        then coalesce(details -> 'result' = 'null'::jsonb and jsonb_typeof(details -> 'transcripts') = 'array', false)
      when status = 'COMPLETED' then coalesce(jsonb_typeof(details -> 'result') = 'object', false)
      when status = 'INSUFFICIENT_EVIDENCE' then coalesce(jsonb_typeof(details -> 'result') in ('object','null'), false)
      when status in ('FAILED','RETRY_SCHEDULED') then details ? 'reason' and not (details ? 'result')
      else details = '{}'::jsonb
    end
  ),
  add constraint ai_feedback_retranscription_no_credit check (
    mode <> 'SPEAKING_RETRANSCRIPTION' or used_credit_id is null
  );

commit;
