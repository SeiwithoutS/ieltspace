# Tiến độ rà soát và nghiệm thu IELTSpace ngày 05/12/2026

## Phạm vi và trạng thái

Rà repo IELTSpace trên nhánh `THuong`, ưu tiên merge `a80339d` (PR #32, so với cha thứ nhất `253f90d`). PR gộp trang Hồ sơ và tiến độ, thêm cắt avatar, thống kê band, onboarding mục tiêu, điểm danh tự động và cookie refresh 48 giờ. Giả định tải MVP có nhiều người học đồng thời và một backend Express. Kiểm tra riêng tình huống nhiều backend cho tác vụ nền. Đã kiểm thử PROFILE-01 cho Người học, Giáo viên và Quản lý. Sau rà soát, đã nghiệm thu avatar trên R2 dev, sửa đồng bộ Mục tiêu hôm nay sau onboarding và nối dữ liệu công khai cho trang Khách. Các thay đổi đã kiểm thử local và chưa triển khai.

## Công việc đã thực hiện

- `PUT /api/auth/me/avatar` ghi JPG/PNG vào bucket R2 riêng tư, giới hạn 5 MiB. Bỏ biến chọn `AVATAR_STORAGE_PROVIDER`. Khi thiếu kết nối R2 hoặc ghi thất bại, API trả `503 AVATAR_UPLOAD_FAILED` và giữ nguyên tham chiếu avatar hiện tại. Trong `.env` local, cả bốn biến R2 cho avatar đều có giá trị. Kiểm tra sự hiện diện của biến không xác nhận quyền truy cập bucket.
- `users.avatar_url` lưu khóa avatar R2 với tiền tố `r2:`. Giữ đọc và dọn khóa Supabase cũ để tài khoản còn ảnh cũ tiếp tục hiển thị ảnh, có thể thay, gỡ hoặc xóa tài khoản theo luồng hiện có.
- Hộp thoại cắt ảnh báo lỗi và cho chọn tệp khác nếu trình duyệt không giải mã được ảnh. Kiểm thử hồ sơ thêm ca R2 lỗi, thiếu cấu hình, đọc và dọn ảnh cũ, xác nhận số lượt ghi avatar vào Supabase bằng 0. Mở rộng kiểm thử tích hợp cho `bandAverages` trên SQL thực thi bằng PGlite.
- Rà luồng từ giao diện qua API và nơi lưu dữ liệu. Đọc cấu hình build/triển khai, điểm vào backend/frontend, các route xác thực, hồ sơ, đề thi và lượt làm, mục tiêu/Flashcard, chấm bài, bài mẫu, từ vựng và các tiến trình nền. Dùng bộ kiểm thử dự án để kiểm tra hồi quy ở các module ngoài PR #32.
- Khi lưu mục tiêu thành công, onboarding dùng sự kiện tiến độ hiện có để báo cho thẻ Mục tiêu hôm nay tải lại dữ liệu.
- Trang Khách đọc bộ đề mới, từ vựng mới và số đề đã công bố theo kỹ năng qua các API công khai hiện có. Reading, Listening và bài mẫu tiếp tục dùng luồng đọc công khai. Lượt bấm lưu từ của Khách mở trang đăng nhập.

## Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| `npm run typecheck` và `npm run build` backend | Local | Đạt. |
| `npm run build` frontend và bộ test frontend qua loader `tsx` | Local | Build đạt, 196/196 test đạt. Vite báo `attempt-sync.ts` được import cả tĩnh lẫn động. |
| Bộ test backend chạy cô lập với `SAMPLE_TEST_PGLITE_MODULE` | Local, PGlite và dịch vụ mô phỏng | 118 đạt, 5 bỏ qua do thiếu môi trường chuyên biệt, 0 lỗi trong nhóm này. Có các ca avatar ba vai trò, check-in, chấm bài, W/S, L/R, bài mẫu, từ vựng và quản trị tài khoản. |
| `learner-study.integration.mjs` | PGlite | 7/30 ngày trả cùng band trung bình toàn thời gian. Bao gồm band 0 và điểm Reading ngoài 7 ngày, loại bài luyện theo phạm vi và W/S chưa công bố. |
| Hồ sơ, avatar và onboarding | Edge headless, bản build và API mô phỏng | Alias `StudentHome`, biểu đồ đổi 7/30 ngày, PNG hỏng, thu phóng/căn bằng phím, upload PNG 512 × 512, lỗi `503` và thử lại, F5, gỡ ảnh và trả focus đều đã thử. Viewport 375 × 812 (tối), 768 × 900, 1366 × 768, 812 × 375. Onboarding lưu được và điểm danh tự động gửi một lần. Ca kiểm tra sau bản sửa xác nhận thẻ mục tiêu cập nhật ngay. |
| Cookie refresh | Local, kiểm tra tùy chọn do `setRefreshCookie` truyền xuống Express | 172.800.000 ms và HttpOnly. |
| `exam-editor-services`, `exam-history`, `exams-services` | Cấu hình mặc định trước khi chuyển sang bộ cô lập | 5 ca không chạy được do kết nối PostgreSQL mặc định thất bại. Ba tệp này bị loại khỏi lượt cô lập. |
| Upload, F5 và gỡ avatar | Edge, Express local, R2 dev thật, hồ sơ/xác thực thử cô lập | R2 PUT `200`. Ảnh 512 × 512 tải lại qua URL ký đúng bucket sau F5. R2 DELETE `204` và URL cũ trả `404`. |
| Lưu mục tiêu onboarding | Edge, bản build và API thử | Thẻ Mục tiêu hôm nay đổi từ chưa đặt sang số phiên còn lại ngay sau khi lưu. F5 vẫn hiện mục tiêu đã lưu. |
| Trang giới thiệu Khách | Edge, API Express đọc dữ liệu thật | Hiển thị 1 bộ đề, 3 từ mới và 2 bài mẫu đã công bố lúc thử. Đối chiếu số đề kỹ năng với phản hồi API. Mở đúng chi tiết bộ đề, kiểm tra liên kết từ vựng và nút lưu từ dẫn tới đăng nhập. |
| Backend typecheck, `learner-profile` và `learner-study` | Local, PGlite và Auth mô phỏng | Typecheck đạt. 6/6 test đạt. |

## Phần còn mở

### Rà commit `a80339d`

1. **Thẻ mục tiêu trong Hồ sơ có thể giữ giá trị cũ.** Sau lần lưu trong trang Hồ sơ, `GoalCards` ưu tiên state `local` cho đến khi rời trang, kể cả khi focus tab đã tải mục tiêu mới hơn do thiết bị khác lưu. Biểu đồ và thẻ mục tiêu có thể hiển thị hai giá trị. Lần lưu tiếp theo có thể gửi lại trường cũ. Dùng một bản mục tiêu có thẩm quyền cho cả biểu đồ và form, cập nhật nó từ phản hồi ghi và đọc. [GoalCards.tsx](../../frontend/src/components/profile/GoalCards.tsx#L89) · [Profile.tsx](../../frontend/src/pages/account/Profile.tsx#L29).
2. **Trang chủ gọi thừa API tiến độ.** Edge ghi nhận 6 GET `/learner/progress` trong lần mở trang của tài khoản mới có tự điểm danh và lưu onboarding. Ba nơi đọc riêng (`AutoCheckIn`, `OnboardingGoals`, `StudyProgress`), rồi tiếp tục tải khi có sự kiện điểm danh. Dùng chung yêu cầu đang chạy và dữ liệu tiến độ theo tài khoản. Số bản ghi điểm danh vẫn được PostgreSQL giới hạn một ngày một lượt. [AutoCheckIn.tsx](../../frontend/src/components/learner/AutoCheckIn.tsx#L5) · [study-overview.ts](../../frontend/src/lib/learner/study-overview.ts#L116).
3. **Biểu đồ chỉ cung cấp chi tiết từng ngày khi rê chuột.** Phần cột và tooltip bị ẩn khỏi trình đọc màn hình, cột cũng không nhận focus. Người dùng bàn phím hoặc thiết bị cảm ứng khó đọc số phiên từng ngày. Thêm cách xem số liệu theo ngày dùng được với bàn phím và chạm. [ActivityPanel.tsx](../../frontend/src/components/profile/ActivityPanel.tsx#L52) · [profile-panels.css](../../frontend/src/components/profile/profile-panels.css#L51).
4. **Truy vấn band gửi cả lịch sử từ PostgreSQL sang Node cho mỗi lần đổi bộ lọc.** Với người học tích lũy nhiều lượt, bộ lọc 7/30 ngày vẫn sắp xếp và chuyển mọi band, trong khi API chỉ trả trung bình, số lượt và hai band gần nhất. Tính thống kê và lấy hai dòng cần thiết ngay trong SQL. Số liệu kiểm thử đúng với fixture, chưa đo hiệu năng ở lịch sử lớn. [study-overview.ts](../../backend/src/modules/learner/study-overview.ts#L229).

### Rà toàn dự án

5. **Ba tệp test đề thi ghi dữ liệu vào DB theo cấu hình mặc định.** Chạy cả thư mục test có thể gọi cơ sở dữ liệu cấu hình cho ứng dụng và yêu cầu ID Quản lý có sẵn. Các ca này nên nhận URL riêng cho DB thử cùng tài khoản fixture. [config.ts](../../backend/src/config.ts#L1) · [exams-services.test.mjs](../../backend/tests/exams-services.test.mjs#L28).
6. **Tác vụ tạo transcript mất khi tiến trình backend khởi động lại.** API tạo tác vụ giữ trạng thái trong `Map`. Sau restart hoặc khi polling đến replica khác, tác vụ có thể trả 404. Nếu chạy nhiều instance hoặc cần tiếp tục sau restart, lưu trạng thái tác vụ ở nơi các instance cùng truy cập. [transcription-jobs.service.ts](../../backend/src/modules/exams/transcription-jobs.service.ts#L22).
7. **Mã frontend còn dư sau khi gộp trang.** `getStudyGoals`, `getStudyActivityCalendar` và `LearnerActivityCalendar` chưa có caller. `App.resolve` xử lý alias `AvatarMenu` trước khi chọn trang, nên mục lazy `pages.AvatarMenu` trùng với `pages.Profile`. Có thể xóa các mục frontend này sau khi xác nhận đường dẫn cũ vẫn mở đúng. [study-goals.ts](../../frontend/src/lib/auth/study-goals.ts#L15) · [study-overview.ts](../../frontend/src/lib/learner/study-overview.ts#L73) · [pages.ts](../../frontend/src/app/pages.ts#L8).

Đã xác nhận upload, đọc sau F5 và gỡ trên `ieltspace-avatars-dev`. Kết quả này dùng hồ sơ và xác thực cô lập. Nghiệm thu Auth/Email/Google thật và kiểm thử tải đồng thời còn mở. Phạm vi rà soát tập trung vào các luồng chính và phần thay đổi trong PR.

## Bước tiếp theo

1. Kiểm tra đồng bộ mục tiêu giữa các tab và thiết bị khi tiếp tục xử lý lỗi thẻ mục tiêu trong Hồ sơ.
2. Lặp lại ca upload, F5 và gỡ avatar với cấu hình R2 của môi trường triển khai khi phát hành.

## Tài liệu và cách tái hiện

- [Hợp đồng API hồ sơ](../API.md#hồ-sơ-cá-nhân) · [PROFILE-01](../TASKS.md) · [Báo cáo gộp hồ sơ trước đó](2026-12-05-gop-ho-so-tien-do.md).
- Sau khi build backend, chạy `node --test tests/learner-profile.test.mjs tests/learner-band-averages.test.mjs` trong `backend`. Với PGlite local, đặt `SAMPLE_TEST_PGLITE_MODULE` là đường dẫn tệp `dist/index.js` của package và chạy `node --test tests/learner-study.integration.mjs`.
