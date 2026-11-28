# 28/11/2026: Màn làm bài Listening và Reading dùng đề thật

## Đã làm

- `TestTopbar`: thêm nhãn "Đã tự lưu" theo canvas (Reading chỉ hiện giờ) và truyền màu highlight đã chọn ra trang. `TestProgressBar` giữ nguyên.
- Reading và Listening tự lưu nháp trên máy; đồng hồ chỉ chạy khi đề đã tải xong.
- API `GET /api/learner/exam-skills/:id/listening|reading` (vai trò Người học, chỉ đề đã đăng). Không trả đáp án, `hans`, giải thích, bằng chứng, transcript.
- Hai trang dùng chung `components/attempts/lr/LrExamScreen.tsx`. Mở không kèm `examId` thì hiện đề mẫu theo canvas.
- Reading: tô đoạn thật bằng cách quét chữ, ghi chú, đổi màu, xóa; kéo chia cột.
- Listening: trình phát hai chế độ, Real Test phát lần lượt các section và nhớ vị trí khi vào lại.

## Tải trước audio

| Cách | Nhận xét |
|---|---|
| Nhiều thẻ `<audio preload="auto">` | Ít mã, nhưng trình duyệt tự quyết lượng tải, thường chỉ tải một phần và tải song song. |
| `<link rel="preload" as="audio">` | Hỗ trợ không đồng đều giữa các trình duyệt. |
| `fetch` tuần tự, giữ blob, cất Cache Storage (**đang dùng**) | Biết chắc file đã đủ, tải từng file một, F5 không tải lại. |
| Service Worker | Làm được cả khi mất mạng từ đầu, nhưng thêm phức tạp, chưa cần. |

Cách đang dùng (`lib/attempts/audio-preload.ts`): section đang nghe phát thẳng từ URL; khi đủ đệm (hoặc sau 8 giây) thì tải các section còn lại, ưu tiên thấp, thử lại 2 lần; không đổi nguồn của audio đang phát. Cache chỉ giữ file của đề đang làm.

Giới hạn: Cache Storage cần HTTPS hoặc localhost; ưu tiên `priority: "low"` chỉ là gợi ý và có trình duyệt bỏ qua; bucket `exam-assets` đang công khai nên ai có URL đều tải được audio. Nếu chuyển sang URL có chữ ký, khóa cache đã bỏ phần query.

## Đã kiểm

- Frontend `npm run build` đạt. Test mới: `audio-preload`, `lr-exam`. `vocabulary-import.test.mjs` lỗi từ trước (import thiếu đuôi file).
- Backend: `lr-learner-content` và `speaking-attempts` đạt. `npm run typecheck` còn lỗi có sẵn ở `modules/users/staff-accounts.ts` (`must_change_password`).
- Edge headless với đề "Cambridge IELTS Academic 18 (Test)": tải trước audio, phát, tự chuyển section, trả lời, highlight, chế độ tối; luồng bắt đầu, tự lưu, F5, nhảy từ hộp nộp bài (API giả lập, dữ liệu đọc từ CSDL).
- Chưa kiểm: đăng nhập thật qua backend đang chạy, Safari và Firefox, mạng chậm, nghe hết cả đề Real Test.

## Nộp bài và chấm (đợt sau cùng ngày)

- `POST /api/learner/lr-attempts` nộp một lần, máy chủ chấm, ghi `attempts`, `skill_attempts`, `attempt_answers` trong một giao dịch; gửi lại cùng `clientAttemptId` trả lượt cũ. `GET /api/learner/lr-attempts/:id` trả kết quả của chính mình kèm đáp án. Không đổi schema.
- Thi thật ghi `FULL_SKILL` (band), Practice ghi `SECTION` (tỷ lệ đúng).
- `ResultLR?attempt=<id>` hiện kết quả thật; nộp lỗi thì giữ bài để nộp lại.
- Hộp bắt đầu cho Reading Practice chọn nhiều passage; hộp nộp hiện đúng phần đã chọn.
- Đã kiểm: test `lr-grading`; câu lệnh ghi chạy trên CSDL thật rồi rollback; luồng nộp, lỗi, nộp lại, trang kết quả trên Edge với API giả lập.

## Còn thiếu

- Thang band: đã chạy [28_du_lieu_thang_band_lr.sql](../csdl/28_du_lieu_thang_band_lr.sql) trên CSDL chung ngày 28/11 (3 dòng, mỗi dòng 17 khoảng). Lượt nộp trước đó không được tính lại.
- Lượt chỉ được tạo lúc nộp. Máy chủ chưa giữ giờ và chưa lưu định kỳ (BR-ATTEMPT-001, ATT-01); thời gian làm do client gửi.
- Trang kết quả hiện transcript (cả hai chế độ, bố cục hai cột theo section) và đoạn chứa đáp án đã nhập. Lời giải từng câu chưa nhập trong đề nên hiện "Đang cập nhật". Đề Cambridge 18 mới đánh dấu đoạn cho 7 câu.
- Canvas chưa vẽ giao diện làm bài cho TFNG/YNNG, matching, MCQ chọn nhiều, summary có danh sách từ, bảng; đang ghép từ thành phần của canvas, cần duyệt.
- Bảng và dạng gắn nhãn không dùng chữ cái chưa thử với dữ liệu thật; gắn nhãn chưa đặt ô lên đúng vị trí trên hình.
