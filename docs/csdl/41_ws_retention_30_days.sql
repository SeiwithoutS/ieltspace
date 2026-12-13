begin;

set local lock_timeout = '5s';

insert into public.system_settings (key, value, description)
values ('submission_retention_days', '30'::jsonb, 'Hạn lưu nội dung (ngày)')
on conflict (key) do update set value = excluded.value, updated_at = now()
where system_settings.value is distinct from excluded.value;

-- Khóa các bài còn hạn trước khi đọc mốc công bố và gia hạn.
with eligible as (
  select s.id, s.completed_at
  from public.skill_attempts s
  join public.exam_skills e on e.id = s.exam_skill_id
  where e.skill in ('WRITING', 'SPEAKING')
    and s.status = 'COMPLETED' and s.completed_at is not null
    and s.content_status in ('AVAILABLE', 'HELD')
    and s.content_deleted_at is null and s.content_expires_at > statement_timestamp()
  for update of s
), deadlines as (
  select a.id, a.completed_at + interval '720 hours' as original,
    coalesce((
      select max(r.published_at)
      from public.grading_requests g
      join public.grading_reviews r on r.grading_request_id = g.id
      where g.skill_attempt_id = a.id and g.status = 'COMPLETED' and r.status = 'PUBLISHED'
    ), a.completed_at) + interval '720 hours' as effective
  from eligible a
)
update public.skill_attempts s
set initial_expires_at = greatest(s.initial_expires_at, d.original),
    content_expires_at = greatest(s.content_expires_at, d.effective)
from deadlines d
where s.id = d.id and (s.initial_expires_at is null or s.initial_expires_at < d.original
  or s.content_expires_at < d.effective);

commit;
