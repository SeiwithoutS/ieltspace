# Báo cáo tổng hợp toàn dự án IELTSpace · cập nhật 20/12/2026

## Phạm vi và trạng thái

**[Cập nhật 20/12](#luu-ai)** Sau 30 ngày, người học vẫn xem được điểm, nhận xét, gợi ý và dẫn chứng trích nguyên văn của AI. Nội dung gốc áp dụng hạn lưu cũ.

[Đợt 8](#dot-8) và [đợt 9](#dot-9) dùng chung [hướng dẫn triển khai và quản lý lịch dọn](#trien-khai) ở cuối báo cáo.

**[Đợt 9](#dot-9)** đã rà lại mã, sửa lỗi lịch sử điểm, thời hạn đọc bài và phiên đăng nhập. Tổng cộng 434 ca đạt, 0 lỗi và 1 ca bỏ qua. [Báo cáo đồ án Word](../BAO_CAO_DO_AN_IELTSpace.docx) đã cập nhật đến đợt 9. Mã thay đổi từ đợt 8 vẫn nằm trên máy, chưa push hoặc triển khai.

**[Đợt 8](#dot-8)** đã cập nhật backend trên nhánh `THuong`, giữ nguyên giao diện. Render đã lưu đường dẫn kiểm tra sức khỏe. Ba lịch dọn vẫn tắt. Không triển khai mã mới lên hosting trong đợt này.

Rà soát nhánh `THuong` từ `3971e4c` theo bốn vai trò Khách, Người học, Giáo viên và Quản lý. Đã sửa FIX-01 đến FIX-10 trong hai đợt đầu, giữ bố cục giao diện và cách tính lượt. API bổ sung hai trường tùy chọn. Sau hai đợt, đã áp dụng migration 39 lên Supabase chính và kiểm tra lại dịch vụ phiên âm Listening qua hai lần khởi động lại. Đợt 3 đã kiểm thử bốn kỹ năng, chấm AI, chấm giáo viên và áp dụng migration 40 trên Supabase chính. Đợt 4 đã kiểm tra quản lý, tài khoản, phân quyền, nhập đề, hỗ trợ và thông báo trên dữ liệu thử. Đợt 5 đã bổ sung nhập tệp theo tên, thử xác thực và xóa tài khoản giả, tối ưu tiến độ và kiểm tra tiêu chí Speaking. Chưa triển khai ứng dụng.

**Kết quả sau đợt 7** gồm bảy mục R6-01 đến R6-07 đã xử lý và thay đổi hạn lưu theo migration 41. Hạn lưu Writing và Speaking là 30 ngày. Đã gia hạn 11 bài trên Supabase chính. Frontend đạt 214/214 ca. Backend đạt 211/212 ca, bỏ qua một ca JWT thật. Ba lịch dọn dữ liệu vẫn tắt.

<a id="luu-ai"></a>
## Giữ kết quả AI khi hết hạn bài làm · 20/12/2026

### Phạm vi và trạng thái

Áp dụng cho chủ bài luyện Speaking và Writing. Đã sửa và thử trên máy với dữ liệu giả. Giữ nguyên bố cục, cách tính lượt và quyền giáo viên. Không triển khai, không thay đổi cấu hình Render, Supabase hay R2. Cả ba lịch dọn tiếp tục mặc định tắt.

### Công việc đã thực hiện

- Khi hết hạn 30 ngày, người học vẫn thấy điểm đã chấm, tóm tắt, nhận xét từng tiêu chí, nhận xét từng câu Speaking nếu có, lý do thiếu điểm, gợi ý cải thiện và dẫn chứng trích nguyên văn đúng câu hoặc Task. Phiếu giáo viên đã công bố vẫn được ưu tiên ở bảng điểm chính.
- [API](../../backend/src/modules/grading/ai-feedback.service.ts) dùng cùng [quy tắc lọc](../../backend/src/modules/grading/ai-feedback-retention.ts) trước và sau khi dọn. Khi lịch tắt, quá hạn chỉ chặn truy cập nội dung gốc. Khi dọn, job lưu phần phản hồi trong `retained_band.feedback` và xóa dữ liệu nguồn. Dùng cột JSONB của migration 38, không cần thêm bảng hoặc chạy migration mới.
- Dẫn chứng vẫn chứa những câu người học đã viết hoặc nói. Không cấp toàn bài Writing, toàn bộ transcript, tệp, liên kết tải hay đoạn âm thanh qua kết quả hết hạn. Bài chỉ phiên âm không có nhận xét mới. Không gửi lại AI, không trừ thêm lượt.
- Quy tắc này thay phần xóa nhận xét và dẫn chứng trong FIX-01 và FIX-05. Bài đã dọn theo cơ chế chỉ lưu điểm vẫn xem được điểm, không thể khôi phục phần đã mất từ số điểm.

### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Build backend và frontend | Node.js trên máy | Cả hai đạt |
| [Dữ liệu W/S](../../backend/tests/ws-attempts.integration.mjs) và hồi quy backend | PGlite, dữ liệu giả, phản hồi AI giả | 202 đạt, 0 lỗi, 12 bỏ qua. Kiểm tra trước và sau dọn, chạy dọn lặp, quyền chủ bài, tài khoản bị xóa, bài thiếu điểm, bản cũ, toàn văn và mốc nghe không bị trả lại |
| [Đọc và hiển thị kết quả](../../frontend/tests/ai-feedback-retention.test.mjs) và hồi quy frontend | React kết xuất HTML với API giả | 221/221 đạt. Hiển thị trích dẫn từng Task và câu Speaking, từ chối dẫn chứng sai phạm vi, đọc được dữ liệu cũ chỉ còn điểm |

### Phần còn mở

- 11 ca ngoài luồng này yêu cầu cơ sở dữ liệu PostgreSQL thử riêng, 1 ca yêu cầu tài khoản thử Supabase. Chưa kiểm tra bản triển khai hoặc phiên trình duyệt thật.

### Bước tiếp theo

1. Khi phát hành, cập nhật cả frontend và backend. Có thể kiểm tra lại bằng bài thử đã hết hạn mà không bật lịch dọn.

### Tài liệu và cách tái hiện

Xem [BR-CONTENT-002](../BUSINESS_RULES.md), [hợp đồng phản hồi](../intent/hop-dong-phan-hoi-ai-ws-v1.md) và [trang kết quả](../../frontend/src/pages/results/ResultWS.tsx). Chạy `npm run build` trong từng dự án. Với backend, đặt `SAMPLE_TEST_PGLITE_MODULE` tới mô-đun PGlite, tắt gọi nhà cung cấp thật rồi chạy `node --test tests/ws-attempts.integration.mjs`. Từ frontend, chạy `node --import ../backend/node_modules/tsx/dist/loader.mjs --test tests/ai-feedback-retention.test.mjs`.

[Bản Word dùng cho đồ án](../BAO_CAO_DO_AN_IELTSpace.docx) tóm tắt kiến trúc, nghiệp vụ và kết quả cuối. Các bảng theo đợt bên dưới giữ số liệu tại thời điểm kiểm tra. Xem thêm [luồng Speaking từ bản chép lời](#speaking-từ-bản-chép-lời).

## Công việc đã thực hiện

- Đối chiếu PRD, TASKS, quy tắc nghiệp vụ, hợp đồng API, cấu trúc DB và các báo cáo nghiệm thu với mã hiện hành. Kiểm tra kỹ phần chấm vừa thay đổi.
- Kiểm tra các bộ test về tài khoản, đề thi, nhập XLSX, bốn kỹ năng, AI, chấm giáo viên, lượt hỗ trợ, hồ sơ, thông báo, từ vựng, flashcard và bài mẫu. Kiểm thử tự động chỉ bao phủ những tình huống đã có trong bộ test.
- Dùng PostgreSQL 19 riêng trên máy với schema phục vụ kiểm thử, dữ liệu giả và bảng mô phỏng Auth, Storage. Dùng PGlite cho các ca tích hợp tương ứng. Các biến thể chẩn đoán chỉ chạy trong bộ nhớ. Đã dừng và dọn các cụm PostgreSQL tạm.
- Hai bộ kiểm thử ban đầu dùng dữ liệu giả, không gọi nhà cung cấp thật. Kiểm tra bổ sung FIX-07 dùng Supabase chính và một lần gọi Groq với tệp tự tạo, ghi riêng bên dưới.

### Đợt 1 đã hoàn thành

| Mã | Thay đổi | Kết quả xác nhận |
|---|---|---|
| FIX-01 · P1-01 | [Dịch vụ](../../backend/src/modules/grading/ai-feedback.service.ts#L26) và [worker](../../backend/src/modules/grading/ai-feedback-queue.ts#L68) dùng chung quy tắc lưu số điểm khi hết hạn. Chọn kết quả có điểm, kể cả khi chỉ đủ một phần bằng chứng, hoặc kết quả bản chép lời cũ nếu cần | Speaking giữ 7 và 6, Writing một Task giữ band 7 và các điểm tiêu chí, Writing đủ hai Task giữ band 6,5. Bài thiếu ảnh giữ đúng các điểm có căn cứ. Chạy lại không thay đổi số điểm và lượt. Bài chỉ phiên âm không sinh điểm. Quy tắc xóa nhận xét và dẫn chứng của đợt này đã được thay thế [ngày 20/12](#luu-ai) |
| FIX-02 · P1-02 | [Xóa Test](../../backend/src/modules/exams/exam-tests.service.ts#L174) lấy khóa bộ đề trước khi truy vấn điều kiện xóa | [Ca hai kết nối](../../backend/tests/exams-services.test.mjs#L215) thất bại trên mã cũ. Sau sửa, xóa chờ giao dịch công khai rồi trả 409 EXAM_NOT_DELETABLE. Kỹ năng còn ở trạng thái công khai, không có nhật ký xóa. Test có lượt làm bị chặn, Test trống vẫn xóa được |
| FIX-03 · P1-03 | [Bộ test PostgreSQL](../../backend/tests/fixtures/test-database.mjs) kiểm tra URL thử trước khi nạp Prisma. Tạo và dọn tài khoản giả, bỏ phụ thuộc ID quản lý có sẵn. Áp dụng cho đề thi, nhập XLSX và kiểm thử ghi từ vựng | Thiếu URL thử, cả 9 ca ghi dữ liệu được bỏ qua dù đã có DATABASE_URL. 5 trường hợp URL thiếu, sai hoặc ngoài phạm vi bị chặn. Sau khi chạy và thử lại, DB thử còn 0 người dùng và 0 bộ đề |

### Đợt 2 đã hoàn thành trên mã nguồn

| Mã | Phạm vi và thay đổi | Kiểm tra sau sửa |
|---|---|---|
| FIX-04 · P2-01 | [Xóa Test](../../backend/src/modules/exams/exam-tests.service.ts) đánh số liên tiếp trong giao dịch, chỉ đổi tên mặc định. Thêm mới và [nhập XLSX](../../backend/src/modules/exams/exam-import.service.ts) dùng số trống đầu tiên với bộ đề cũ. [Hộp nhập](../../frontend/src/components/exams/WsImportDialog.tsx) kiểm tra theo số thực tế | [Kiểm thử nhập](../../backend/tests/exam-import.integration.mjs) xóa Test 2 trong bốn Test, giữ ID, tên riêng và liên kết phiên bản. Phát hiện đích cũ, thử thêm, nhập vào khoảng trống, gửi lặp và hoàn tác. Không đánh số lại hàng loạt bộ đề thật |
| FIX-05 · P2-02 | [API](../../backend/src/modules/grading/ai-feedback.service.ts) trả `retainedScores` cho chủ bài khi còn điểm. [Trang kết quả](../../frontend/src/pages/results/ResultWS.tsx) ưu tiên điểm giáo viên đã công bố. [Lịch sử và thống kê](../../backend/src/modules/learner/study-overview.ts) tách điểm bài lẻ khỏi trung bình toàn kỹ năng | Kiểm tra trước và sau dọn, dọn lặp, điểm Speaking cũ, Writing lẻ, thiếu bằng chứng và quyền đọc. F5 vẫn thấy điểm Task 2. Từ [ngày 20/12](#luu-ai), API giữ nhận xét và trích dẫn khi hết hạn. Điểm từng bị xóa mà không có bản lưu không thể khôi phục |
| FIX-06 · P2-03 | [Thẻ mục tiêu](../../frontend/src/components/profile/GoalCards.tsx) và biểu đồ dùng chung dữ liệu tiến độ. [API](../../backend/src/modules/learner/study.routes.ts) dùng `editedField` để giữ giá trị mới nhất của thẻ kia khi ghi | Thử hai tab thay đổi lần lượt band và số phiên. Khi trở lại tab đầu, cả hai giá trị khớp. Gửi lặp không tạo thêm dòng lịch sử |
| FIX-07 · P2-04 | [Tác vụ Listening](../../backend/src/modules/exams/transcription-store.ts) dùng PostgreSQL khi có [migration 39](../csdl/39_listening_transcription_jobs.sql). Cùng người tạo, kỹ năng, Section và tệp thì dùng lại tác vụ đang chạy hoặc đã xong trong một giờ. [Hộp phiên âm](../../frontend/src/components/exams/lr-editor/TranscribeModal.tsx) đọc lại trạng thái khi lỗi mạng | [Hai phiên dịch vụ](../../backend/tests/listening-transcription.integration.mjs) cùng DB thử đọc được kết quả. Gửi đồng thời chỉ gọi hàm phiên âm một lần, sai chủ nhận 403, hết hạn nhận 404. Mô phỏng tác vụ treo quá năm phút rồi thử lại. Đã thử thêm qua ba tiến trình backend riêng sau khi áp dụng migration. Dòng hết hạn được dọn ở lần bắt đầu phiên âm tiếp theo |
| FIX-08 · P2-05 | [Lịch dọn dữ liệu](../../backend/src/jobs/content-cleanup.ts) chạy theo từng cờ. Một worker chờ lượt trước kết thúc, thử lại sau tối đa năm phút khi gặp lỗi, đợi lượt đang chạy khi dừng | [Kiểm thử giả lập](../../backend/tests/content-cleanup.test.mjs) khi tắt hết, bật riêng từng lịch và bật cả ba. Kiểm tra thử lại, giữ tệp còn được tham chiếu và không chạy chồng. Giữ tắt trên DB chính |
| FIX-09 | [Nhận xét AI](../../frontend/src/components/grading/AiFeedbackJob.tsx) khôi phục đường phân cách theo kiểu có sẵn | Edge đo được đường liền 1 px giữa các mục. Không đổi bố cục |
| FIX-10 | Giá trị 5 của đợt 2 đã được thay bằng mặc định 10 ở đợt 3 theo quyết định mới | Xem kết quả migration 40 và kiểm thử giới hạn bên dưới |

### Trạng thái Supabase và lịch dọn dữ liệu

- Đã chạy [migration 39](../csdl/39_listening_transcription_jobs.sql) trên Supabase chính `vnssjipyagfqunskgvke` bằng giao dịch đã commit. Không chạy lại tệp tạo bảng trên dự án này. Tác vụ bị gián đoạn cần quản lý chủ động thử lại.
- Đã kiểm tra `ATTEMPT_CLEANUP_WORKER_ENABLED`, `SAMPLE_MEDIA_CLEANUP_WORKER_ENABLED` và `VOCABULARY_IMAGE_CLEANUP_WORKER_ENABLED` đều là `false`. Chỉ khi chủ dự án chọn bật lịch nào mới đặt cờ tương ứng thành `true` và khởi động lại backend. Lịch đã bật chạy lượt đầu lúc khởi động. Đợt này không sửa `.env` và không dọn Supabase/R2 thật.

## Kiểm tra và bằng chứng

<a id="dot-9"></a>

### Đợt 9 · Rà soát toàn dự án ngày 19/12/2026

Phạm vi gồm bốn vai trò, các luồng làm bài, nhập đề, chấm điểm, thống kê, từ vựng, tài khoản, thông báo và hỗ trợ. Đối chiếu mã hiện tại trên nhánh `THuong` từ `468687b` và các thay đổi chưa commit. Giữ bố cục và cách thao tác hiện có. Không đổi hạn lưu, bật lịch dọn, dùng tài khoản thật hoặc chạy migration trên Supabase chính.

| Mã | Hiện tượng tái hiện | Kết quả sau sửa |
| --- | --- | --- |
| R9-01 | Giáo viên công bố Writing Task 2 được 7 nhưng lịch sử thiếu điểm và nguồn. | [Truy vấn lịch sử](../../backend/src/modules/learner/study-overview.ts) lấy điểm từ phiếu đã công bố cho đúng một phần. [Ca bài cũ](../../backend/tests/grading-workflow.integration.mjs) phục hồi cả nhãn Task 2 trước và sau khi đánh dấu xóa nội dung, loại điểm lẻ khỏi bộ lọc band toàn kỹ năng. |
| R9-02 | Khi truy vấn kéo dài qua giờ hết hạn, API còn trả văn bản hoặc cấp URL âm thanh. | [API bài làm](../../backend/src/modules/attempts/attempts.service.ts) và [phiếu chấm](../../backend/src/modules/grading/review.service.ts) kiểm tra lại thời điểm trước khi trả dữ liệu. Mô phỏng đồng hồ đi qua hạn, nhận 410 khi đọc Task và lấy URL, phiếu giữ điểm công bố và ẩn dữ liệu hết hạn. |
| R9-03 | Lỗi lần gửi lại sau 401 bị thay bằng lỗi ban đầu. | [API phía trình duyệt](../../frontend/src/lib/shared/api.ts) giữ 409, 503, chi tiết xung đột và lỗi mạng. |
| R9-04 | Khi làm mới sớm hoặc sau 401, tab cũ có thể tiếp tục dùng phiên bị khóa hoặc gửi yêu cầu dưới tài khoản khác. | [Phiên người dùng](../../frontend/src/lib/auth/auth.ts) kiểm tra người dùng và lần đăng xuất. [Năm ca frontend](../../frontend/tests/session-refresh.test.mjs) gồm cả phản hồi đến sau khi đăng xuất từ tab khác. |
| R9-05 | Lỗi DB tạm thời sau khi Supabase đổi token làm mất luôn cookie. | [Backend](../../backend/src/modules/auth/auth.routes.ts) giữ cookie mới, trả 503 và không cấp access token khi chưa đọc được hồ sơ. Hồ sơ bị khóa hoặc không tồn tại vẫn bị từ chối. [Ca thử tài khoản](../../backend/tests/admin-users.integration.mjs) dùng dịch vụ giả. |

**Kiểm thử và bằng chứng**

| Phạm vi | Môi trường | Kết quả |
| --- | --- | --- |
| Frontend | TypeScript, Vite và Node | Build đạt, 219/219 ca đạt. Bỏ nhập động thừa của cùng module đồng bộ bài làm. |
| Backend | TypeScript, PostgreSQL 19 riêng, PGlite, Supabase và kho tệp giả | Typecheck và build đạt. Trong 216 ca có 215 đạt, 0 lỗi, bỏ qua một ca xác thực JWT và bộ nhớ đệm hồ sơ. Cụm thử còn 0 người dùng, bộ đề và đối tượng lưu trữ khi dừng. |
| Bản demo đã phát hành trước đó | HTTP công khai | Vercel `/login`, Render `/api/health` và `/api/exam-sets` trả 200. OPTIONS đăng nhập từ Vercel trả 204. Không dùng các phản hồi này để kết luận về phiên sau đăng nhập hoặc mã chưa triển khai. |
| Tài liệu | Báo cáo đồ án và hợp đồng API | Cập nhật thời hạn cookie 48 giờ, cách hiểu hạn lưu, các trường hợp khôi phục phiên, điểm bài lẻ và phạm vi kiểm thử. |

**Quyền xem và nơi lưu.** Hết hạn xem bài thì ứng dụng chặn đọc và tải. Khi ba lịch tắt, riêng việc vượt hạn không tự xóa văn bản Writing trong PostgreSQL hay tệp Speaking trong Supabase Storage. Lịch sử và điểm đã công bố vẫn xem được. Khi chờ hoặc đã phân công thì bài được giữ. Nếu hủy, dùng hạn gốc. Khi công bố, hạn mới là 30 ngày từ lúc công bố. Mã trước đợt 8 có worker riêng có thể dọn chi tiết AI ngay cả khi tắt ba lịch. Bản sửa đợt 8 chỉ có hiệu lực ở môi trường đã cập nhật mã.

**Cách tái hiện.** Dùng các lệnh trong [Tài liệu và cách tái hiện](#tài-liệu-và-cách-tái-hiện) cùng cấu hình riêng của ca nhập Excel ở đợt 8. Cơ sở dữ liệu giả của lịch sử và L/R cần có bảng điểm, mã phần và thứ tự phần như schema hiện tại. Không cần đổi schema chính. Các ca kiểm thử thật còn lại ghi ở [Phần còn mở](#phần-còn-mở).

<a id="dot-8"></a>

### Đợt 8 · Nghiệm thu bản demo ngày 19/12/2026

| Mục | Phạm vi | Kết quả kiểm tra |
| --- | --- | --- |
| DEP-01 | [Express](../../backend/src/app.ts) và [giới hạn đăng nhập](../../backend/tests/google-cookie.test.mjs) | Trên Render production, tin một bước chuyển tiếp. Hai yêu cầu cùng IP gần nhất còn 19 rồi 18 lượt dù địa chỉ phía trước thay đổi. IP thứ hai còn 19 lượt. Máy phát triển bỏ qua địa chỉ chuyển tiếp. Chờ kiểm tra hai mạng thật sau khi phát hành mã. |
| DEP-02 | Chạy đồng thời hai backend | Bỏ theo quyết định của chủ dự án. Chạy luân phiên backend trên máy và Render cho buổi báo cáo. |
| DEP-03 | [Xem trước](../../backend/src/jobs/preview-cleanup.ts) | Sau khi build, chạy `npm run cleanup:preview` từ backend. PostgreSQL đọc cùng một ảnh chụp dữ liệu, không giới hạn theo số lượng mỗi lượt dọn. Kết quả chỉ gồm số đếm và dung lượng. |
| DEP-04 | [Hạn nội dung](../../backend/src/modules/attempts/attempts.repository.ts) và [điểm AI](../../backend/src/modules/grading/ai-feedback-retention.ts) | Khi lịch dọn bài tắt, worker AI không tự xóa chi tiết chỉ vì đến hạn. API vẫn chặn đọc nội dung hết hạn. Khi dọn bài, một giao dịch giữ điểm và lượt đã dùng, xóa nội dung, nhận xét và bản chép lời. Bài đang giữ cho giáo viên được bảo vệ. Xử lý nội dung hoặc tài khoản đã xóa vẫn độc lập. |
| DEP-05 | [Thử phục hồi](../../backend/tests/ws-attempts.integration.mjs) | Chỉ dùng dữ liệu giả. Sao lưu PGlite, dọn trên cụm thử, phục hồi vào cụm khác, so số liệu và đối chiếu đường dẫn với danh sách tệp giả. Thử lại khi kho tệp lỗi, chạy lần hai không dọn trùng. Chưa sao lưu hoặc dọn thật. |
| DEP-06 | [Render](https://ieltspace.onrender.com/api/health) và [Vercel](https://ieltspace-omega.vercel.app/login) | Đã đặt Health Check Path thành `/api/health` trên dịch vụ ieltspace. Cả hai URL trả 200. Route kiểm tra tiến trình Express, không đo trạng thái cơ sở dữ liệu. |
| DEP-07 | [Phân công](../../backend/tests/grading-workflow.integration.mjs), [AI](../../backend/tests/ws-attempts.integration.mjs) và [lịch dọn](../../backend/tests/content-cleanup.test.mjs) | Mô phỏng khởi động lại. AI đợi hết thời gian giữ job rồi nhận lại một lần, kết quả cũ không ghi đè. Hai worker phân công xử lý yêu cầu quá hạn, kiểm tra hoàn lượt và thông báo. Tác vụ dọn thử nhận lại việc còn dở ngay lúc khởi động. Không ép dịch vụ thật ngủ hoặc khởi động lại. |
| DEP-08 | [Xác thực email](../../backend/tests/auth.test.mjs) | Supabase đã bật SMTP riêng. Site URL và redirect đăng nhập, khôi phục trên Vercel có trong cấu hình. Dùng Supabase giả để kiểm tra đăng ký, gửi lại, liên kết khôi phục, phản hồi 202 khi không tìm thấy email, 429 và 503. Không gửi email thật. |

**Số liệu xem trước trên Supabase chính.** Lệnh chỉ đọc đếm được 3 bài hết hạn, 0 bài bỏ dở, 4 bài được bảo vệ, 2 dòng văn bản và 11 tệp ghi âm với tổng dung lượng ghi nhận 978.295 byte. Không có tệp đang chờ xóa lại, job AI cần dọn trong nhóm đến hạn, media bài mẫu hoặc ảnh từ vựng đủ điều kiện dọn. Các con số phản ánh thời điểm kiểm tra. Không chạy lệnh áp dụng hoặc migration trên dự án chính.

**Hồi quy đợt 8.** Backend kiểm tra kiểu và build đạt. PostgreSQL 19 tạm cùng PGlite chạy 216 ca, 215 đạt, 0 lỗi. Bỏ qua một ca JWT và bộ nhớ đệm hồ sơ vì không dùng tài khoản quản lý thật. Frontend đạt 214/214. Cụm PostgreSQL tạm còn 0 người dùng, bộ đề và đối tượng lưu trữ khi dừng.

**Cách tái hiện.** Dùng [quy trình kiểm thử bên dưới](#tài-liệu-và-cách-tái-hiện). Riêng `TEST_EXAM_IMPORT_DATABASE_URL` trỏ đến DB thử với `connection_limit=3`. Với một kết nối, giao dịch nhập Excel chiếm kết nối trong khi kho tệp giả cần ghi vào bảng `storage.objects` nên lần thử đầu hết thời gian chờ. Không thay đổi cấu hình kết nối ứng dụng. Xem thêm [xem trước dữ liệu](../API.md#xem-trước-dữ-liệu-đến-hạn) và [hướng dẫn triển khai](#trien-khai).

### Kiểm tra trước khi commit đợt 8 và 9

Tại thời điểm đối chiếu, `THuong` trên máy và trên GitHub cùng ở `468687b`. Hướng dẫn triển khai ngày 19/12 đã chuyển vào [phần vận hành bản demo](#trien-khai). Bản Word gồm 6 trang. Danh sách kiểm tra bằng `git add --dry-run` có 28 tệp sửa, 3 tệp mới và 1 tệp hướng dẫn đã được gộp. Không có tệp môi trường trong danh sách.

Đã kiểm tra thay đổi so với HEAD, cả 3 tệp mới và các thành phần bên trong tài liệu Word. Đối chiếu với cấu hình cục bộ và các mẫu khóa phổ biến không phát hiện thông tin xác thực thật. Các giá trị đối chiếu trùng trong bộ thử là địa chỉ chuyển hướng localhost. Git không báo lỗi khoảng trắng. Không bật lịch dọn, sửa cấu hình dịch vụ hoặc thay đổi dữ liệu thật trong lần kiểm tra này.

### Rà soát trước khi commit ngày 13/12/2026

Đã gộp biên bản Speaking ngày 13/12 vào báo cáo này và cập nhật bản Word 5 trang. Kiểm tra bằng vùng staging tạm trên nhánh `THuong` từ mốc `3971e4c` bao gồm mã nguồn, kiểm thử, tài liệu, ba migration và ba mẫu Excel. `git diff --cached --check` không báo lỗi. Không có tệp `.env` trong thay đổi. Đã quét cả nội dung Word và Excel, đối chiếu với cấu hình tại máy và không phát hiện khóa thật. Các chuỗi trùng trong bộ thử gồm dữ liệu giả, ảnh mẫu và địa chỉ chuyển hướng cục bộ. Số ca bên dưới thuộc lần kiểm thử hồi quy gần nhất.

<a id="gia-han-ws"></a>

### Hạn lưu Writing và Speaking 30 ngày · 13/12/2026

Áp dụng cho bài Thi thật và Practice. [Backend](../../backend/src/modules/attempts/attempts.schemas.ts#L20) tính hạn gốc bằng thời điểm hoàn thành cộng 30 × 24 giờ. Xem bài, tải xuống hoặc chấm AI giữ hạn gốc. Khi chờ phân công hay đang chấm, bài được tạm giữ. [Hủy yêu cầu](../../backend/src/modules/grading/grading.service.ts) trả bài về hạn gốc. [Giáo viên công bố](../../backend/src/modules/grading/review.service.ts#L237) đặt hạn mới 30 ngày tính từ thời điểm công bố. Cập nhật lời hướng dẫn ở trang công khai, danh sách đề, luyện tập, nộp bài, lịch sử và phiếu giáo viên theo [BR-CONTENT-001/002](../BUSINESS_RULES.md#L30).

**Gia hạn bài cũ trên Supabase chính.** Đã áp dụng [migration 41](../csdl/41_ws_retention_30_days.sql) trong giao dịch và đọc lại sau khi commit. Giá trị `submission_retention_days` là 30. Cả 11 bài đủ điều kiện tăng 16 ngày từ hạn cũ. Điểm và trạng thái được đối chiếu trước khi commit. Ba bài hết hạn giữ mốc cũ.

| Kỹ năng | Đã gia hạn | Trong đó đang tạm giữ | Trong đó đã công bố | Đã hết hạn trước cập nhật |
|---|---:|---:|---:|---:|
| Speaking | 6 | 2 | 2 | 1 |
| Writing | 5 | 2 | 0 | 2 |

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| [Lưu bài](../../backend/tests/speaking-attempts.test.mjs) và [đọc, tải](../../backend/tests/ws-attempts.integration.mjs) | Dữ liệu giả, đồng hồ mô phỏng, PostgreSQL riêng | Còn truy cập ở ngày 14. Liên kết nghe lại có hiệu lực 5 giây khi còn 5 giây. Đúng mốc 30 ngày, API trả 410 cho nội dung hết hạn. Bài tạm giữ vẫn đọc được. |
| [Gia hạn và chấm giáo viên](../../backend/tests/grading-workflow.integration.mjs) | PGlite, người dùng giả | Chạy migration hai lần cho cùng hạn. Kiểm tra bài còn hạn, đang giữ, đã công bố, hết hạn, đã xóa và hạn dài hơn 30 ngày. Gửi chấm sau ngày 14, hủy yêu cầu trả về hạn đã gia hạn. Kiểm tra thông báo, giữ điểm và nhận xét giáo viên khi dọn dữ liệu giả. |
| [Lịch sử W/S](../../frontend/src/pages/results/MyWS.tsx#L19) | Edge, API giả, 360, 390, 768 và 1366 px | Sau F5, bài hoàn thành ngày 13/12/2026 hiển thị hạn 12/01/2027. Kiểm tra cả trạng thái tạm giữ, nhãn điểm AI và nội dung hướng dẫn. |
| Kiểm tra kiểu, build và hồi quy | Frontend, backend, PostgreSQL 19 riêng và PGlite | Frontend đạt 214/214, backend đạt 211/212, bỏ qua ca JWT thật. Đã dọn cụm thử. Ba cờ dọn bài làm, tệp bài mẫu và ảnh từ vựng đều là `false`. |

#### Kiểm tra lại luồng lưu và chấm W/S ngày 13/12/2026

| Kiểm tra | Kết quả |
|---|---|
| Supabase chính, truy vấn chỉ đọc | Tham số lưu là 30 ngày. Trong 14 bài hoàn thành, 7 bài còn hạn ở trạng thái sẵn có, 4 bài tạm giữ khớp yêu cầu chấm đang mở và 3 bài đã quá hạn. Cả 11 bài còn hạn đều đúng hạn gốc và hạn hiệu lực, gồm 2 bài đã công bố. |
| Edge, [trang kết quả](../../frontend/src/pages/results/ResultWS.tsx) gọi dịch vụ qua bộ thử PGlite | Dùng tài khoản, tệp và phản hồi AI giả. Thử Writing hai Task và Speaking Part 1 ở chế độ Practice. Gửi AI ngày 29, tải lại xem kết quả và bản chép lời Speaking. Hạn gốc giữ nguyên. Gửi tiếp giáo viên và tải lại thấy “Chờ phân công”. Mỗi yêu cầu dùng một lượt, gửi lặp giữ nguyên số lượt. |
| Phân công, công bố và hết hạn | Phân công ngày 31 khi đã qua hạn gốc. Giáo viên được phân công xem được bài và điểm AI, Speaking có bản chép lời và hai tiêu chí. Tài khoản giáo viên khác nhận 404. Công bố qua dịch vụ chấm và tải lại trên Edge thấy nhận xét. Sau 30 ngày từ lúc công bố, nội dung gốc và chi tiết AI hết hạn, API trả điểm đã lưu, người học vẫn xem được nhận xét giáo viên sau F5. |
| Chờ quá hạn và hoàn lượt | Với từng kỹ năng, gửi ngày 29 và chạy xử lý quá hạn phân công ở mốc 72 giờ. Yêu cầu chuyển sang hủy, hoàn một lượt bonus, áp lại hạn gốc đã qua. Gửi chấm lại nhận 410. |
| Kiểm tra bổ sung | Edge ở 360, 390, 768 và 1366 px hiển thị đúng hạn trong lịch sử sau F5. Kiểm tra kiểu và build đạt. Frontend đạt 214/214, backend đạt 211/212, bỏ qua JWT thật. Ba lịch dọn đều tắt. [Worker chấm AI](../../backend/src/modules/grading/ai-feedback-queue.ts#L59) xử lý riêng việc xóa chi tiết hết hạn và giữ điểm. |

Bộ thử bổ sung dùng trang người học trên Edge, chuyển yêu cầu trực tiếp đến các dịch vụ với đồng hồ giả. Thao tác của giáo viên được kiểm tra ở tầng dịch vụ. Phạm vi này chưa xác nhận phiên đăng nhập thật hay độ chính xác của phản hồi Gemini và Groq trực tiếp.

### Đợt 7 · Lịch sử điểm, hoàn tác nhập đề và truy cập biểu đồ ngày 13/12/2026

**Phạm vi** gồm lịch sử của Người học và luồng nhập đề của Quản lý. Giữ bố cục, cách tính lượt và quyền chấm của Giáo viên. Không chạy migration hoặc thao tác trên tài khoản thật. Báo cáo đồ án Word lưu kết quả tại đợt 6.

| Mã | Kết quả | Kiểm tra và bằng chứng |
|---|---|---|
| R6-01 | Đã sửa | [Truy vấn lịch sử](../../backend/src/modules/learner/study-overview.ts) đọc danh sách Task/Part đã chọn dù loại lượt là `FULL_SKILL`. [Bài Task 2](../../backend/tests/learner-study.integration.mjs) trả 7,0 và nguồn AI trong lịch sử W/S và Hồ sơ, cả khi hết hạn. Không gán điểm cho sai Task, không đưa điểm lẻ vào trung bình. [Ca lưu và gửi chấm](../../backend/tests/ws-attempts.integration.mjs) kiểm tra chỉ hàng Writing nhận điểm, dashboard giữ nguyên và chỉ dùng một lượt. |
| R6-01 · Trạng thái | Đã sửa | [Lịch sử Writing](../../frontend/tests/ws-history.test.mjs) hiện “Đã có kết quả” và “Xem kết quả” khi có band AI và chưa có yêu cầu giáo viên. Giữ nhãn nguồn AI. Yêu cầu chờ phân công, đang chấm hoặc đã hủy giữ trạng thái riêng. Điểm giáo viên công bố được ưu tiên. Hồ sơ hiện Task 2 đúng phạm vi. |
| R6-02 | Đã sửa | [Dashboard](../../backend/src/modules/learner/study-overview.ts) chỉ tính lượt Thi thật có band, đã hoàn thành trọn một kỹ năng trong cùng đề. L/R đủ 40 câu, W đủ hai Task, S đủ ba Part. [Thẻ kỹ năng](../../frontend/src/components/profile/SkillAverages.tsx) so trung bình toàn thời gian với band mục tiêu tổng, theo số hiển thị một chữ số thập phân. |
| R6-03 | Đã sửa | [Band Speaking](../../frontend/tests/band-summary.test.mjs) chỉ bổ sung band cũ khi cùng Part và bản mới thiếu band phần. Giữ điểm tiêu chí mới, kể cả điểm 0. Kiểm tra kết quả còn hạn, hết hạn, khác Part và khác phạm vi. Không tạo band tổng từ hai tiêu chí. |
| R6-04 | Đã sửa | [Hoàn tác](../../backend/src/modules/exams/exam-import.service.ts) kiểm tra tệp của đúng biên nhận sau khi giao dịch thành công. [Thử với kho giả](../../backend/tests/exam-import.integration.mjs) gồm thay ảnh cùng tên, lỗi 503 rồi thành công, gửi lại, tệp còn tham chiếu, thay audio và hoàn tác Test mới. Kho lỗi liên tục có thể còn tệp sau hai lần thử. Không bật lịch quét. |
| R6-05 | Đã sửa | Chỉ đổi [hướng dẫn Listening](../../frontend/src/components/exams/WsImportDialog.tsx#L34). Section có tệp mới khớp tên trong Excel sẽ thay ghi âm. Các Section còn lại giữ ghi âm cũ. |
| R6-06 | Đã sửa | [Kiểm tra tệp kèm theo](../../backend/src/modules/exams/exam-import-assets.ts) trả vị trí nếu xác định được. Gửi hai trường âm thanh cùng Section ở dòng 25 và 26 báo `Huong_dan · B26 · section_1_audio`. Số Test và số tệp không tăng. |
| R6-07 | Đã sửa và thử trên Edge | [Biểu đồ hoạt động](../../frontend/src/components/profile/ActivityPanel.tsx) có nhãn đọc từng ngày, số bài, phiên Flashcard, tổng và mục tiêu. Dùng Tab, Enter, Escape, chuột và chạm mô phỏng trên cả 7 và 30 ngày. Chưa thử với trình đọc màn hình hoặc thiết bị cảm ứng thật. |

| Kiểm tra | Môi trường và kết quả |
|---|---|
| Kiểm tra kiểu, build và hồi quy | Trước khi chốt R6-02 và R6-05, frontend 214/214 đạt. Backend 209/210 đạt, 0 lỗi, bỏ qua ca JWT thật do dùng tài khoản giả. PostgreSQL 19 riêng và PGlite. |
| Edge với phản hồi API giả | 360, 390, 768 và 1366 px. Lịch sử Writing giữ điểm 7,0, nhãn AI và trạng thái kết quả sau tải lại. Speaking chờ phân công giữ trạng thái. Hồ sơ ghi Task 2. Kiểm tra tên truy cập của từng ngày và vị trí hộp thông tin ở các cột mẫu. |
| Edge với Express, PostgreSQL riêng và kho giả | Kiểm tra vai trò, giới hạn giáo viên mặc định 10, khóa và mở tài khoản giả, phản hồi hỗ trợ và thông báo. Nhập XLSX bốn kỹ năng và ba lượt kèm tệp. Gửi lặp không tạo thêm biên nhận. Tổng cộng 7 biên nhận và 3 tệp trước khi dọn dữ liệu thử. |
| Kết thúc | Sau kiểm thử còn 0 người dùng, 0 bộ đề, 0 tệp, 0 biên nhận trên cụm thử. Ba cờ dọn dữ liệu đều tắt. Không gọi AI thật hoặc dùng Supabase chính trong đợt này. |

#### Kiểm tra bổ sung sau khi chốt R6-02 và R6-05

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| [Bộ lọc điểm](../../backend/tests/learner-study.integration.mjs) | Backend và PGlite | Writing Thi thật 6,0 và 7,0 cùng Practice 5,0 cho trung bình 6,5 từ hai bài. Kết quả không đổi giữa 7 và 30 ngày. Loại lượt không có chế độ, lượt thiếu câu, Task hoặc Part lẻ và Practice đủ kỹ năng. Điểm Practice vẫn ở lịch sử. Giữ nguyên số phiên và ưu tiên điểm giáo viên đã công bố. |
| [So sánh mục tiêu](../../frontend/tests/profile-metrics.test.mjs) | Frontend và Edge với dữ liệu giả ở 360, 768, 1366 px | Trung bình 6,5 so với mục tiêu 7,5 hiện −1,0. Một bài đạt 8,0 hiện +0,5. Ẩn chênh lệch khi bằng nhau sau làm tròn, chưa có điểm hoặc chưa đặt mục tiêu. Kiểm tra lại sau tải trang. |
| [Nhập Listening](../../backend/tests/exam-import.integration.mjs) | Edge và kiểm thử tích hợp với kho giả | Hộp nhập nêu rõ cách thay ghi âm theo tên tệp. Ca kiểm thử vẫn giữ tệp Section 1 khi thay Section 3 và phục hồi tệp cũ khi hoàn tác. |
| Hồi quy sau thay đổi | TypeScript, build, PostgreSQL 19 riêng, PGlite và Edge | Frontend đạt 214/214, backend đạt 210/211, không có ca lỗi. Bỏ qua JWT thật. Cụm thử còn 0 người dùng, bộ đề, đối tượng lưu trữ và biên nhận. Không thay đổi DB chính, lịch dọn hay bố cục giao diện. |

### Đợt 6 · Kiểm thử hồi quy và báo cáo đồ án ngày 13/12/2026

**Phạm vi.** Kiểm tra trạng thái làm việc của nhánh `THuong` sau năm đợt, tính cả tệp mới chưa được Git theo dõi. Mốc `3971e4c` là HEAD trước các thay đổi chưa commit. Đợt 6 tập trung kiểm thử và lập danh sách cần sửa. Không thay đổi mã ứng dụng hoặc giao diện. [Báo cáo đồ án Word](../BAO_CAO_DO_AN_IELTSpace.docx) trình bày mục tiêu, kiến trúc, nghiệp vụ, kết quả và hạn chế.

| Kiểm tra | Môi trường và nội dung | Kết quả |
|---|---|---|
| Frontend | TypeScript, Vite, 26 tệp `*.test.mjs` | Build đạt, 212/212 ca đạt. Có cảnh báo tách gói ở `attempt-sync.ts`. |
| Backend | TypeScript, 40 tệp `*.test.mjs` và `*.integration.mjs`, PostgreSQL 19 riêng, PGlite | Kiểm tra kiểu và build đạt. 209/210 ca đạt, không có ca thất bại. Bỏ qua đăng nhập JWT bằng Supabase thật. JWT ký bằng khóa thử đã đạt. |
| Học và chấm | [Phiên L/R](../../backend/tests/lr-sessions.integration.mjs), [bài W/S](../../backend/tests/ws-attempts.integration.mjs), [chấm và phân công](../../backend/tests/grading-workflow.integration.mjs), [lịch sử](../../backend/tests/learner-study.integration.mjs) | Bộ thử hiện có đạt, bao gồm lưu nháp, quyền sở hữu, nộp lại, tranh lượt cuối, giới hạn nhận bài, công bố, giữ điểm khi hết hạn. Các ca bổ sung R6-01 đến R6-03 phát hiện thiếu sót khi kết hợp các luồng. |
| Nội dung và tài khoản | [Khách](../../backend/tests/landing-pool.integration.mjs), [tài khoản](../../backend/tests/admin-users.integration.mjs), [từ vựng](../../backend/tests/vocabulary-db.integration.mjs), [bài mẫu](../../backend/tests/samples.integration.mjs), [phiên âm](../../backend/tests/listening-transcription.integration.mjs), [dọn nội dung](../../backend/tests/content-cleanup.test.mjs) | Ca tự động đạt trên dữ liệu thử. Không bật các lịch dọn trên ứng dụng. |
| Edge với Express và PostgreSQL thử | Tài khoản, khóa và mở khóa, quyền, phiếu hỗ trợ, thông báo, tải lại, nhập bốn mẫu | Mặc định 10 bài mỗi kỹ năng. Thông báo mở đúng phiếu, giữ trạng thái đã đọc sau F5. Bốn mẫu và ba lần nhập kèm tệp tạo bảy biên nhận, ba tệp. Gửi lại không nhân đôi. |
| Edge với API mô phỏng | Tiến độ, lịch sử Writing/Speaking, biểu đồ | Ba nơi cùng đọc tiến độ dùng một GET. Đổi người học và lấy lại tiêu điểm đều tải mới. Hai dòng lịch sử thành hai thẻ ở 360 và 390 px, thành bảng ở 768 và 1.366 px. Không thấy tràn trang với hai tiêu đề thử. Biểu đồ còn vấn đề R6-07. |

**Cách đọc kết quả.** Tổng 421 ca đạt trên 422 ca, 0 ca thất bại và 1 ca bỏ qua theo bộ chạy tự động. Các phép kiểm tra bổ sung bên dưới chạy riêng, không nằm trong tổng này. Không suy ra độ chính xác chấm AI từ tỷ lệ ca đạt. Edge chạy các component của dự án trong trang thử. Phiên đăng nhập, dịch vụ ngoài và dữ liệu ban đầu được mô phỏng. Không dùng tài khoản thật. Kết thúc thử nghiệm, các bảng tài khoản ứng dụng, Auth, bộ đề, phiếu hỗ trợ, thông báo, tệp và biên nhận trên cụm tạm đều có 0 dòng.

### Đợt 5 · Nhập tài nguyên, xác thực, xóa tài khoản và tiến độ ngày 13/12/2026

Chỉ dùng dữ liệu tự tạo. Edge chạy các component hiện tại với Express, Prisma, PostgreSQL 19 riêng và máy chủ giả lập Auth, Storage. Phần kiểm tra số lần đọc tiến độ dùng phản hồi giả trên trình duyệt. Không truy cập tài khoản thật, không áp dụng migration lên Supabase chính. Không thay bố cục, kiểu dáng, nút hoặc nội dung hiển thị của các trang. Ba lịch dọn dữ liệu vẫn tắt.

| Phần | Kết quả và bằng chứng |
|---|---|
| P2-06 · Nhập đề | Mở rộng bộ chọn tệp ẩn của nút có sẵn. Điền đúng tên gồm đuôi tệp ở cột B, sheet `Huong_dan`, rồi chọn cùng lúc Excel và tệp khai báo. Để trống vẫn nhập như trước. Xem [mẫu và giới hạn](../API.md#L382), [ghép tên](../../frontend/src/lib/exams/import-assets.ts) và [kiểm tra tại máy chủ](../../backend/src/modules/exams/exam-import-assets.ts). |
| Mẫu mới | [Writing](../../frontend/public/templates/mau-de-writing.xlsx) B22 nhận ảnh Task 1 Academic. [Reading](../../frontend/public/templates/mau-de-reading.xlsx) B29–B31 nhận ảnh từng Passage. [Listening](../../frontend/public/templates/mau-de-listening.xlsx) B25–B28 nhận âm thanh từng Section. Mỗi ô nhận một tệp. Ảnh tối đa 5 MiB, tổng tệp kèm tối đa 50 MiB mỗi lần nhập. Sơ đồ của nhóm câu tiếp tục dùng trình soạn đề. |
| Nhập trên Edge | Bốn mẫu không đính kèm tạo bốn biên nhận. Nhập lại Reading không tạo thêm. Bổ sung ảnh Writing, ghi âm Section 3 và ảnh Passage 2 tạo thêm ba biên nhận. Đảo thứ tự chọn tệp vẫn ghép đúng. Thử thiếu tệp bị chặn. Gửi lại Writing còn đúng bảy biên nhận, ba tệp. Đã kiểm tra đường dẫn lưu vào đúng bản nháp. Tệp giả chỉ dùng để kiểm tra ghép và lưu, chưa đánh giá phát lại âm thanh thật. |
| Lỗi và thử lại | [Kiểm thử mẫu](../../frontend/tests/import-assets.test.mjs) gồm tên Unicode, thiếu, thừa, trùng, sai loại và sai form. [Kiểm thử tích hợp](../../backend/tests/exam-import.integration.mjs) xác nhận ảnh cùng tên nhưng đổi nội dung tạo lượt mới, hoàn tác khôi phục đường dẫn cũ. Giao dịch lỗi không tạo Test và gửi lệnh dọn tệp mới ở kho giả. Storage nằm ngoài giao dịch, cần kiểm tra thêm khi kho mất kết nối lúc dọn. |
| AUTH-01/02, RS-A05 | [Bộ kiểm thử quản lý](../../backend/tests/admin-users.integration.mjs) dùng JWT ký bằng khóa tạm, kiểm tra hết hạn, làm mới hồ sơ, phân quyền, Google PKCE, đổi mật khẩu, TOTP và khôi phục một lần. Mô phỏng lần lượt lỗi xóa ảnh, ghi âm Speaking, danh tính. Hệ thống giữ tệp chờ xử lý, thử lại không xóa lặp tệp đã xử lý, khóa truy cập, hủy yêu cầu đang mở, không hoàn bonus và giữ điểm 7,5. [Kiểm thử đăng ký](../../backend/tests/auth.test.mjs) dùng nhà cung cấp giả. |
| Tiến độ | [Hook tiến độ](../../frontend/src/lib/learner/study-overview.ts) chỉ chia sẻ yêu cầu đang chờ cho cùng người học. Trên Edge ba nơi đọc cùng lúc phát một GET. Sự kiện thay đổi, đổi người học và quay lại cửa sổ mỗi lần phát một GET mới. Khi đổi người học không hiện dữ liệu của phiên cũ. |
| Dashboard | [Truy vấn](../../backend/src/modules/learner/study-overview.ts) tính tổng, số bài và giữ hai band mới nhất mỗi kỹ năng trên PostgreSQL. Thử 5.000 lượt Listening giả đạt 6,5 với PGlite. Độ dài JSON của dòng kết quả DB trước khi dựng phản hồi API giảm từ 20.533 xuống 579 ký tự ở 7 ngày và từ 21.706 xuống 1.752 ở 30 ngày. Cả hai trả đủ 5.000 lượt, trung bình 6,5. [Ca tích hợp](../../backend/tests/learner-study.integration.mjs) kiểm tra thêm lịch sử nhiều điểm và điểm giáo viên thay AI. |
| Speaking | [Hợp đồng](../../backend/src/modules/grading/ai-feedback-contract.ts) xác định điểm bản chép lời bằng mã Từ vựng và Ngữ pháp. [Kiểm thử](../../backend/tests/speaking-feedback.test.mjs) kiểm tra đổi thứ tự, điểm 0, trùng mã và thiếu điểm. Không bật chấm âm thanh AI. |

**Kiểm tra cuối đợt** gồm build hai ứng dụng, kiểm tra kiểu, 212/212 ca frontend và 209/210 ca backend đạt. Không có ca thất bại. Bỏ qua ca đăng nhập JWT quản lý bằng tài khoản Supabase thật theo phạm vi dữ liệu giả. Kết thúc kiểm thử, các bảng người dùng ứng dụng và Auth, bộ đề, phiếu hỗ trợ, thông báo, tệp và biên nhận trên PostgreSQL thử đều có 0 dòng.

### Đợt 4 · Nghiệm thu quản lý, tài khoản, phân quyền, nhập đề, hỗ trợ và thông báo ngày 13/12/2026

Đợt này giữ nguyên giao diện và giới hạn mặc định 10 bài mỗi kỹ năng. Không áp dụng migration, không thay dữ liệu Supabase chính. Ba lịch dọn bài, tệp bài mẫu và ảnh từ vựng vẫn tắt.

| Lỗi tái hiện | Thay đổi và kết quả kiểm tra |
|---|---|
| Quyền quản lý còn hiệu lực sau khi tài khoản bị khóa ở phiên khác | Trước khi sửa, danh sách tài khoản vẫn trả 200 khi hồ sơ còn trong bộ nhớ. Các tuyến quản lý tài khoản, đề, bài mẫu, từ vựng và tệp từ vựng đọc lại quyền và trạng thái từ DB. [Kiểm thử hai phiên](../../backend/tests/admin-users.integration.mjs) xác nhận khóa trả 403, mở lại trả 200, chuyển sang Giáo viên mất quyền quản lý ngay. |
| Nhập XLSX nhận định dạng ảnh và âm thanh ngoài danh sách của trình soạn đề | [Luồng nhập](../../backend/src/modules/exams/exam-import.service.ts) dùng chung danh sách MIME với trình soạn đề. Bảng lưu trữ giả có PNG cho Writing Task 1 và WAV cho Listening. Tệp thiếu, sai loại, GIF và OGG bị từ chối trước khi ghi biên nhận. Đã thử giữ tài nguyên khi ghi đè và hoàn tác. |
| Trả nhầm biên nhận cũ khi số thứ tự Test được dùng lại | Gắn biên nhận với ID Test, kiểm tra đích trước khi trả lại kết quả. Chỉ dùng biên nhận kiểu cũ khi khớp ID. [Kiểm thử nhập đề](../../backend/tests/exam-import.integration.mjs) xác nhận đổi thứ tự vẫn nhận diện đúng Test, yêu cầu trỏ sai ID trả 409, Test thay thế nhận biên nhận riêng và hoàn tác đúng đích. Xem [hợp đồng API](../API.md#L380). |

**Nghiệm thu trên Edge** dùng các component hiện tại trong trang kiểm thử riêng, gọi Express và Prisma với PostgreSQL 19 tạm. Phiên đăng nhập, làm mới phiên và dữ liệu bộ đề khởi tạo dùng dữ liệu thử. Không dùng phiên Supabase thật.

- Quản lý tìm giáo viên, mở phiếu tạo tài khoản, kiểm tra mặc định 10 và trường theo vai trò, tải lại trang, kiểm tra khóa và mở khóa. Giáo viên bị từ chối truy cập quản lý.
- Người học gửi phiếu, quản lý phản hồi và đóng phiếu. Người gửi thấy phản hồi sau F5. Người khác không đọc được phiếu. Mở thông báo dẫn đúng phiếu, số chưa đọc giảm từ 1 về 0 và giữ sau F5.
- Nhập bốn mẫu Reading, Listening, Writing, Speaking được bốn biên nhận. Chọn sai mẫu bị chặn. Gửi lại Reading nhận biên nhận cũ, tổng vẫn là bốn.

**Kiểm thử tự động** gồm [đăng ký và chuyển hướng xác minh](../../backend/tests/auth.test.mjs), thời hạn cookie đăng nhập và làm mới, TOTP, khôi phục một lần, tạo và xóa tài khoản, xử lý lại khi dịch vụ lưu trữ lỗi, thống kê theo quyền, lịch thông báo và người nhận. Gửi lặp phản hồi đóng phiếu chỉ tạo một thông báo. Đánh dấu đã đọc ở tài khoản khác không làm mất thông báo chưa đọc của chủ phiếu.

Frontend build đạt và 210/210 ca đạt. Backend typecheck và build đạt, 206/207 ca đạt, 0 lỗi. Bỏ qua một ca Auth JWT & Profile Cache do thiếu thông tin quản lý thử trên Supabase. Sau khi chạy, năm bảng kiểm tra người dùng, bộ đề, phiếu hỗ trợ, thông báo và tệp đều còn 0 dòng trong PostgreSQL tạm. Đã dừng và dọn cụm thử.

### Đợt 3 · Nghiệm thu luồng học và chấm điểm ngày 13/12/2026

**Giới hạn nhận bài của giáo viên.** Theo quyết định mới, mặc định là **10 bài đang giao cho từng kỹ năng**. [Form tạo tài khoản](../../frontend/src/pages/admin/users/CreateAccountDialog.tsx) và [form cấp quyền](../../frontend/src/pages/admin/users/TeacherGradingPanel.tsx) dùng chung giá trị này. [API tạo nhân sự](../../backend/src/modules/users/staff-accounts.ts) nhận mặc định 10 khi bỏ qua trường `maxPending`. Không thay đổi bố cục, CSS, tên nút hay luồng thao tác. Lượt học viên vẫn là 5 lượt tuần dùng chung AI và giáo viên, cộng bonus nếu có.

- Đã áp dụng [migration 40](../csdl/40_teacher_pending_default.sql) lên Supabase chính `vnssjipyagfqunskgvke`. Trước và sau commit, số dòng quyền đều là 2. Mặc định cột đổi từ 5 thành 10. Cả hai dòng đang có vẫn ở mức 5. Ba cờ dọn dữ liệu vẫn tắt.
- [Kiểm thử quản lý](../../backend/tests/admin-users.integration.mjs) xác nhận API nhận mặc định 10, nhận mức tùy chỉnh 4 và từ chối 0 khi tạo tài khoản. Edge xác nhận hai form dùng 10 cho giá trị mới và giữ 0 nếu quyền cũ đã dừng nhận bằng giới hạn 0.
- [Kiểm thử phân công](../../backend/tests/grading-workflow.integration.mjs) áp dụng migration 40 trên dữ liệu giả. Một giáo viên nhận đủ 10 bài Writing, bài thứ 11 ở `WAITING_ASSIGNMENT`. Sau khi công bố một bài, hệ thống giao bài thứ 11 và tổng số bài đang giao trở về 10.

| Luồng | Bằng chứng kiểm thử | Kết quả |
|---|---|---|
| Listening và Reading | [Phiên làm bài](../../backend/tests/lr-sessions.integration.mjs), [chấm tự động](../../backend/tests/lr-grading.test.mjs) và các hàm lưu nháp trên Edge | Giữ phiên bản đề, từ chối truy cập sai chủ, phát hiện hai tab sửa cùng câu, giữ đáp án khác, đọc lại mốc nghe trong nháp sau F5. Chốt khi hết giờ và nộp lặp chỉ tính một phiên. Bài luyện lẻ không có band tổng. Thử hai bảng quy đổi Reading giả khác nhau cho cùng số câu đúng, xác nhận đúng ID bảng và band theo từng form. Đây là phép thử chọn bảng |
| Writing | [Bài đã lưu](../../backend/tests/ws-attempts.integration.mjs), hàng đợi văn bản trên Edge | Academic đủ hai Task, biểu đồ, bản đồ, quy trình, thiếu ảnh, General thư và bài luyện Task 2. Khi API trả 503, cả hai Task còn trong bộ nhớ trình duyệt. Sau F5, lưu thành công từng Task và hết bản chờ |
| Speaking | [Lượt và ghi âm](../../backend/tests/speaking-attempts.test.mjs), MediaRecorder và IndexedDB trên Edge | Micro giả lập ghi hai câu, thu lại câu đầu, F5 rồi giải mã được cả hai bản, đúng bản mới. Kiểm riêng quyền sở hữu, mã câu, giới hạn thu lại, tải lên, xác nhận, xử lý mất mạng, hết hạn và khôi phục bản ghi |
| Chấm AI | Bộ W/S, hợp đồng phản hồi, worker và hai trang kết quả trên Edge | Chỉ gửi `SPEAKING_TRANSCRIPT` hoặc `WRITING_TEXT`. Không gửi yêu cầu chấm âm thanh AI. F5 đọc lại script hoặc kết quả Writing. Kiểm tra gửi lặp, sai quyền, lỗi dịch vụ, thử lại, hết hạn và giữ điểm. Không dùng bài học viên hay gọi nhà cung cấp AI thật trong đợt 3 |
| Chấm giáo viên | [Phiếu chấm](../../frontend/src/pages/grading/TeacherGrade.tsx), [trang kết quả](../../frontend/src/pages/results/ResultWS.tsx) và giao dịch chấm trong DB thử | Với cả hai kỹ năng, gửi giáo viên sau AI và F5 vẫn chờ phân công. Giáo viên xem bản chép lời Speaking, có hai điểm gợi ý Từ vựng và Ngữ pháp, hai ô còn lại để trống. Writing điền sẵn bốn tiêu chí của Task đầu. Chỉnh điểm, lưu nháp, F5, công bố, mở lại trang học viên và F5 còn nhận xét. Kiểm tra riêng điểm giáo viên thay điểm AI khi đã công bố |
| Lượt và thông báo | Bộ [phân công](../../backend/tests/grading-workflow.integration.mjs) và [hạn mức W/S](../../backend/tests/ws-attempts.integration.mjs) | Hai yêu cầu AI và giáo viên độc lập, mỗi yêu cầu dùng một lượt. Kiểm tra gửi trùng, tranh lượt cuối, bonus, đổi tuần, hủy khi quá hạn, hoàn một lần, tranh chấp hủy và công bố, thông báo đúng người và đúng đích |
| Học bổ trợ | [Tiến độ](../../backend/tests/learner-study.integration.mjs), [bài mẫu](../../backend/tests/samples.integration.mjs) và [từ vựng](../../backend/tests/vocabulary-db.integration.mjs) | Kiểm tra mục tiêu, phiên ôn thẻ, điểm danh, lịch sử, quyền xem bài mẫu, lưu nháp và xung đột phiên bản từ vựng |

**Tổng kiểm thử.** Frontend build và 210/210 ca đạt. Backend typecheck và build đạt, 205/206 ca đạt, 0 lỗi. Ca JWT và bộ nhớ đệm hồ sơ thiếu thông tin đăng nhập quản lý thử. Kiểm riêng quản lý và phân công 7/7, chạy lại dịch vụ đề và phiên âm 5/5. Sau khi bổ sung hai thang Reading, nhóm L/R đạt 7/7. Các lần kiểm tra riêng không cộng vào tổng. PostgreSQL 19 thử còn 0 người dùng và 0 bộ đề khi dừng.

**Giới hạn nghiệm thu.** Các bài kiểm tra Edge chạy mã frontend với phản hồi API giả lập, kiểm tra lưu nháp bằng hàm của ứng dụng, micro ảo và kho lưu thật của trình duyệt trong hồ sơ tạm. Kịch bản giáo viên mô phỏng bước chuyển sang đã giao. Giao dịch trừ lượt, phân công và công bố được kiểm tra riêng trên PostgreSQL/PGlite cô lập. Chưa xác minh xuyên suốt bằng phiên đăng nhập thật, micro vật lý, thiết bị thứ hai, đường truyền thực tế hay đối chiếu band với giáo viên độc lập. Không ghi bài thử vào Supabase chính và không tiêu lượt học viên.

### Kiểm tra bổ sung FIX-07 trên Supabase chính ngày 13/12/2026

| Kiểm tra | Kết quả |
|---|---|
| Migration | Xác nhận đúng dự án và bảng chưa tồn tại trước khi chạy. Sau commit có ba chỉ mục hợp lệ, hai khóa ngoại, một khóa chính, một ràng buộc duy nhất và ba ràng buộc kiểm tra. RLS bật. Vai trò backend có quyền đọc, thêm, sửa, xóa. Vai trò `anon` và `authenticated` không được truy cập trực tiếp |
| Khởi động lại giữa chừng | Ba tiến trình Node riêng chạy ứng dụng Express lần lượt, từng lần `GET /api/health` đều trả 200. Tiến trình đầu tạo tác vụ mô phỏng bị ngắt khi đang xử lý rồi thoát. Tiến trình thứ hai đọc được `processing`. Chỉ chỉnh thời điểm tạo của dòng thử lùi sáu phút để mô phỏng quá hạn. Tác vụ trả `error`, cho thử lại với mã mới. Mã cũ trả 404 |
| Phiên âm thật | Dùng tệp WAV tiếng Anh tạo bằng giọng máy, đường dẫn riêng trong Supabase Storage. Dịch vụ tải tệp và gọi Groq một lần, HTTP 200. Kết quả bắt đầu ở giây 0 với nội dung “The library opens at 9 in the morning. Please bring your student card.” |
| Khởi động lại sau khi xong | Tiến trình thứ ba đọc được `done`. Gửi lại cùng nguồn nhận cùng mã tác vụ, dấu băm SHA-256 của toàn bộ kết quả khớp, không gọi thêm Groq. DB có đúng một dòng hoàn tất cho mẫu. Đọc bằng mã người khác bị từ chối 403 ở tầng dịch vụ. GET không đăng nhập trả HTTP 401 |
| Phạm vi | Dùng ID quản lý thử đã cấu hình và tham chiếu một kỹ năng Listening nháp. Gọi trực tiếp [dịch vụ phiên âm](../../backend/src/modules/exams/transcription-jobs.service.ts) trong các tiến trình thử, không chạy worker nền. Chưa kiểm tra qua giao diện quản lý có đăng nhập. Không ghi vào nội dung đề, không sử dụng lượt chấm. Sau khi dọn riêng mẫu, truy vấn lại còn 0 tác vụ và 0 tệp của mẫu |

### Sau khi sửa đợt 2

| Hạng mục | Kết quả |
|---|---|
| Biên dịch | Backend đạt `npm run typecheck` và `npm run build`. Frontend đạt `npm run build`, còn cảnh báo tách gói Vite của `attempt-sync.ts` |
| Frontend | 210/210 ca đạt |
| Backend | 206 ca, 205 đạt, 0 lỗi, 1 bỏ qua. Ca JWT cần thông tin đăng nhập quản lý thật |
| Kiểm tra lại | 48/48 ca tập trung về W/S và mục tiêu đạt. Chạy lại riêng các ca dịch vụ đề và phiên âm Listening đạt 5/5. DB thử còn 0 người dùng và 0 bộ đề. Các lần chạy riêng không cộng vào tổng |
| Edge | Chạy component TSX và CSS của dự án trên Edge headless với API giả lập. Năm kiểm tra đạt gồm điểm Task 2 sau F5, mục tiêu hai tab, đọc lại phiên âm sau 503 với một POST và hai GET, đường phân cách 1 px và giới hạn giáo viên mới. Chưa nghiệm thu xuyên suốt bằng tài khoản và dịch vụ thật |

### Sau khi sửa đợt 1

| Kiểm tra | Môi trường | Kết quả |
|---|---|---|
| Backend kiểm tra kiểu và build | npm, TypeScript | Đạt cả hai |
| Toàn bộ backend | PostgreSQL 19 tạm, PGlite, Node và tsx | 203 ca, 202 đạt, 0 lỗi, 1 bỏ qua. Tăng ba ca do thêm kiểm thử đồng thời và chạy được hai ca con chi tiết bộ đề trước đây bị chặn |
| Kiểm tra riêng W/S | PGlite và phản hồi mô phỏng | 36/36 đạt, gồm đường chuyển EXPIRED trực tiếp và dọn theo lô |
| Chạy lại các dịch vụ đề thi | Cùng DB thử sau bộ kiểm thử đầy đủ | 4/4 đạt, bao gồm giao dịch đồng thời |
| Toàn bộ frontend | Node và tsx | 209/209 đạt. Không sửa tệp frontend |

Các lần chạy riêng dùng để đối chiếu, không cộng vào tổng. Những điểm đã bị xóa trước khi có bản sửa chưa được phục hồi. Cần nguồn dữ liệu hợp lệ còn giữ điểm để đánh giá khả năng phục hồi.

### Trước khi sửa đợt 1

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Backend `npm.cmd run typecheck` và `npm.cmd run build` | TypeScript | Đạt |
| Frontend `npm.cmd run build` | TypeScript và Vite | Đạt. Vite cảnh báo `attempt-sync.ts` được import cả tĩnh và động nên chưa tách được thành gói riêng |
| Frontend `tests/*.test.mjs` | Node và tsx | **209/209 đạt** |
| Backend toàn bộ tệp `.test.mjs` và `.integration.mjs` | Node, PGlite, PostgreSQL 19 | **200 ca, 196 đạt, 3 lỗi, 1 bỏ qua**. Số liệu của một lần chạy đầy đủ với mã gốc, chưa cộng các phép thử chẩn đoán |
| Dọn điểm Speaking | PGlite, worker thật với nhà cung cấp giả | Trước có 7 và 6. Sau khi hết hạn, `retained_band=null`, `details={}`, `transcript_rows=null`. Lặp lại vẫn mất điểm |
| Dọn điểm Writing Task 2 | Thay dữ liệu kết quả trong ca kiểm tra dọn bằng mẫu Writing một Task, cùng truy vấn dọn | Band Task 7, các điểm 7/7/6/7 và `overallBand=null` cho kết quả lưu điểm rỗng. Đây là kiểm tra phần dọn, chưa chạy toàn luồng Writing thật |
| Xóa Test giữa | PostgreSQL và hàm kiểm tra XLSX phía trình duyệt | Xóa Test 2 để lại thứ tự 1, 3. Giao diện từ chối Test 4, máy chủ yêu cầu Test 4 để tạo mới |
| Cập nhật công khai và xóa đồng thời | PostgreSQL, hai giao dịch, dùng khóa của dịch vụ và mô phỏng bước cập nhật công khai | Một kết nối trả `EXAM_NOT_DELETABLE`. Với pool 4 kết nối, xác nhận giao dịch xóa chờ khóa, sau khi giao dịch công khai commit thì xóa thành công, còn 0 bản ghi Test. Chưa thử bằng hai trình duyệt |
| Luồng Speaking đã nghiệm thu trước đó | [Kiểm tra Speaking](#speaking-từ-bản-chép-lời) | Đã có bằng chứng phiên âm, nhận xét từng câu, hai điểm AI theo Part, gửi giáo viên, giữ nháp, công bố và đọc sau F5. Mỗi yêu cầu mới dùng một lượt, gửi trùng không trừ tiếp. Giữ nguyên quyết định bỏ chấm audio AI |

### Speaking từ bản chép lời

Đã sửa và kiểm thử luồng học viên gửi Speaking cho AI và giáo viên. Giữ bố cục, nút và cách tự điền điểm trên phiếu mới. Chưa triển khai. Không cần migration mới cho thay đổi này.

#### Công việc đã thực hiện

- Worker chỉ dùng Groq Whisper để phiên âm. Gemini nhận câu hỏi và bản chép lời theo Part, chấm Từ vựng và Ngữ pháp khi đủ dẫn chứng. Mạch ý chỉ có nhận xét. Điểm Phát âm, Trôi chảy và mạch lạc, band Part và band toàn bài để trống.
- Chặn xử lý chấm audio AI trong worker. Giữ khả năng đọc kết quả cũ và phiên âm lại miễn phí cho bài đủ điều kiện.
- Cập nhật lời hướng dẫn cho học viên. Giữ cơ chế tính một lượt cho mỗi yêu cầu mới được chấp nhận, một lần cho AI và một lần cho giáo viên.
- Giữ bản chép lời và gợi ý AI trên phiếu giáo viên. Điểm giáo viên đã lưu được ưu tiên khi tải lại.
- Bỏ khối hướng dẫn màu vàng phía trên các ô chấm Speaking và Writing. Giữ điểm gợi ý cạnh từng tiêu chí và cách tự điền điểm.
- Với Part nhiều bản ghi, Gemini nhận các đoạn văn bản có mã, nhận xét từng câu và đề xuất hai điểm chung cho cả Part. Máy chủ lấy nguyên văn từ mã đoạn. Học viên và giáo viên đều xem được nhận xét từng câu.
- Mở lại yêu cầu Speaking bị lỗi phản hồi AI bằng nút **Chấm lại bằng AI**. Dùng lại bản chép lời đúng phiên bản và lượt đã gửi.
- Giữ hai mục tham khảo Speaking trên phiếu giáo viên. **Nhận xét của AI từng tiêu chí** hiển thị điểm và nhận xét ngắn cho Từ vựng và Ngữ pháp theo Part. **Nhận xét AI và bản chép lời** giữ bản chép lời, nhận xét chi tiết, dẫn chứng và nhận xét mạch ý. Phiếu mới chỉ nhận điểm Từ vựng và Ngữ pháp từ các Part được giao, kể cả khi bài trước đây từng chấm cả audio.
- Khôi phục bảng điểm và cách hiển thị kết quả cũ của học viên. Bảng Speaking có đủ bốn thanh tiêu chí. Với bài AI chấm từ bản chép lời, hai tiêu chí cần nghe bản ghi và band tổng hiển thị dấu gạch ngang khi chưa có điểm.

#### Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Build frontend, build và typecheck backend | Windows, Node.js 26 | Đạt. Vite cảnh báo về cách import `attempt-sync.ts`. |
| 7 tệp kiểm thử backend, gồm hàng đợi, chấm Speaking, hợp đồng AI và lượt chấm | Node test, PGlite | 67/67 đạt. Kiểm tra ghép nhận xét đúng câu, chấm lại không trừ thêm lượt và chặn hai chế độ audio. |
| Trạng thái các yêu cầu đã lưu | Supabase, chỉ đọc mã lỗi và số lượng | Part 1 có 5/5 bản chép lời, lỗi `INVALID_PROVIDER_RESPONSE`. Part 2 hoàn tất với 1/1. Không gửi lại bài người học. |
| Gọi Gemini thật bằng văn bản tự tạo | Backend, Gemini Free | Part 1 với 5 câu trả 5 nhận xét và điểm 7, 7. Part 2 một câu trả 5, 6. Part 3 với 3 câu trả 3 nhận xét và điểm 6, 7. Điểm theo thứ tự Từ vựng, Ngữ pháp. |
| Mô phỏng phản hồi thiếu nhận xét một câu rồi gửi lại | Edge 159, PGlite, Groq và Gemini mô phỏng | Part 1 và Part 3 mỗi bài 3 bản ghi. Chấm lại đúng mã yêu cầu, vẫn còn 4 lượt sau cả hai lần gửi AI, tổng cộng 3 lần phiên âm mỗi bài. F5 vẫn thấy 3 nhận xét, 2 điểm. Giáo viên đọc được từng nhận xét, lưu nháp và công bố. |
| `ai-reference`, `band-summary`, `ws-history` | Node test, tsx | 19/19 đạt. Phiếu tự điền đúng hai tiêu chí cho Part có kết quả. Điểm audio cũ không được dùng làm điểm gợi ý. |
| Đối chiếu bảng điểm học viên và phiếu giáo viên | Edge 159, dữ liệu mẫu cô lập | Speaking Part 2 giữ bốn thanh điểm sau F5, hai tiêu chí có điểm AI. Phiếu giáo viên Writing không còn khối hướng dẫn màu vàng, vẫn có đủ bốn nhận xét và bốn điểm tự điền. |
| Xóa điểm tự điền rồi lưu nháp | Edge 159, Part 1 có ba bản ghi mô phỏng | F5 giữ nguyên các ô giáo viên đã xóa. Nhập lại điểm, lưu và công bố 7,5 thành công. |
| Mở đồng thời mục ngắn và mục chi tiết trên phiếu giáo viên | Edge 159, Part 1 và Part 2 mô phỏng | Mục ngắn chỉ có Từ vựng 7,0 và Ngữ pháp 6,0 kèm nhận xét. Mục chi tiết vẫn có bản chép lời và nhận xét mạch ý. |
| Học viên gửi Part 1 rồi F5 | Edge 159, API ứng dụng, PGlite, WAV mẫu, Groq và Gemini mô phỏng | Một lần phiên âm, một lần chấm văn bản. Còn 4/5 lượt. F5 giữ bản chép lời, Từ vựng 7 và Ngữ pháp 6. |
| Gửi giáo viên, F5 và gửi trùng | Cùng bài trên Edge và dịch vụ chấm | Mở hộp thoại còn 4 lượt. Xác nhận còn 3, F5 thấy Chờ phân công. Gửi trùng giữ 3 lượt. |
| Giáo viên xem, lưu nháp, F5 và công bố | Edge, phiên giáo viên được phân công | Đọc được bản chép lời. Phiếu có hai ô trống và hai điểm 7, 6. Giáo viên đổi 7 thành 8, giữ 6, cho hai ô còn lại 8. Bản nháp được giữ. Công bố 7,5 và học viên đọc được nhận xét sau F5. |

#### Phần còn mở

Đợt 8 còn kiểm tra giới hạn đăng nhập trên hai mạng sau khi cập nhật Render và nhận thư qua hộp thư thử được phép. Nếu cần dùng khôi phục mật khẩu ở máy phát triển, bổ sung URL localhost theo [hướng dẫn triển khai](#trien-khai). Giữ ba lịch dọn tắt đến khi có quyết định riêng. Trước lần dọn thật cần kiểm tra khả năng phục hồi cả DB và tệp, rồi xem lại số lượng mới nhất.

- Không có phản hồi thô của lần lỗi cũ để xác định trường sai. Đợt này chưa đo chất lượng Groq hoặc hiệu chuẩn điểm Gemini với giáo viên. Các bài tự tạo dùng để kiểm tra cách trả kết quả.

#### Bước tiếp theo

1. Khi cần đo chất lượng, dùng bài có quyền gửi nhà cung cấp và đối chiếu với bản chép lời cùng phiếu giáo viên độc lập.

#### Tài liệu và cách tái hiện

Xem [hợp đồng API](../API.md), [BR-CREDIT-001](../BUSINESS_RULES.md), [kiểm thử worker](../../backend/tests/ws-attempts.integration.mjs) và [kiểm thử tự điền điểm](../../frontend/tests/ai-reference.test.mjs). Để tái hiện trên giao diện, dùng bài Speaking đã lưu và còn hạn, thực hiện lần lượt bốn thao tác gửi AI, gửi giáo viên, lưu nháp và công bố. Kiểm tra lại sau F5 ở mỗi bước.

### Ba ca kiểm thử đã sửa và một ca chưa chạy

| Ca | Nguyên nhân đã kiểm tra | Trạng thái sau đợt 1 |
|---|---|---|
| [Chi tiết bộ đề](../../backend/tests/exam-detail.integration.mjs#L60) | `attempt_type='REAL'` vi phạm ràng buộc. Đổi loại hợp lệ còn gặp khóa ngoại do chưa tạo học viên | Đã tạo và dọn học viên giả, dùng `FULL_SKILL`. Cả hai kiểm tra số lượt đã đạt |
| [Vòng đời Test](../../backend/tests/exams-services.test.mjs#L168) | Mẫu chỉ có một câu, thiếu văn bản và nhóm câu hỏi. Bộ kiểm tra công khai yêu cầu đủ ba Passage và 40 câu | Đã dùng mẫu Reading ba Passage, 40 câu. Đạt cả nhánh từ chối đề thiếu và đăng đề đủ |
| [Phiên Listening/Reading](../../backend/tests/lr-sessions.integration.mjs#L18) | Schema PGlite rút gọn chưa có `public.ai_feedback_jobs` mà truy vấn tiến độ đã tham chiếu | Đã bổ sung bảng và các cột cần thiết vào schema thử. Ca lưu và khôi phục phiên đã đạt |
| [JWT và bộ nhớ đệm hồ sơ](../../backend/tests/auth-jwt.test.mjs) | Bỏ qua vì đợt cô lập không cấp thông tin đăng nhập quản lý thật | Chạy riêng với tài khoản thử được phép dùng. Xác nhận hồ sơ, quyền và thay đổi trạng thái tài khoản |

## Phần còn mở

Các mục P1 và P2-01 đến P2-06 đã có kết quả trên dữ liệu thử. P2 ảnh hưởng một luồng hoặc còn thiếu bằng chứng nghiệm thu. P3 là cải thiện và việc có thể làm sau.

### Phát hiện đợt 6 và tiêu chí kiểm tra lại

Bảng dưới ghi nhận tại cuối đợt 6. Đợt 7 đã xử lý cả bảy mục. Tiêu chí so hai lần thi của R6-02 trong bảng là yêu cầu cũ.

| Mã | Tái hiện và ảnh hưởng | Điều kiện đạt sau sửa |
|---|---|---|
| R6-01 · P2 | **Lịch sử thiếu band Writing lẻ.** [Mã tạo lượt](../../backend/src/modules/attempts/attempts.repository.ts#L284) lưu `FULL_SKILL` cùng `selected_scope.wsSections=[2]`. Dựng lại dữ liệu này trong [ca lịch sử](../../backend/tests/learner-study.integration.mjs#L321) thay cho `SECTION`. Đặt band Task 2 bằng 7, band tổng rỗng. Cả `COMPLETED` và `EXPIRED` trả `band=null`, `bandSource=null` tại `/learner/results?group=WS&kind=all`. [MyWS](../../frontend/src/pages/results/MyWS.tsx#L102) mất nhãn điểm. | [Truy vấn](../../backend/src/modules/learner/study-overview.ts#L153) đọc đúng phạm vi mới và dữ liệu cũ. Hiện 7,0 và nguồn AI trước lẫn sau hết hạn. Không tính vào trung bình. Đối chiếu BR-PROFILE-001. |
| R6-02 · P2 | **Chênh lệch bị bài luyện chi phối.** Ba bài Writing đủ hai Task lần lượt là Thi thật 6, Thi thật 7, Practice 5. [Dashboard](../../backend/src/modules/learner/study-overview.ts#L238) trả `latest=5, previous=7` ở cả 7 và 30 ngày. [Thẻ điểm](../../frontend/src/components/profile/SkillAverages.tsx#L45) tính giảm 2. | Trung bình toàn thời gian vẫn là 6 từ ba bài. Chênh lệch phải là +1 từ hai lần Thi thật theo BR-PROFILE-003. Đồng bộ [ca kiểm tra cũ](../../backend/tests/learner-study.integration.mjs#L311) và hợp đồng API. |
| R6-03 · P2 | **Band Speaking cũ bị che.** Gọi [savedAiScores và aiBandView](../../frontend/src/lib/grading/band-summary.ts#L39) với hai kết quả hết hạn cùng Part 2. Kết quả cũ có band phần 7, bản chép lời mới có hai điểm tiêu chí. Cả hai band tổng rỗng. Chỉ có kết quả cũ thì nhận 7, có cả hai thì nhận null. | Chỉ lấy band cũ nếu trùng phạm vi. Giữ nguồn, thời điểm và nhận xét mới riêng. Không suy ra band tổng từ hai điểm, không gửi ghi âm đi chấm AI. |
| R6-04 · P2 | **Ảnh mới còn trong kho sau hoàn tác.** Đếm đối tượng trong [ca thay ảnh](../../backend/tests/exam-import.integration.mjs#L285). Thay ảnh bằng ảnh cùng tên khác nội dung rồi hoàn tác. Đường dẫn cũ đúng, số tệp vẫn là 2 trước và sau. [Hàm hoàn tác](../../backend/src/modules/exams/exam-import.service.ts#L249) chưa thu hồi tệp mới. | Chỉ thu hồi tệp phát sinh của lần nhập khi không còn tham chiếu. Thử lại an toàn khi kho lỗi. Phân biệt với giao dịch nhập lỗi đã có xử lý riêng. |
| R6-05 · P2 | **Hướng dẫn ghi đè chưa đúng.** [Hộp nhập](../../frontend/src/components/exams/WsImportDialog.tsx#L34) ghi sẽ giữ nguyên ghi âm. [Máy chủ](../../backend/src/modules/exams/exam-import-assets.ts#L73) thay tệp Section được khai trong Excel. Phát hiện qua đối chiếu mã. | Làm rõ phần được thay và phần được giữ trước khi xác nhận. Chưa đổi giao diện. |
| R6-06 · P3 | **Lỗi nhập thiếu vị trí.** Gửi hai trường `section_1_audio:25` và `section_1_audio:26` vào [hàm kiểm tra](../../backend/src/modules/exams/exam-import-assets.ts#L30). Hệ thống từ chối đúng nhưng chỉ trả thông báo chung. | Nêu `Huong_dan`, B26 và tên trường nếu xác định được. Xác nhận lỗi không ghi nháp theo BR-IMPORT-001. |
| R6-07 · P3 | **Chi tiết biểu đồ khó truy cập.** [Biểu đồ](../../frontend/src/components/profile/ActivityPanel.tsx#L52) có `aria-hidden=true`. Trên Edge, không cột nào trong bảy cột nhận tiêu điểm. | Có cách đọc từng ngày bằng bàn phím, cảm ứng và trình đọc màn hình. Cần thử lại với thiết bị hỗ trợ thật. |

### P2 · Nghiệm thu thêm bằng tài khoản và dịch vụ thử

Đây là danh sách nghiệm thu thêm trên môi trường thật. Đợt 3–6 đã kiểm tra bằng dữ liệu thử. Các ca cần dịch vụ thật chỉ thực hiện khi có môi trường thử riêng và được cho phép. Các mục dưới đây không phải danh sách lỗi đã xác nhận.

| Nhóm | Kịch bản còn cần xác nhận |
|---|---|
| P2-06, kho tệp | Đã ghép theo tên và kiểm tra hoàn tác. Khi có môi trường thử riêng, kiểm tra phát tệp thật và khôi phục sau gián đoạn Storage. |
| AUTH-01/02, tài khoản nhân sự | Đã thử phân quyền hai phiên, JWT ký tạm và mô phỏng nhà cung cấp. Còn kiểm tra JWT quản lý thật, nhận thư xác minh và khôi phục, đăng nhập Google, TOTP và đổi mật khẩu bằng tài khoản thử trên Supabase. |
| Khách và Người học | Trang chủ, bộ đề và bài mẫu chỉ hiển thị nội dung công khai. Kiểm tra mở lại link đã ẩn, chuyển sang đăng nhập, số lượt hoàn thành và bộ đề liên quan |
| Listening và Reading | Thử rớt mạng, tải lại, hai tab sửa cùng câu, hết giờ khi đóng tab, tiếp tục nghe, nộp lại. Đúng đáp án, thang Academic/General, chỉ tăng một phiên và đúng phạm vi tính band |
| SPK-18, Writing | Speaking thử micro thật, nhiều câu, thu lại, mất mạng lúc tải, hủy, sang thiết bị khác, hết hạn, nghe và tải trọn tệp theo quyền. Writing thử Academic có ảnh và General, một Task và đủ hai Task, tự lưu và khôi phục sau F5 |
| Chấm giáo viên, lượt, thông báo | Kiểm tra hạn mức 5 lượt/tuần dùng chung, hết lượt, bonus, đổi tuần, hủy và hoàn đúng một lần theo điều kiện, quá hạn phân công, đổi giáo viên và công bố. Kiểm tra thông báo đúng người, mở đúng bài, chạy lại không nhân đôi |
| AI-S-07, AI-W-05 | Đối chiếu với bản chép lời chuẩn và phiếu chấm độc lập có quyền sử dụng. Đo độ chính xác phiên âm khi có giọng Việt và tiếng nền. So từng tiêu chí đúng phạm vi, độ lệch, dẫn chứng và độ ổn định khi chấm lặp. Chỉ đánh giá hai điểm AI Speaking. Kiểm tra điều kiện dùng dữ liệu của nhà cung cấp trước khi gửi bài thật |
| Từ vựng, bài mẫu, hoạt động | Nhập trùng, sửa nháp, đổi và gỡ ảnh, ghi chú riêng, ôn flashcard rồi tải lại, điểm danh sát nửa đêm giờ Việt Nam. Đối chiếu chín bài Speaking đã soạn với kho hiện tại trước khi quyết định nhập thêm |
| Hỗ trợ và quản lý | Đã kiểm tra gửi, đóng phiếu, thông báo, quyền, F5 và xóa tài khoản giả có bản ghi khi Storage hoặc Auth lỗi. Còn đối chiếu với tài khoản thử và kho tệp thật khi xóa tài khoản có yêu cầu chấm đang mở và tệp đính kèm. |

### P3 · Tối ưu, tài liệu và phần mở rộng

- Đo số truy vấn đếm lượt của trang chủ. Phần gộp truy vấn tiến độ và tổng hợp band đã xử lý ở đợt 5.
- Cho phép đọc chi tiết từng ngày của [biểu đồ](../../frontend/src/components/profile/ActivityPanel.tsx#L52) bằng bàn phím, chạm và trình đọc màn hình. MyWS đã thử bốn độ rộng. Vite cảnh báo `attempt-sync.ts` được nhập cả tĩnh và động. Kiểm tra xem tách gói có lợi trước khi thay đổi.
- [PRD](../PRD.md#L18), [TASKS](../TASKS.md#L3) và [API](../API.md#L378) đã cập nhật. Còn chuẩn hóa cách dựng DB thử và lệnh chạy test chung.
- Để riêng CT-15 tạo nháp từ phiên bản lưu trữ và [AI tạo đề từ tài liệu](../TASKS.md#L14). Đã bỏ liên kết tới kế hoạch thất lạc trong TASKS. Hai tính năng là phần mở rộng.

## Standards

### Đợt 9

- [Quy tắc 3 và 4](../RULES.md) yêu cầu kiểm tra thời hạn theo máy chủ và giữ ranh giới phiên. Đã bổ sung kiểm tra qua mốc hết hạn và ngăn gửi lại dưới danh tính khác.
- [Hợp đồng API](../API.md) trước đây ghi cookie 7 ngày và ảnh từ vựng từ 24 giờ. Đã sửa hướng dẫn theo mã hiện có là 48 giờ kể từ khi làm mới và ảnh hơn 24 giờ. Điều kiện bảo vệ bài ở truy vấn xem trước, nhận lô và worker AI đang khớp nhau. Mã SQL lặp ở ba nơi là điểm cần đối chiếu nếu thay quy tắc sau này.

### Đợt 6

- R6-03 liên quan BR-PROFILE-001. Chọn theo band tổng làm mất band Part cũ khi có thêm điểm bản chép lời.
- R6-05 và R6-06 liên quan IMPORT-04 đến IMPORT-06 và BR-IMPORT-001. Hướng dẫn giữ ghi âm không phản ánh việc thay tệp. Một số lỗi kiểm tra thiếu vị trí.
- [Route mục tiêu](../../backend/src/modules/learner/study.routes.ts#L103) đang ghép trường mục tiêu và mở giao dịch. Nên tách quy tắc này sang service theo [kiến trúc](../ARCHITECTURE.md#L28), giữ hành vi khóa và lưu giữa hai tab.
- Nhận định bảo trì. [testTargetIssue](../../frontend/src/lib/exams/ws-import.ts#L290) còn nhánh nhận số lượng Test dù nơi gọi trong ứng dụng truyền danh sách số thứ tự. Có thể đơn giản hóa sau khi chuyển các ca kiểm tra cũ.

### Đánh giá ban đầu

Đánh giá ban đầu tại `3971e4c`. Mục mức cao đã xử lý trong FIX-01. Mục mức trung bình liên quan hiển thị điểm hết hạn đã xử lý trong FIX-05. Đường phân cách đã được kiểm tra trong FIX-09. Đợt 5 đã thay kiểm tra theo vị trí bằng mã tiêu chí và thống nhất bộ lọc ở backend. Frontend giữ kiểm tra phòng trường hợp nhận dữ liệu cũ.

Rà soát theo quy chuẩn ghi nhận ba vấn đề và hai nhận xét cấu trúc. Nghiêm trọng nhất là mất điểm AI khi hết hạn.

- **Cao.** [ai-feedback-queue.ts dòng 68–74](../../backend/src/modules/grading/ai-feedback-queue.ts#L68) chỉ lưu `retained_band` khi `overallBand` là số, rồi xóa `details`. Speaking mới và Writing một Task có band tổng rỗng. Hành vi trái BR-PROFILE-001 và [DATABASE](../DATABASE.md#L19). [Bài kiểm thử](../../backend/tests/ws-attempts.integration.mjs#L1009) mới kiểm trường hợp có band tổng 6,5. Bổ sung trường hợp Speaking 7 và 6 cùng Writing một Task.
- **Trung bình.** Ngay cả bài có band tổng được giữ, [dịch vụ](../../backend/src/modules/grading/ai-feedback.service.ts#L194) trả EXPIRED chỉ có metadata. [Trang kết quả](../../frontend/src/pages/results/ResultWS.tsx#L183) có thể báo chưa có điểm khi Hồ sơ vẫn tính band. Thống nhất [API](../API.md#L125) với BR-PROFILE-001 và chỉ trả điểm số còn được lưu.
- **Nhẹ.** [AiFeedbackJob.tsx](../../frontend/src/components/grading/AiFeedbackJob.tsx#L154) dùng `divide-y` thiếu `divide-solid` khi [preflight tắt](../../frontend/tailwind.config.js#L3). Cần kiểm tra vạch phân cách từng câu trên giao diện.
- **Cấu trúc.** [speaking-feedback.service.ts](../../backend/src/modules/attempts/speaking-feedback.service.ts#L136) xác định tiêu chí bằng vị trí 1 và 2. Đổi thứ tự có thể khiến bài đủ điểm bị coi là thiếu bằng chứng. Đã chuyển sang mã tiêu chí ở đợt 5.
- **Cấu trúc.** [Dịch vụ](../../backend/src/modules/grading/ai-feedback.service.ts#L143), [phiếu giáo viên](../../frontend/src/pages/grading/TeacherGrade.tsx#L123) và [hàm lấy điểm tham khảo](../../frontend/src/lib/grading/ai-reference.ts#L49) lọc lặp tiêu chí. Đã dùng chung quy tắc lấy điểm từ bản chép lời ở backend. Giữ bộ lọc giao diện cho dữ liệu cũ.

## Spec

### Đợt 9

- BR-PROFILE-001 yêu cầu hiện band bài lẻ và để điểm giáo viên đã công bố thay cho AI. Trường điểm toàn kỹ năng có thể trống với bài lẻ. R9-01 dùng phiếu giáo viên cho lịch sử, không đổi cách tính trung bình.
- BR-CONTENT-002 chặn đọc ngay tại hạn. R9-02 có ca trước hạn khi bắt đầu truy vấn và đúng hạn khi trả kết quả.
- BR-AUTH-SESSION-001 và AUTH-02 yêu cầu khôi phục đúng phiên. R9-03 đến R9-05 kiểm tra đường lỗi bằng dịch vụ giả. Chưa kiểm tra lại OAuth với tài khoản thật sau các thay đổi này.

### Đợt 6

- R6-01. [BR-PROFILE-001](../BUSINESS_RULES.md#L42) yêu cầu hiện band phần, nhưng truy vấn dùng loại lượt để suy ra phạm vi mà bỏ qua danh sách phần đã chọn.
- R6-02. [BR-PROFILE-003](../BUSINESS_RULES.md#L44) trước đợt 7 so hai bài Thi thật. Yêu cầu mới so trung bình Thi thật với mục tiêu.
- R6-04. Hoàn tác ghi đè phục hồi nháp nhưng còn tệp mới trong kho giả. Cần kiểm tra tham chiếu và khả năng thử lại theo [quy tắc quản lý tệp](../TASKS.md#L113).
- R6-05. [IMPORT-06](../TASKS.md#L37) chỉ giữ âm thanh cũ ở phần không thay tệp. Lời hướng dẫn cũ dễ gây hiểu nhầm.

**Tổng kết rà soát.** Standards có năm phát hiện, đáng chú ý là mất band Speaking cũ. Spec có bốn phát hiện, đáng chú ý là thiếu điểm bài lẻ và sai chênh lệch lần thi. R6-05 xuất hiện trên cả hai trục. R6-07 là kiểm tra bổ sung trên Edge. Không cộng các số này để tính tổng lỗi.

### Đánh giá ban đầu

Đánh giá ban đầu tại `3971e4c`. Hai phát hiện P1 đã xử lý trong FIX-01 và FIX-02. Mục P2 về thứ tự Test đã xử lý trong FIX-04.

Rà soát theo yêu cầu ghi nhận ba sai lệch nghiệp vụ và một nhóm tài liệu. Hai sai lệch P1 có thể làm mất điểm hoặc mất Test.

- **P1.** Khi bài hết hạn, điểm AI thiếu band tổng bị xóa. BR-PROFILE-001 yêu cầu tách điểm khỏi nội dung. Cần chạy dọn hai lần và kiểm tra điểm cùng phản hồi theo [quy tắc hiện hành](#luu-ai).
- **P1.** [deleteTestInTx](../../backend/src/modules/exams/exam-tests.service.ts#L174) đọc thời điểm công khai và số lượt làm trước khi khóa bộ đề. Nếu phải chờ [giao dịch công khai](../../backend/src/modules/exams/exam-skills.service.ts#L338), lệnh xóa vẫn dùng dữ liệu cũ. Cần kiểm lại BR-EXAM-006 sau khi giữ khóa và thử đồng thời.
- **P2.** [Thao tác xóa](../../backend/src/modules/exams/exam-tests.service.ts#L204) không đánh lại thứ tự. Khi còn Test 1 và 3, [hộp nhập](../../frontend/src/components/exams/WsImportDialog.tsx#L103) và [bộ kiểm tra](../../frontend/src/lib/exams/ws-import.ts#L290) chỉ nhận đến 3, trong khi [backend](../../backend/src/modules/exams/exam-import.service.ts#L151) chỉ cho tạo 4. Đánh số lại trong giao dịch theo BR-EXAM-006.
- **Tài liệu.** Các ghi chú cũ về AI, trang Khách và nhập đề được cập nhật trong đợt 5 và đợt 6.

## Bước tiếp theo

1. Nghiệm thu bổ sung trên giao diện bằng phiên quản lý đã đăng nhập, kiểm tra xem trước và áp dụng transcript vào một đề thử. Giữ ba lịch dọn tắt đến khi chủ dự án chủ động bật.
2. Nghiệm thu theo từng vai trò bằng tài khoản riêng. Ghi lại dữ liệu trước và sau, số lượt, thời điểm, trạng thái và kết quả khi F5. Cập nhật trạng thái trong tài liệu sau khi từng ca đạt.

## Tài liệu và cách tái hiện

- Căn cứ gồm [bàn giao](../BAO_CAO_BAN_GIAO.md), [quy tắc](../RULES.md), [quy tắc nghiệp vụ](../BUSINESS_RULES.md), [tổng hợp 05/12](2026-12-05-tong-hop.md), [hồ sơ và trang Khách](2026-12-05-nghiem-thu-avatar-trang-khach-onboarding.md) và [chấm W/S](2026-12-06-tong-hop-cham-ai-speaking-writing.md).
- Frontend chạy từ `frontend` bằng `node --import ../backend/node_modules/tsx/dist/loader.mjs --test --test-concurrency=3 --test-reporter=tap tests/*.test.mjs` sau khi có phụ thuộc của hai ứng dụng.
- Backend build trước. Dùng PostgreSQL tạm tách biệt có các bảng đề, lượt làm, từ vựng, lượt chấm, trường tài khoản theo migration 24 và bảng giả `storage.objects`. Áp dụng thêm [migration 39](../csdl/39_listening_transcription_jobs.sql) cho ca phiên âm Listening và [migration 40](../csdl/40_teacher_pending_default.sql) cho mặc định nhận bài. Dùng [migration 41](../csdl/41_ws_retention_30_days.sql) để kiểm tra gia hạn Writing và Speaking trên dữ liệu giả. Đặt `TEST_DATABASE_URL` trong môi trường tiến trình trước khi chạy, dùng PostgreSQL thử tại `127.0.0.1`. Hai biến riêng `TEST_EXAM_DETAIL_DATABASE_URL`, `TEST_EXAM_IMPORT_DATABASE_URL` có thể ghi đè cho đúng bộ test. Với ca đọc Landing, trỏ cả `DATABASE_URL` của tiến trình thử vào cùng DB tạm. Các bộ test ghi tự tạo người dùng. Để chạy lại phần Edge quản lý, bổ sung bảng nhật ký, hỗ trợ và thông báo từ SQL 17, 21 và 23 trên DB thử. Đặt `TEST_LANDING_POOL=1`, `TEST_VOCABULARY_DB=1`, `SAMPLE_TEST_PGLITE_MODULE` tới mô-đun PGlite. Tắt các ca gọi nhà cung cấp thật. Chạy `node --import ./node_modules/tsx/dist/loader.mjs --test --test-concurrency=2 --test-reporter=tap` kèm danh sách các tệp test và integration. Không dùng DB chính cho bộ test ghi dữ liệu.
- Để tái hiện P1-01, trong ca quét hết hạn của [ws-attempts](../../backend/tests/ws-attempts.integration.mjs#L999), kiểm tra thêm `retained_band` trước và sau dọn với `overallBand=null`. Để tái hiện P1-02, giữ khóa bộ đề ở giao dịch A, cập nhật trạng thái và thời điểm công khai, cho giao dịch B gọi xóa, chờ xác nhận B đang đợi khóa rồi commit A. Kiểm tra lại cả Test và kỹ năng sau khi B kết thúc.

<a id="trien-khai"></a>

## Hướng dẫn triển khai và vận hành bản demo

Bản demo đã được chủ dự án triển khai. Trong hướng dẫn bên dưới, thay `ten-web.vercel.app` bằng `ieltspace-omega.vercel.app` và `ten-api.onrender.com` bằng `ieltspace.onrender.com`. Đợt 8 đã đặt Health Check Path trên Render. Không chạy migration trên Supabase chính. Xem [kết quả đợt 8](#dot-8).

Đã kiểm tra nhánh GitHub, lệnh build, biến cấu hình, các đường dẫn đăng nhập và tác vụ nền. Nếu dùng chung Supabase với máy phát triển, backend mới có thể xử lý các yêu cầu chấm và thông báo đang chờ ngay khi khởi động. Dừng backend phát triển khi chuyển sang chạy bản demo chung. Nếu cần thử hoàn toàn độc lập, dùng database, khóa và kho tệp thử riêng.

### 1. Lấy địa chỉ web trên Vercel

1. Vào [Vercel](https://vercel.com/new), đăng nhập bằng GitHub, chọn kho IELTSpace và bấm Import. Kiểm tra nhánh Production là `main`.
2. Chọn Vite, Root Directory `frontend`, Install Command `npm ci --include=dev`, Build Command `npm run build`, Output Directory `dist`. Giữ [cấu hình chuyển hướng](../../frontend/vercel.json) cho đăng nhập và đặt lại mật khẩu.
3. Nếu chưa có URL Render, đặt tạm `VITE_API_URL=/api` để bản build đầu tiên không gọi localhost. Deploy để lấy tên miền Production ổn định. Chưa dùng bản này để đăng nhập. Sau bước 2 phải đổi URL và triển khai lại.

### 2. Tạo backend trên Render

Vào [Render](https://dashboard.render.com/), chọn New, Web Service, kết nối cùng kho GitHub. Chọn nhánh `main`, Root Directory `backend`, runtime Node, một instance. Chọn khu vực gần database. Có thể dùng Free khi demo. Đặt Health Check Path `/api/health`.

| Trường | Giá trị |
|---|---|
| Build Command | `npm ci --include=dev && npm run prisma:generate && npm run build` |
| Start Command | `npm start` |

Trong Environment, đặt các biến sau. Render tự cấp `PORT`. Nếu tên miền Render thực tế khác ví dụ, cập nhật callback sau khi dịch vụ được tạo.

```dotenv
NODE_ENV=production
NODE_VERSION=24.x
FRONTEND_ORIGIN=https://ten-web.vercel.app
AUTH_EMAIL_REDIRECT_URL=https://ten-web.vercel.app/login
AUTH_GOOGLE_CALLBACK_URL=https://ten-api.onrender.com/api/auth/google/callback
COOKIE_SAME_SITE=none
NOTIFICATION_WORKER_ENABLED=true
GRADING_WORKER_ENABLED=true
ATTEMPT_CLEANUP_WORKER_ENABLED=false
SAMPLE_MEDIA_CLEANUP_WORKER_ENABLED=false
VOCABULARY_IMAGE_CLEANUP_WORKER_ENABLED=false
```

Chép riêng các giá trị cần thiết từ `backend/.env` vào Render, theo [cấu hình backend](../../backend/src/config.ts). Giữ nguyên tên bucket có dữ liệu và không thêm dấu gạch chéo cuối `FRONTEND_ORIGIN`.

| Chức năng | Biến đưa vào Render |
|---|---|
| Database và Auth | `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| Đề, bài mẫu và tệp cũ | Giữ các biến `STORAGE_BUCKET_*` đang cấu hình |
| R2 | `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_AVATAR_BUCKET`, `R2_RECORDINGS_BUCKET`, `R2_VOCABULARY_BUCKET` |
| Chấm AI và phiên âm | `GEMINI_API_KEY` giữ danh sách phân cách bằng dấu phẩy, `GROQ_API_KEY`, `GROQ_API_KEY_PILOT` nếu có. Chép `GEMINI_FEEDBACK_FREE_TIER_CONFIRMED` và `AI_FEEDBACK_GROQ_FREE_TIER_CONFIRMED` theo gói đã xác nhận. Giữ các biến model nếu đang dùng. |
| Từ điển và ảnh | `MW_LEARNERS_KEY`, `MW_DICTIONARY_KEY`, `MW_DICTIONARY_PRODUCT`, `PIXABAY_API_KEY`, `UNSPLASH_ACCESS_KEY` nếu dùng |

Không đưa `TEST_*`, khóa bí mật hay file môi trường vào Git. Không đưa khóa backend lên frontend. Với database hiện có, giữ URL Session pooler cổng 5432. Không chạy `db push`, reset hoặc migrate từ schema Prisma rút gọn. Xem [quy tắc dự án](../RULES.md) và [các migration](../csdl/README.md).

Tạo dịch vụ, kiểm tra log build và mở `https://ten-api.onrender.com/api/health`. Kết quả mong đợi là `{"status":"ok","service":"ieltspace-backend"}`. Route này chỉ xác nhận Express đang chạy.

### 3. Nối frontend và xác thực

1. Vercel → Project → Settings → Environment Variables → Production. Đổi `VITE_API_URL=https://ten-api.onrender.com/api`. Vào Deployments và Redeploy bản Production. Xác nhận URL trong Network không còn trỏ đến máy phát triển.
2. Supabase → Authentication → URL Configuration. Đặt Site URL là `https://ten-web.vercel.app`. Thêm từng Redirect URL sau và giữ các URL localhost cần dùng khi phát triển.

```text
https://ten-web.vercel.app/login
https://ten-web.vercel.app/reset-password
https://ten-api.onrender.com/api/auth/google/callback
```

3. Nếu dùng Google, kiểm tra Authorized redirect URIs trong Google Cloud trùng URL do Supabase hiển thị ở Google provider, dạng `https://<project-ref>.supabase.co/auth/v1/callback`. Sau đó Supabase mới chuyển trình duyệt tới backend. Backend chuyển tiếp về `/auth/callback` trên web.
4. Nếu dùng email xác nhận hoặc đặt lại mật khẩu cho người ngoài nhóm dự án, kiểm tra SMTP riêng trong Supabase. Kiểm tra cả mẫu email tùy chỉnh nếu còn gắn cứng localhost.

### 4. Quản lý ba lịch dọn dữ liệu

Các lịch chạy trong [tiến trình backend](../../backend/src/server.ts). Khi dùng Render cho buổi báo cáo, chỉ cấu hình trên Web Service chạy backend. Giữ các cờ ở máy phát triển là `false` hoặc không khai báo các biến này. Không đặt các biến này ở Vercel. Không cần tạo lịch trong Supabase.

| Biến môi trường | Công việc | Khoảng nghỉ sau một lượt thành công |
|---|---|---|
| `ATTEMPT_CLEANUP_WORKER_ENABLED` | Dọn W/S hết hạn, bài bỏ dở từ 48 giờ và thử lại tệp lỗi. Bảo vệ bài đang chờ hoặc đã phân công. | 1 giờ |
| `SAMPLE_MEDIA_CLEANUP_WORKER_ENABLED` | Dọn tệp bài mẫu không còn tham chiếu từ bản nháp hoặc bản công bố, thông thường từ 7 ngày. | 24 giờ |
| `VOCABULARY_IMAGE_CLEANUP_WORKER_ENABLED` | Dọn ảnh từ vựng hơn 24 giờ không còn tham chiếu. | 1 giờ |

**Cả ba lịch hiện giữ tắt.** Trước khi cho phép xóa thật, kiểm tra khả năng khôi phục PostgreSQL và cả kho tệp. Sau khi build backend, chạy `npm run cleanup:preview` với đúng DB cần kiểm tra để xem số lượng mới nhất. Lệnh chỉ đọc này không bật lịch.

Khi chủ dự án quyết định bật, vào Render, chọn dịch vụ `ieltspace`, mở Environment rồi Edit. Chỉ đổi biến cần dùng thành `true` và chọn [Save and deploy](https://render.com/docs/configure-environment-variables). [Worker](../../backend/src/jobs/cleanup-worker.ts) bắt đầu lượt đầu ngay khi tiến trình khởi động và có thể xóa thật lúc đó. Kiểm tra dòng `Content cleanup workers:` trong Logs. Để tắt, đổi về `false` rồi triển khai lại. Khi cả ba tắt, log ghi `Content cleanup workers: disabled`. Thao tác tắt không khôi phục dữ liệu đã xóa. Khi Render Free ngủ, lịch tạm dừng.

### Kết quả kiểm tra bản demo

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Sau khi triển khai lại | Vercel và Render | Trang chủ HTTP 200, bản JavaScript dùng `https://ieltspace.onrender.com/api`. Health trả 200. OPTIONS cho login và refresh trả 204 với đúng origin và cho phép cookie. |
| Đối chiếu dữ liệu | Supabase chính, chỉ đọc | Auth health trả 200. API trả đúng một bộ đề có mã khớp dữ liệu đã công bố trong PostgreSQL và bốn mục luyện Writing. Các phép kiểm tra này chưa chứng minh phiên cá nhân được giữ sau F5. |
| Google OAuth trước bản sửa | Vercel và Render | Edge hiển thị lỗi sau khi quay về trang đăng nhập. Bước bắt đầu trả HTTP 200 và đúng callback Render. Cookie PKCE vẫn là Lax trong khi cookie phiên được cấu hình None. Giao diện xóa mã lỗi khỏi URL sau khi đọc nên không xác định được mã của lần đăng nhập thật. |
| Google OAuth sau bản sửa | Backend, Edge trên hai site thử | Đổi [cookie PKCE](../../backend/src/lib/supabase-oauth.ts) sang None khi COOKIE_SAME_SITE=none. Giữ HttpOnly, Secure trên production, hạn 10 phút và phạm vi /api/auth/google. Với Supabase và người dùng giả, Lax dẫn tới invalid_oauth_callback. None trả 200 khi khôi phục phiên và tiếp tục trả 200 sau hai lần tải lại. |
| Hồi quy | Node.js | [Ca khác site](../../backend/tests/google-cookie.test.mjs) thất bại trước khi sửa và đạt sau sửa. Typecheck và build backend đạt. Bốn ca backend và năm ca liên kết xác thực frontend đạt. |
| Nhánh triển khai | Render, Edge | Dashboard ghi nhận commit thành công gần nhất `4c28b87` trên `main`. Chủ dự án xác nhận đã đăng nhập Google được. |
| Health Check | Render | Đã lưu [đường dẫn kiểm tra](https://ieltspace.onrender.com/api/health). API và trang đăng nhập Vercel trả HTTP 200. |
| Email | Supabase, chỉ đọc | Đã bật SMTP riêng. Site URL là Vercel, đã có hai URL đăng nhập và đặt lại mật khẩu trên Vercel cùng callback Google trên Render. Hộp thư thật chưa được kiểm tra. |
| Build và cấu hình | Mã nguồn | Đã đối chiếu [frontend](../../frontend/package.json), [backend](../../backend/package.json), [API](../../backend/src/routes.ts), [worker](../../backend/src/server.ts) và [cookie](../../backend/src/modules/auth/session-cookie.ts). Các thay đổi mã nguồn đợt 8 chưa lên hosting. |
| Lưu bài và chấm | [Mốc gia hạn 13/12](#gia-han-ws) | Báo cáo ghi nhận migration 39–41 đã áp dụng. Chưa truy vấn lại DB trong lần hướng dẫn này. |

### Điều kiện vận hành và các giới hạn

- Kiểm tra F5 với tài khoản thử trên tên miền thật. Nếu cần khôi phục mật khẩu ở máy phát triển, bổ sung `http://localhost:3000/reset-password` vào Redirect URLs. Địa chỉ này chưa có khi kiểm tra. Giữ nguyên các URL của bản demo.
- Giữ tắt cả ba lịch dọn. Sau khi build backend, `npm run cleanup:preview` chỉ thống kê, không cần bật lịch. Xem [ý nghĩa các trường](../API.md#xem-trước-dữ-liệu-đến-hạn).

- [Render Free](https://render.com/docs/free) ngủ sau 15 phút không có truy cập đến. Khi dịch vụ ngủ, việc phân công, chấm AI, xử lý hết giờ và gửi thông báo có thể trễ. Chọn dịch vụ chạy liên tục khi sử dụng thường xuyên.
- Trên hai miền khác nhau, trình duyệt có thể [chặn cookie bên thứ ba](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies). Nếu F5 mất phiên, kiểm tra cookie và yêu cầu refresh. Nên dùng hai tên miền con HTTPS cùng miền gốc khi có tên miền riêng, đổi `COOKIE_SAME_SITE=lax` và cập nhật toàn bộ URL tương ứng.
- [Express sau proxy](https://expressjs.com/en/guide/behind-proxies/) cần nhận đúng IP khách để giới hạn theo IP hoạt động. Bản sửa đợt 8 chỉ tin một bước chuyển tiếp khi `NODE_ENV=production` và `RENDER=true`. Sau khi cập nhật mã lên hosting, kiểm tra giới hạn từ hai mạng khác nhau. Nếu thêm proxy, kiểm tra lại số bước trước khi đổi cấu hình.

### Trình tự nghiệm thu sau khi cập nhật

1. Dùng tài khoản thử để kiểm tra đăng nhập, tải lại trang, đăng xuất, khôi phục mật khẩu và đăng nhập Google. Thử với trình duyệt chặn cookie bên thứ ba.
2. Mở đề, nghe Listening, làm Reading, lưu Writing, ghi âm và nghe lại Speaking. Kiểm tra ảnh và âm thanh sau F5.
3. Dùng bài tự tạo để kiểm tra chấm AI, gửi giáo viên, phân công, lưu nháp và công bố. Xác nhận mỗi yêu cầu mới trừ đúng một lượt. Kiểm tra phiên âm, điểm và thông báo sau F5.

### Tài liệu triển khai

Xem [Vercel monorepo](https://vercel.com/docs/monorepos), [Render Web Service](https://render.com/docs/web-services), [Supabase pooler](https://supabase.com/docs/guides/database/connecting-to-postgres), [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [Google OAuth](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) và [SMTP](https://supabase.com/docs/guides/auth/auth-smtp).
