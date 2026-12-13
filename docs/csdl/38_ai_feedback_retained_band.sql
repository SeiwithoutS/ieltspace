begin;

-- Giữ band do AI chấm sau khi nội dung bài hết hạn lưu. Chỉ chứa số điểm, không có nhận xét,
-- dẫn chứng hay nội dung bài: {"at": "<thời điểm hoàn tất>", "overallBand": 6.5,
-- "groups": [{"sectionNumber": 1, "band": 6.5, "criteria": [{"code": "LEXICAL_RESOURCE", "score": 7}]}]}.
-- Worker ghi cột này khi chuyển job COMPLETED sang EXPIRED; ràng buộc details = '{}' của job hết hạn giữ nguyên.
alter table public.ai_feedback_jobs
  add column if not exists retained_band jsonb;

comment on column public.ai_feedback_jobs.retained_band is
  'Band AI giữ lại sau khi job hết hạn (band tổng, band từng phần, điểm từng tiêu chí; không có nhận xét hay nội dung). Null nếu job chưa hết hạn hoặc chưa có band.';

commit;
