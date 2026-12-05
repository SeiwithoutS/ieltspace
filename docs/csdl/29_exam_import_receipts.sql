begin;

alter table public.import_batches
  add column if not exists exam_receipt jsonb;

commit;
