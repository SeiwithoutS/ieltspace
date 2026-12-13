begin;

alter table public.teacher_permissions
  alter column max_pending set default 10;

commit;
