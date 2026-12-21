# Tiến độ cập nhật media, bài mẫu và từ vựng ngày 21/12/2026

## Phạm vi và trạng thái

Đợt này bao gồm rà soát nơi lưu đề và bài làm, cập nhật thư viện bài mẫu (SAMPLE-01), bổ sung từ vựng và ngừng dùng kho ghi âm cũ của Cloudflare R2.

| Hạng mục | Kết quả đến cuối ngày 21/12 |
|---|---|
| Bài mẫu Writing và Speaking | Đã công bố thêm 3 bài Speaking với 7 tệp MP3. Cả 8 bài đều có ảnh bìa và nhãn chủ đề tiếng Anh. Người học xem được 5 bài, 3 bài còn ở trạng thái nháp. |
| Từ vựng | Đã công bố 3 bộ mới. Tổng cộng 5 bộ có ảnh đại diện, 133 từ có cả ảnh và đường dẫn phát âm. |
| Kho ghi âm cũ | Đã xóa tệp kiểm thử duy nhất. Bucket `ieltspace-recordings-dev` vẫn tồn tại và đang trống do Cloudflare từ chối quyền xóa bucket. |
| Mã nguồn | Đã sửa và kiểm thử backend trên nhánh `THuong`. Chưa triển khai bản sửa này lên Render. Không sửa frontend. |

Các thay đổi nội dung do tài khoản quản lý thực hiện đã được ghi vào cơ sở dữ liệu và kho media. Đã kiểm tra phần công khai qua API Render và giao diện Vercel ở vai trò khách. Việc đẩy mã lên Git không yêu cầu nhập lại dữ liệu hoặc tải lại tệp.

## Công việc đã thực hiện

### Bài mẫu và âm thanh

Nhập nội dung từ cột A–K của sheet `Speaking`. Dùng số thứ tự ở cột L để gắn từng tệp vào đúng câu trả lời, sau đó kiểm tra và công bố bài.

| Bài đã công bố | Part | Band | Ô trên sheet | MP3 theo thứ tự câu | Dung lượng (byte) |
|---|---|---|---|---|---:|
| S101 · [Films](https://ieltspace-omega.vercel.app/#SampleSpeaking?id=5a3f79bc-8154-4a14-9a1f-34a6d2d5ab04) | 1 | 7.5 | L2, L3, L4 | 1, 2, 3 | 468.352 |
| S201 · [A TV show that made me laugh](https://ieltspace-omega.vercel.app/#SampleSpeaking?id=35b6301e-5c54-48f0-b632-2d92d02179ba) | 2 | 8.0 | L11 | 4 | 904.682 |
| S301 · [Television and entertainment](https://ieltspace-omega.vercel.app/#SampleSpeaking?id=4fcee52e-964d-40ea-bd9f-fb6f4bfe8c93) | 3 | 7.5 | L14, L15, L16 | 5, 6, 7 | 939.809 |
| **Tổng cộng** | | | | **7 tệp** | **2.312.843** |

- Bảy tệp mới chiếm khoảng 2,31 MB. Kho `sample-assets` cho phép `audio/mpeg` và giới hạn mỗi tệp ở 52.428.800 byte. Giữ nguyên tệp WAV của bài có sẵn.
- Bổ sung 8 ảnh bìa WebP. Đổi “Phim ảnh” thành “Films” và “Truyền hình” thành “Television”. Giữ nguyên câu trả lời và trạng thái của 3 bài nháp.

### Bộ từ vựng

Đợt đầu có 66 từ. Sau khi thêm 72 từ, kiểm tra được 138 từ. Đã gỡ 5 từ thiếu phát âm khỏi hai bộ cũ, còn **133 từ** trong cả bản nháp và bản công khai.

| Bộ | Số từ cuối đợt | Thay đổi |
|---|---:|---|
| Education | 15 | Thêm ảnh đại diện, gỡ `alumni`. |
| Environment | 46 | Sửa “Enviroment” thành “Environment”, giữ ảnh đại diện, gỡ `heatwave`, `packaging`, `composting` và `fertiliser`. |
| Transport | 24 | Nhập từ `03-transport.csv`, thêm ảnh đại diện và công bố. |
| Technology | 24 | Nhập từ `09-technology.csv`, thêm ảnh đại diện và công bố. |
| Health | 24 | Nhập từ `10-health.csv`, thêm ảnh đại diện và công bố. |

- Bổ sung 19 ảnh còn thiếu cho Environment và giữ 47 ảnh có sẵn của hai bộ cũ tại thời điểm rà soát. Ghi nguồn ảnh và sử dụng R2 cho các ảnh minh họa tự tạo.
- Chọn 24 từ mỗi chủ đề từ thư mục `CSV_UTF8` trong gói 14 chủ đề. Giữ thông tin từ loại, IPA, ví dụ song ngữ và CEFR. Ba từ `harbour`, `digitise`, `counselling` dùng phát âm của các dạng chính tả Mỹ tương ứng `harbor`, `digitize`, `counseling`.
- Chỉ gỡ 5 từ khỏi bộ sau khi kiểm tra nguồn phát âm thay thế. Giữ mã và thứ tự tương đối của các từ còn lại, bảo toàn dữ liệu cá nhân, gồm lượt yêu thích `heatwave` đã có.

### Nơi lưu media và bài làm

| Dữ liệu | Kho và quyền truy cập | Cách đối chiếu |
|---|---|---|
| Ảnh và audio của đề | Supabase `exam-assets` công khai, thư mục `exam-skills/{skillId}/` | Đối chiếu đường dẫn trong `exam_sections`, `exam_sections.content.images[].path` và `question_groups`. Có 6 audio và 12 ảnh khi rà soát. |
| Bìa bộ đề | Supabase `exam-covers` công khai | Kho trống. Hai bộ đề dùng bìa có sẵn qua `exam_sets.cover_url`. |
| Ghi âm bài làm Speaking | Supabase `speaking-recordings` riêng tư, thư mục `speaking/{userId}/{attemptId}/` | `submission_contents.audio_path` trỏ tới tệp. Trình duyệt dùng IndexedDB `ieltspace-recordings` để lưu tạm. |
| Bài làm Writing | Cơ sở dữ liệu | Nội dung văn bản nằm ở `submission_contents.text_content`. |
| Ảnh bìa và audio bài mẫu | Supabase `sample-assets` riêng tư, thư mục `samples/{sampleId}/{kind}/` | `sample_media_assets` lưu kho và đường dẫn. API cấp liên kết có thời hạn cho nội dung được phép xem. |
| Ảnh đại diện và từ vựng | Cloudflare R2 và các nguồn media bên ngoài | Giữ tích hợp R2 cho ảnh đại diện và từ vựng. |

Trước khi thêm các bài và bìa mới, metadata Supabase Storage ghi nhận 45 tệp với tổng dung lượng 45.240.424 byte trên toàn dự án. Số này chỉ phản ánh thời điểm khảo sát ban đầu.

### Ngừng dùng kho ghi âm R2 cũ

- Xác minh tệp duy nhất ở `_storage-check/{uuid}.wav` trùng từng byte với mẫu kiểm thử im lặng dài 10 ms, dung lượng 204 byte. Đã xóa có điều kiện theo ETag.
- Gỡ `R2_RECORDINGS_BUCKET` khỏi cấu hình backend, cấu hình mẫu và môi trường local. Cập nhật tích hợp R2, script kiểm tra, luồng xóa tài khoản, kiểm thử và tài liệu API.
- Khi xóa tài khoản, backend chỉ xóa ghi âm trên Supabase nếu đường dẫn thuộc đúng `speaking/{userId}/`. Nếu đường dẫn sai hoặc thuộc người khác, tác vụ dọn dữ liệu vẫn ở trạng thái chờ xử lý.

## Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Đối chiếu đề và bài làm | Supabase | Khớp 9/9 đường dẫn riêng biệt của đề công khai và 25/25 bản ghi âm có trạng thái `UPLOADED`, gồm cả chủ sở hữu. |
| Kiểm tra audio bài mẫu | API Render và Supabase | Cả 7 MP3 tải qua liên kết có thời hạn đều khớp từng byte với tệp gốc. API công khai chặn truy cập bài nháp. |
| Kiểm tra thư viện | Chrome, Vercel | Tải được 5/5 bìa bài mẫu công khai và 5/5 ảnh đại diện bộ từ. |
| Đối chiếu từ vựng | Chrome, API Render và cơ sở dữ liệu | Trước khi gỡ 5 từ, tải được 138/138 ảnh. Sau khi gỡ, giao diện hiển thị 15 và 46 từ ở hai bộ cũ. Bản nháp và công khai khớp nhau, 133/133 từ có trường ảnh và audio. |
| Kiểm tra kho R2 cũ | Cloudflare R2 | Xóa tệp trả về HTTP 204. Kiểm tra lại tệp trả về 404. Danh sách đối tượng trống, không có phiên tải nhiều phần đang chờ hoặc tham chiếu cũ trong hàng đợi. `DeleteBucket` trả về 403 `AccessDenied`. |
| Kiểm tra mã nguồn | Local | `npm run typecheck`, `npm run build`, `node --check scripts/check-r2.mjs` trong backend và `git diff --check` đều đạt. |
| Kiểm thử backend | Local, PGlite cô lập | 59 kiểm thử đạt, 0 lỗi, 1 kiểm thử bản nháp từ vựng bị bỏ qua do cần cơ sở dữ liệu kiểm thử riêng. |

## Phần còn mở

- Bucket R2 cũ vẫn trống và chưa xóa được. Chưa chỉnh biến môi trường trên Render hoặc xác minh luồng xóa tài khoản với mã mới trên máy chủ.
- Hai phiên bản Writing Task 1 của Test 1 trong *IELTS Actual Tests Vol 1* cùng tham chiếu một ảnh bị thiếu. Bản v1 đã lưu trữ (`ARCHIVED`), bản v2 đang ẩn (`HIDDEN`). Các đề đang công khai không bị ảnh hưởng.
- Chưa nghe thủ công toàn bộ 133 mục phát âm. Khả năng tải media bên ngoài còn phụ thuộc nhà cung cấp.

## Bước tiếp theo

1. Dùng quyền quản trị Cloudflare để kiểm tra lại bucket `ieltspace-recordings-dev` vẫn trống trước khi xóa. Giữ nguyên các kho R2 đang phục vụ ảnh đại diện và từ vựng.
2. Khi triển khai backend, gỡ `R2_RECORDINGS_BUCKET` trên Render nếu còn, giữ `STORAGE_BUCKET_RECORDINGS` của Supabase. Kiểm thử lại thao tác ghi âm và dọn dữ liệu bằng tài khoản thử nghiệm.
3. Khôi phục ảnh bị thiếu trước khi dùng lại hai phiên bản đề Writing. Chạy lại kiểm thử đã bỏ qua khi có cơ sở dữ liệu riêng.

## Tài liệu và cách tái hiện

- Mở [Thư viện bài mẫu](https://ieltspace-omega.vercel.app/#SampleLibrary) ở chế độ khách. Đối chiếu bìa, nhãn chủ đề và thứ tự phát âm thanh theo bảng S101, S201, S301. Có thể kiểm tra [danh sách Speaking qua API](https://ieltspace.onrender.com/api/samples?skill=SPEAKING).
- Vào [Từ vựng](https://ieltspace-omega.vercel.app/#Vocab), đối chiếu từng bộ với [danh sách qua API](https://ieltspace.onrender.com/api/vocabulary/sets) và thử phát âm một số từ.
- Tra cứu [SAMPLE-01](../TASKS.md), [hợp đồng API](../API.md), [dịch vụ nhập bài](../../backend/src/modules/samples/sample-import.service.ts), [dịch vụ media](../../backend/src/modules/samples/sample-assets.service.ts) và [luồng xóa tài khoản](../../backend/src/modules/users/account-deletion.ts).
- Tham khảo [hướng dẫn xóa bucket của Cloudflare](https://developers.cloudflare.com/r2/buckets/delete-buckets/).
