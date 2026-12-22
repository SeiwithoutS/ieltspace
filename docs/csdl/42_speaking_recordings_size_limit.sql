begin;

-- Link tải lên ký sẵn không tự giới hạn dung lượng: đặt giới hạn tại bucket bản ghi Speaking.
-- 25 MiB khớp RECORDING_MAX_BYTES ở backend.
update storage.buckets
set file_size_limit = 26214400
where id = 'speaking-recordings';

commit;
