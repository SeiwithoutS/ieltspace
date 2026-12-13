# Công việc triển khai MVP

Các dòng là backlog đề xuất; cột “Xong khi” là điều kiện nghiệm thu. Trạng thái thực tế tính đến 13/12/2026 nằm ở mục “Trạng thái tổng quan” bên dưới; các dòng không ghi “Xong” hay “Chưa” đã có mã chạy nhưng chưa nghiệm thu bằng dịch vụ thật. Cột “Xong khi” là điều kiện để nghiệm thu từng việc. Kết quả thực chạy ghi theo mã task trong thư mục PROGRESS.

## Trạng thái tổng quan (13/12/2026)

| Nhóm | Trạng thái |
|---|---|
| AUTH, PROFILE, RS-A*, VOC, STAT, GOAL, NOTIF, SAMPLE | Đã có mã và API thật; còn nghiệm thu bằng dịch vụ thật (AUTH-01/02) |
| EXAM, QLBD, WSE, LRE, GQ, CT, RT | Xong; riêng CT-15 là backlog |
| ATT, SPK, WS, CREDIT, GRADE, USER | Đã nối; SPK-18 (kiểm tay trên DB thật) còn mở |
| IMPORT-01..06 và nút Nhập xlsx đề thi | Đã nối ghi nguyên tử, chống gửi lặp và kiểm asset tham chiếu cho bốn kỹ năng. Đã kiểm PostgreSQL cục bộ. Mẫu mới hỗ trợ chọn kèm ảnh Reading, Writing Academic và âm thanh Listening theo tên. Đã thử trên Edge với kho mô phỏng. Cần SQL 29 trước khi triển khai. |
| Trang giới thiệu cho Khách (`Main.tsx`) | Đã đọc bộ đề, các kỹ năng, từ vựng mới và bài mẫu từ API công khai. |
| AI chấm bài | Đã có chấm Writing, phiên âm và đánh giá từ vựng, ngữ pháp Speaking. Hiệu chuẩn với phiếu độc lập còn mở. |
| AI tạo đề từ tài liệu | Chưa thực hiện, thuộc phần mở rộng. |

Chi tiết xem [báo cáo tổng hợp 13/12](PROGRESS/2026-12-13-ra-soat-toan-du-an.md).

[Kế hoạch và kết quả sáu đợt người học](PROGRESS/2026-11-20-tong-ket.md#kế-hoạch-và-kết-quả-sáu-đợt-người-học)

[Kế hoạch ban đầu cho chấm AI Speaking và Writing](intent/backlog-cham-diem-speaking-writing-ai.md).

| Mã | Công việc | Phụ thuộc | Xong khi |
|---|---|---|---|
| AUTH-01 | Kiểm thử đăng ký, xác minh và recovery bằng email thật trên môi trường thử | SMTP, template và redirect đã cấu hình | Đăng nhập trước/sau xác minh đúng kết quả, link recovery chỉ dùng một lần, đăng nhập được bằng mật khẩu mới. |
| AUTH-02 | Kiểm thử Google và khôi phục phiên | Provider và callback đã cấu hình | Tài khoản mới có hồ sơ Người học, tài khoản khóa bị từ chối, F5 khôi phục đúng người, URL frontend không chứa token. |
| PROFILE-01 | Hồ sơ và ảnh đại diện người học | Hồ sơ Auth, bucket ảnh riêng tư | Đọc/sửa đúng tài khoản, tên và ảnh đồng bộ với menu, tải lại và dùng thiết bị khác. Người học chỉ ghi dữ liệu của mình. |
| PROFILE-02 | Đổi mật khẩu trong hồ sơ người học | Auth, email khôi phục | Xác thực lại mật khẩu hiện tại, đăng nhập lại bằng mật khẩu mới, tài khoản Google có luồng thiết lập bằng email đã xác minh. |
| DB-01 | Đối chiếu schema thực tế và lập baseline | Quyền đọc DB thử | Có danh sách bảng, khóa, sai lệch và kế hoạch migration giữ được dữ liệu hiện hữu. |
| DB-02 | Chốt hai điểm mô hình còn mở | DB-01, DECISIONS | Ghi nguồn xác nhận về khóa chọn thang Reading và nơi lưu tham số. |
| EXAM-01 | Tạo schema bộ đề đến câu hỏi và bản nháp | DB-01 | Hai thao tác đồng thời vẫn chỉ tạo một nháp. Một đề có cả hai form ở phần tương ứng. |
| IMPORT-01 | Kiểm tra XLSX Reading và asset | EXAM-01 | Báo đúng sheet, dòng, trường cho dải số sai hoặc ảnh thiếu. File lỗi giữ nguyên nháp. |
| IMPORT-02 | Ghi lô Reading đã hợp lệ | IMPORT-01 | Ghi một giao dịch. Retry cùng request_key giữ nguyên số câu và đáp án. |
| IMPORT-03 | Ánh xạ ba mẫu còn lại | IMPORT-02 | Listening giữ mốc transcript, Writing giữ form theo Task, Speaking giữ cue card và thời lượng theo Part. Kiểm tra độc lập từng mẫu. |
| IMPORT-04 | Nhập Writing và Speaking | Đã thử mẫu Excel trên Edge. Writing Academic có thể chọn ảnh Task 1 theo tên trong Huong_dan. Speaking giữ cue card và thời lượng theo Part. Giữ cách tải tệp bằng trình soạn đề. |
| IMPORT-05 | Nhập Reading | Đã thử mẫu 40 câu và ảnh theo từng Passage trên Edge. Lỗi tệp chặn nhập, có hoàn tác. Ảnh sơ đồ trong nhóm câu vẫn xử lý ở trình soạn đề. |
| IMPORT-06 | Nhập Listening | Đã thử mẫu và chọn kèm âm thanh theo Section trên Edge. Giữ mốc transcript và âm thanh cũ ở phần không thay tệp. Bản đồ và sơ đồ tiếp tục dùng trình soạn đề. |
| EXAM-02 | Phát hành nháp và cung cấp đề cho Người học | EXAM-01 | Người học chỉ mở nội dung được công khai. Payload làm bài không chứa đáp án hoặc evidence. |
| ATT-01 | Lưu và tiếp tục lượt làm | EXAM-02 | F5 khôi phục câu trả lời và hạn máy chủ. Hết giờ chốt phần đã lưu. |
| ATT-02 | Chấm Reading/Listening | ATT-01, DB-02 | Bài luyện tính cả câu bỏ trống vào mẫu số. Đề đủ cấu trúc chọn đúng thang band. |
| WS-01 | Lưu Writing và audio Speaking | ATT-01 | Hoàn thành ghi hạn gốc, chưa có điểm, chưa trừ lượt. Tải bài cần kiểm tra chủ sở hữu. |
| WS-02 | Chặn tải và dọn nội dung quá hạn | WS-01 | Chặn đọc ngay tại mốc hết hạn. Chạy dọn lại vẫn giữ điểm và lịch sử. |
| CREDIT-01 | Cấp lượt tuần và tiếp nhận yêu cầu | WS-01 | Kiểm tra qua ranh giới thứ Hai. Gửi song song chỉ dùng một lượt cho một yêu cầu hoạt động. |
| GRADE-01 | Chọn giáo viên và khóa tải | CREDIT-01 | Hai worker tranh cùng yêu cầu chỉ giao một lần. Giáo viên đạt giới hạn kỹ năng không nhận thêm. |
| GRADE-02 | Hủy quá hạn và hoàn bonus | GRADE-01 | Đúng mốc 72 giờ chỉ hủy yêu cầu còn chờ, job lặp chỉ hoàn một bonus. |
| GRADE-03 | Lưu nháp và công bố phiếu | GRADE-01 | Nháp riêng của người được giao. Công bố và hủy đồng thời chỉ một thao tác thành công. |
| USER-01 | Xử lý thu hồi quyền chấm | GRADE-02, GRADE-03 | Dừng nhận mới vẫn giữ bài đang giao. Quản lý hủy có lý do khi giáo viên không thể hoàn thành. |
| RS-A01 | Danh sách tài khoản cho Quản lý | Hồ sơ `public.users` | Chỉ admin đọc được. Tìm tên/email, lọc vai trò/trạng thái, phân trang ổn định và số đếm khớp dữ liệu. |
| RS-A02 | Chi tiết tài khoản cho Quản lý, phần hồ sơ và Auth | RS-A01, Supabase Auth, kho ảnh hiện có | Hiển thị thông tin hồ sơ, xác minh email, nguồn đăng ký và lần đăng nhập gần nhất theo Auth. Có trạng thái cho dữ liệu thiếu và lỗi dịch vụ. Lịch sử nằm ở Đợt 2. |
| RS-A07 | Nhật ký đăng nhập và quản trị | RS-A02, migration 17, `audit_logs` | Email/Google ghi một lần mỗi phiên. F5/refresh giữ nguyên lịch sử. Quản lý xem lịch sử theo tài khoản và lọc tab Hoạt động theo vai trò. |
| RS-A03 / RS-A04 / RS-A09 | Đổi vai trò, khóa/mở và bảo vệ Quản lý | RS-A07, D18, migration 18 và email gửi mã | Thao tác thật có nhật ký trước/sau. Thử phiên đang mở, hai thao tác đồng thời và mã dùng một lần cho thay đổi liên quan đến vai trò Quản lý. |
| RS-A06 | Tạo trực tiếp tài khoản Giáo viên hoặc Quản lý | Supabase Auth Admin, SQL 24–25 và TOTP với Quản lý | Quản lý thấy email và mật khẩu tạm một lần, có thể sao chép hoặc tải JSON. Nhân sự đăng nhập đúng vai trò và thấy lời nhắc đổi mật khẩu. Email đã có tài khoản được xử lý theo quy tắc đăng ký trùng và thử lại. |
| RS-A05 | Xóa tài khoản và dọn dữ liệu | D19, migration 20, Auth Admin và kho ảnh/bài nộp | Chặn truy cập, hủy yêu cầu chấm đang mở theo BR-AUTH-002, giữ lịch sử tối thiểu và thử lại được khi Auth hoặc Storage lỗi. |
| RS-A08 | Thống kê tổng quan Quản lý | Hồ sơ, nhật ký đăng nhập, audit và hoạt động Flashcard | Bộ lọc 7 ngày, 30 ngày hoặc khoảng tùy chọn theo giờ Việt Nam. Số đếm khớp nguồn. Khoảng không có bản ghi hiện 0; phiếu hỗ trợ hiện — đến khi có kho tập trung. |
| VOC-01 | Lưu từ yêu thích và ghi chú | DB-01 | Hai người ghi chú cùng từ độc lập. Bấm yêu thích lặp không tạo bản sao. |
| VOC-02 | Hoàn tất phiên flashcard | VOC-01 | Tập nhỏ ôn hết vẫn hợp lệ. Ôn lại một thẻ nhiều lần không tăng số thẻ khác nhau. |
| STAT-01 | Tổng hợp lịch sử và chuỗi đăng nhập | ATT-02, VOC-02 | Một attempt chỉ sinh một hoạt động. Tiến độ phiên và chuỗi đăng nhập hiển thị riêng. Điểm danh tối đa một lần mỗi ngày Việt Nam. Band và tỷ lệ bài luyện hiển thị riêng. |
| NOTIF-01 | Lưu và đọc thông báo theo sự kiện | GRADE-02, GRADE-03 | Retry không tạo trùng. Chỉ người nhận đọc/đánh dấu đã xem. |
| SAMPLE-01 | Nối quản trị và thư viện bài mẫu | DB-01 | Quản lý lưu bài nháp, khách chỉ xem được bài công khai. |
| GOAL-01 | Lưu lịch sử mục tiêu và hiển thị tiến độ ngày | STAT-01 | Đổi mục tiêu sinh mốc hiệu lực mới. Mở thông điệp hằng ngày không tăng streak. |
| QLBD-00 | Nâng cấp CSDL và tạo bảng danh mục bộ đề (04, 05) | DB-01 | Đã chạy 04 (D08) và 05_danh_muc_bo_de.sql trên PostgreSQL; exam_set_categories có 5 danh mục ban đầu, updated_at và UNIQUE(name). |
| QLBD-01 | Đồng bộ Prisma schema (exam_set_categories, updated_at, quan hệ) | QLBD-00 | schema.prisma khớp cấu hình DB đích, npm run prisma:generate thành công, tsc biên dịch không lỗi. |
| QLBD-02 | Viết unit rules và tests pure logic (exam-rules.ts) | QLBD-01 | 8/8 unit tests node:test chạy đạt, bao phủ slotKey, buildSlots, slotUi, canDeleteSet, canDeleteExam, canPublishSet, validateSkillReady. |
| QLBD-03 | Cập nhật HttpError, audit logger và Supabase Storage | QLBD-01 | HttpError hỗ trợ payload linh hoạt, audit ghi vào public.audit_logs an toàn transaction, bucket exam-covers sẵn sàng. |
| QLBD-04 | Dịch vụ danh mục và upload ảnh bìa bộ đề | QLBD-01, QLBD-03 | List/create category tự sinh slug, upload/delete ảnh bìa dọn Storage khi thay thế/xóa. |
| QLBD-05 | Dịch vụ quản lý bộ đề (exam-sets.service.ts) | QLBD-02, QLBD-04 | CRUD bộ đề, publish/hide/delete đảm bảo điều kiện biên, lockExamSet chống race condition, tính max(updated_at). |
| QLBD-06 | Dịch vụ quản lý Test trong bộ (exam-tests.service.ts) | QLBD-05 | Thêm Test tự sinh order_no, sửa Test, xóa Test re-index số thứ tự liên tục. |
| QLBD-07 | Dịch vụ quản lý kỹ năng (exam-skills.service.ts) | QLBD-02, QLBD-06 | Tạo nháp v1, publish nháp kèm kiểm tra điều kiện sẵn sàng, ẩn, hiển thị lại, nhân bản nháp mới tăng version_number. |
| QLBD-08 | Controller và Router Admin (A1–A16) | QLBD-05, QLBD-06, QLBD-07 | 16 endpoints quản trị tại /admin/exam-sets, /admin/exams, /admin/exam-skills, /admin/categories kiểm tra Zod và RBAC ADMIN. |
| QLBD-09 | Controller và Router Public (P1: GET /exam-sets/:id) | QLBD-05 | Trả chi tiết bộ đề công khai, chỉ hiển thị skills PUBLISHED (theo O4), kèm tối đa 5 bộ đề cùng danh mục. |
| QLBD-10 | Thư viện API Frontend (api.ts, exam-admin.ts) | QLBD-08, QLBD-09 | apiFetch tự chèn token/refresh, exam-admin cung cấp hàm gọi A1–A16 & P1 và các hàm chuyển đổi toUiSet, toLearnerSet, slotUi. |
| QLBD-11 | Nối backend cho AdminExams.tsx (Danh sách bộ đề) | QLBD-10 | Danh sách tải từ DB, Combobox danh mục có tạo mới inline, upload ảnh bìa xem trước, tạo/xóa bộ đề thời gian thực. |
| QLBD-12 | Nối backend cho AdminExamSet.tsx (Chi tiết bộ đề) | QLBD-10 | Hiển thị thông tin thực tế, thêm/xóa Test, menu kỹ năng cố định viewport, công khai/ẩn bộ đề, xóa an toàn. |
| QLBD-13 | Nối backend cho ExamDetail.tsx (Học viên) | QLBD-10 | Đọc ID từ URL, hiển thị dữ liệu thực tế từ P1, gợi ý bộ đề cùng loại, xử lý trạng thái không tìm thấy hoặc chưa công khai. |
| QLBD-14 | Kiểm thử tổng thể và hoàn thiện tài liệu | QLBD-00..13 | Unit tests và typecheck/build cả frontend và backend đều đạt 100%, tài liệu API, CSDL, Business Rules đồng bộ. |
| WSE-00 | Nâng cấp CSDL quy tắc chấm W/S (06) và đồng bộ Prisma | DB-01, QLBD-01 | Đã chạy 06_quy_tac_cham_ws.sql có 4 quy tắc và 16 tiêu chí; schema.prisma có rubric_criteria và quy tắc JSON, prisma generate và typecheck đạt. |
| WSE-01 | Quy tắc biên tập và chuyển đổi nội dung W/S (pure logic) | WSE-00 | 15/15 unit tests node:test đạt; validateSkillReady bao phủ W/S, mapper DB ↔ DTO không mất dữ liệu, canDeleteSkill và speakingDuration chính xác. |
| WSE-02 | Cấu hình Supabase Storage cho tài nguyên đề thi (exam-assets) | QLBD-03 | Bucket exam-assets cấu hình trong config, upload/delete/publicUrl ảnh đề kiểm tra byte type và dọn Storage an toàn. |
| WSE-03 | Dịch vụ biên tập kỹ năng Writing/Speaking (exam-editor.service.ts) | WSE-01, WSE-02 | Hoàn thành E1-E3, E5, E6; lưu có baseUpdatedAt chống ghi đè, tạo bản sửa tăng version, dọn Storage sau transaction, sửa publishSkill lọc FULL_SKILL. |
| WSE-04 | Endpoints quản trị biên tập đề (E1–E6) và kiểm thử tích hợp | WSE-03 | Các route E1–E6 trong exams.admin.routes.ts kiểm tra Zod và RBAC ADMIN; audit logs đầy đủ; 16/16 integration tests đạt 100%. |
| WSE-05 | Thư viện API Frontend biên tập đề thi (exam-editor.ts, exam-admin.ts) | WSE-04 | exam-editor.ts chuyển đổi state hai chiều toEditorState/fromEditorState, gọi E1–E6; deleteSkill bổ sung vào exam-admin.ts; tsc không lỗi. |
| WSE-06 | Chuyển đổi và kết nối AdminWritingEditor sang TSX | WSE-05 | AdminWritingEditor.tsx tuân thủ RULES không any; nạp đề theo skillId, chuyển Chỉnh sửa tự tạo bản sửa, lưu/đăng/xóa/upload ảnh nối API thật, giữ nguyên giao diện canvas. |
| WSE-07 | Chuyển đổi và kết nối AdminSpeakingEditor sang TSX | WSE-05 | AdminSpeakingEditor.tsx tuân thủ RULES không any; nạp 3 Part từ DB, tính thời lượng Speaking 15p chuẩn, lưu/đăng/xóa nối API thật, giữ nguyên giao diện canvas. |
| WSE-08 | Xóa kỹ năng, bỏ bản sửa và hoàn tác trên AdminExamSet | WSE-05 | Menu ô có Xóa/Bỏ bản sửa theo ngữ cảnh, confirm dialog BTN_RED, toast Tạo kèm nút Hoàn tác gỡ ngay bản nháp vừa tạo, build đạt. |
| WSE-09 | Cập nhật tài liệu kỹ thuật và biên bản bàn giao W/S | WSE-00..08 | Hoàn thiện API.md (E1-E6), BUSINESS_RULES.md (BR-EXAM-007, BR-EXAM-010), CSDL.md (Section 9), csdl/README.md, TASKS.md và biên bản tiến độ PROGRESS. |
| CT-01 | Khóa tải/xóa ảnh, audio khi Chỉ xem ở 6 editor | WSE-06, WSE-07 | Ẩn hoàn toàn input file, nút thay ảnh/audio và nút xóa ảnh/audio khi editor ở chế độ Chỉ xem (ARCHIVED/PUBLISHED/HIDDEN); chỉ cho phép xem hoặc nghe. |
| CT-02 | AdminTopbar.tsx + breadcrumb bấm được + hỏi khi dở | QLBD-11 | AdminTopbar chuyển sang TSX, breadcrumb bấm điều hướng theo chuẩn href="#Page?...", hỏi lại bằng hộp thoại xác nhận khi có thay đổi chưa lưu (dirty check). |
| CT-03 | Đo thời gian (Server-Timing, đếm query), ghi số trước | WSE-04 | Middleware server-timing đo chi tiết total, auth, db time và query count; ghi nhận dữ liệu đo ban đầu cho 6 thao tác chính. |
| CT-04 | JWT tại chỗ (Local JWKS) + cache hồ sơ trong RAM | CT-03 | Xác thực JWT qua Supabase JWKS không tốn vòng mạng tới Supabase Auth, cache hồ sơ người dùng 60 giây; thời gian auth giảm từ 230–950ms xuống < 1.5ms. |
| CT-05 | Ghi theo lô E2/E3 bằng createMany | CT-04 | Tối ưu lưu và tạo bản sửa đề bằng cách sinh UUID v4 tại Node và ghi lô qua createMany (5 truy vấn thay cho hàng trăm); PUT content giảm 42%, POST draft giảm 53%. |
| CT-06 | relationJoins, bỏ transaction đọc, SQL 07 index, compression | CT-05 | relationLoadStrategy join cho nạp cây dữ liệu, bỏ transaction đọc, 8 indexes tối ưu khóa ngoại (07_index_bo_de.sql), nén compression 1KB; GET exam-sets giảm 85–90%. |
| CT-07 | Frontend gọi song song, không GET lại, làm mới token sớm | CT-06 | Tự động làm mới token trước khi hết hạn < 60s, loại bỏ các GET thừa sau khi ghi dữ liệu. |
| CT-08 | API E7 lịch sử phiên bản + ghi fromVersion | CT-04..06 | Endpoint GET /admin/exam-skills/:id/history trả slot, versions (sắp version_number giảm dần) và events kèm audit summary tiếng Việt; test exam-history.test.mjs đạt 100%. |
| CT-09 | SkillHistoryDrawer + xem phiên bản ARCHIVED | CT-08 | Drawer trượt từ bên phải hiển thị danh sách phiên bản và lịch sử thao tác; bấm vào phiên bản ARCHIVED chuyển sang chế độ Chỉ xem có dải thông báo lưu trữ. |
| CT-10 | Thông báo phiên bản ở 4 editor | CT-09 | Mọi thông báo lưu, đăng, tạo bản sửa và xóa đều nêu rõ số phiên bản (VH-01..VH-05); hộp thoại xác nhận tạo bản sửa mới từ bản đang hiển thị. |
| CT-11 | StaffLayout + khung dashboard quản trị đáp ứng | CT-02 | StaffLayout chuẩn hóa layout quản trị: sidebar inline (≥1024px), drawer overlay (768–1023px), dải cảnh báo thiết bị mobile (<768px); bọc 6 trang admin chính. |
| CT-12 | Responsive cho student landing, detail và test grid | CT-11 | Hamburger menu cho mobile trên Landing, co giãn font hero bằng clamp(), lưới thẻ 3:2 tự động thích ứng 1 cột (mobile) và 2 cột (tablet). |
| CT-13 | Cảnh báo và chặn màn hình nhỏ khi làm bài thi | CT-12 | Đã thay bằng RT-06: `lib/device.ts` giữ điều kiện dùng chung, `DesktopRequiredDialog` ở nút bắt đầu, `DesktopOnly` chặn màn làm bài. |
| CT-14 | Đo kiểm, cập nhật tài liệu kỹ thuật và báo cáo tiến độ | CT-01..13 | Cập nhật API.md, DATABASE.md, ARCHITECTURE.md, DECISIONS.md, BUSINESS_RULES.md, TASKS.md; biên bản tiến độ PROGRESS đầy đủ số đo trước/sau. |
| CT-15 | Khôi phục phiên bản cũ (tạo bản nháp mới từ bản ARCHIVED) | CT-08..10 | Cho phép quản lý chọn một phiên bản ARCHIVED cũ trong lịch sử để tạo ra một bản nháp mới kế thừa toàn bộ nội dung của phiên bản đó. (Backlog đợt sau theo O-D2) |
| RT-01 | Gộp một LearnerHeader duy nhất, chuyển 4 trang của main, xóa attempts/LearnerHeader | CT-12 | Header dùng chung 3 mốc responsive, drawer mobile, giữ nguyên --attempt-* CSS vars, xóa component trùng. |
| RT-02 | Responsive StudentHome: sidebar vào ngăn ☰ và card list lịch sử | RT-01 | Mobile <768px: sidebar tích hợp qua accountNav vào drawer, bảng lịch sử thi chuyển sang card list dọc, chart min-w-[480px]. |
| RT-03 | Rà soát và xác minh StudentLanding | RT-01 | Kiểm tra layout và navigation không tràn ngang trên mobile/tablet. |
| RT-04 | Responsive ResultLR và ResultWS | RT-01 | Thống kê số liệu xếp dọc/lưới thích ứng, bố cục 2 cột stack trên mobile/tablet, chia tách dòng đáp án. |
| RT-05 | Responsive MyWS, Flashcard, Vocabulary, xóa Vocab.jsx | RT-01 | MyWS lọc select ở mobile, card list bài làm; Flashcard max-w 444px; Vocabulary lưới 1/2/3 cột; xóa file mồ côi Vocab.jsx. |
| RT-06 | Thống nhất DesktopOnly theo RS-01..RS-03 và audit tràn ngang | RT-01..05 | Giữ DesktopOnly của THuong: chặn làm bài dưới 1024px hoặc cảm ứng; ExamDetail dùng chung điều kiện; rà soát 0 phần tử tràn ngang. |
| RT-07 | Định kiểu hoàn chỉnh AdminWritingEditor, gỡ bỏ @ts-nocheck | WSE-06 | Bỏ @ts-nocheck, khai báo State, WritingView, dọn dead code Speaking, 0 any/as any/@ts-ignore, tsc 0 lỗi. |
| RT-08 | Định kiểu hoàn chỉnh AdminSpeakingEditor với SpeakingPart union, gỡ bỏ @ts-nocheck | WSE-07 | Bỏ @ts-nocheck, union SpeakingPartQs \| SpeakingPartCue, dọn dead code Writing, bỏ (tx as any) ở backend, tsc 0 lỗi. |
| RT-09 | Cập nhật tài liệu: PROGRESS, DESIGN, RULES, TASKS, DECISIONS, BUSINESS_RULES | RT-01..08 | Hoàn tất báo cáo tiến độ và đồng bộ quy chuẩn thiết kế, quy tắc responsive, quyết định kiến trúc. |
| LRE-00 | Nâng cấp CSDL thang band LR (10) và cập nhật Prisma schema | DB-01, QLBD-01 | Tệp 10_thang_band_lr.sql khởi tạo 3 thang điểm chuẩn Cambridge (0–40 sang band 0.0–9.0); schema.prisma có conversion_rules Json; prisma:generate và typecheck đạt. |
| LRE-01 | Quy tắc biên tập và chuyển đổi nội dung LR (exam-content.mapper, exam-rules) | LRE-00 | 5/5 tests node:test đạt; mapper DB ↔ DTO không mất dữ liệu cho 16 dạng câu hỏi, validateReadingReady & validateListeningReady kiểm tra đủ 40 câu liên tục và file audio. |
| LRE-02 | Storage tệp âm thanh và hình ảnh cho đề thi (supabase-storage) | LRE-00 | 5/5 tests node:test đạt; upload/detect MP3/WAV/M4A (≤50MB), upload ảnh sơ đồ, downloadObject và createSignedUrl an toàn. |
| LRE-03 | Dịch vụ biên tập kỹ năng Listening/Reading (exam-editor.service.ts) | LRE-01, LRE-02 | Hoàn thành saveLrPatch lưu vi sai tối thiểu, gán band_scale_id khi publish, dọn dẹp uploads và dọn storage mồ côi. |
| LRE-04 | Endpoints quản trị biên tập đề L/R (E8, E9) và schemas | LRE-03 | Route E8 tải audio, E9 dọn dẹp uploads mồ côi; schemas zod kiểm tra tham số, body và giới hạn kích thước. |
| LRE-05 | Thư viện Frontend L/R (lib/lr-editor/*, diff.ts, pure.ts, converters.ts) | LRE-04 | 7/7 tests node:test đạt; pure functions, numbering 40 câu, tính bản vá vi sai tối thiểu diffLrContent, applySavedIds. |
| LRE-06 | Gộp Editor Shell và 9 Question Cards (components/exams/lr-editor/*) | LRE-05 | Xóa 2 file JSX cũ >25,000 dòng; tách bộ editor-shell dùng chung cho cả W/S; 9 card câu hỏi xử lý đầy đủ 16 dạng. |
| LRE-07 | Nối API cho LrEditor.tsx, hai trang vỏ mỏng AdminReading/ListeningEditor | LRE-06 | AdminReadingEditor.tsx và AdminListeningEditor.tsx kết nối API thật, hỗ trợ bản vá vi sai, lưu/đăng/xóa, cảnh báo rời trang UnsavedGuard. |
| LRE-07b | Chuẩn hóa AdminWritingEditor sang bộ editor-shell dùng chung | LRE-07 | AdminWritingEditor.tsx rút gọn từ 3,659 dòng xuống 430 dòng, 0 lỗi TypeScript, dùng chung EditorTopbar, VersionBanner, Dialogs. |
| LRE-07c | Tự động sinh transcript qua Speech-to-Text Groq Whisper (E10, E11, TranscribeModal) | LRE-07 | 4/4 tests node:test đạt; mô hình whisper-large-v3-turbo trả đoạn có mốc [mm:ss], hàng đợi job in-memory, modal xem trước và áp dụng an toàn. |
| LRE-08 | Khóa nút Nhập xlsx L/R tại AdminExamSet và trong Editor | LRE-06 | Nút Nhập xlsx ở đầu cột L/R khóa aria-disabled kèm tooltip thông báo đang nâng cấp định dạng. |
| LRE-09 | Cập nhật tài liệu kỹ thuật và báo cáo tiến độ L/R | LRE-00..08 | Cập nhật API.md, BUSINESS_RULES.md, CSDL.md, csdl/README.md, TASKS.md và biên bản tiến độ 2026-11-19-editor-listening-reading.md. |
| GQ-00 | Chuẩn bị và rà soát hiện trạng cho đổi dạng câu hỏi theo 5 nhóm | LRE-07 | Working tree clean, chốt danh sách file và nguyên tắc CSS preflight; 0 any/nocheck. |
| GQ-01 | Cấu hình 5 nhóm câu hỏi (LR_TYPE_GROUPS, groupOfType, comboOptions) | GQ-00 | 5 nhóm chuẩn (blank-sentence, blank-passage, table-diagram, matching, choice), nhãn combo COMBO_TYPE_LABELS; unit tests đạt 100%. |
| GQ-02 | Hàm đổi dạng câu hỏi handleChangeType và groupHasData | GQ-01 | Viết groupHasData trong pure.ts, handleChangeType thay thế đúng nhóm câu hỏi, giữ id/orderNo, hỏi xác nhận ConfirmDialog khi có dữ liệu. |
| GQ-03 | Component GroupTypeSwitcher ở tiêu đề thẻ câu hỏi | GQ-02 | Tạo GroupTypeSwitcher.tsx, chỉ hiện combo ở chế độ Sửa khi nhóm > 1 lựa chọn, đóng bằng click ngoài / Esc, truncate tên dài. |
| GQ-04 | Toggle gộp Summary Completion (SummaryModeToggle) | GQ-03 | Tạo SummaryModeToggle.tsx ở BlankTextCard (COMP) và WordBankCard (BOX), chuyển đổi COMP <-> BOX giữ body và limit, hỏi xác nhận nếu có dữ liệu khác. |
| GQ-05 | Xác nhận khi đổi kiểu hình trong DiagramModeToggle | GQ-03 | Cập nhật DiagramModeToggle trong MapLettersCard.tsx: hỏi xác nhận ConfirmDialog khi đã có dữ liệu marks/texts/ans hoặc opts/items. |
| GQ-06 | Gộp Matching Features + Sentence Endings ở giao diện | GQ-01 | MATCH_ENDING hiển thị như MATCH_FEATURE trong combo, chọn từ dạng khác ra MATCH_FEATURE, nhóm đang là MATCH_ENDING bấm lại không làm gì. |
| GQ-07 | Kiểm thử hồi quy và kiểm tra CSS | GQ-01..06 | Build và typecheck cả frontend & backend đạt 100%, 9/9 unit tests FE và 14/14 unit tests BE pass. |
| GQ-09 | Xóa bản QuestionCard và QuestionCards cũ (đã chốt 19/11) | GQ-07 | Xóa QuestionCard.jsx, QuestionCards.jsx, gỡ dòng route lazy trong pages.ts; cập nhật BAO_CAO_BAN_GIAO và DESIGN.md. |
| GQ-10 | Xóa Flow-chart riêng và gộp vào Diagram (đã chốt 19/11) | GQ-01..09 | Xóa FlowCard.tsx, mã FLOW_COMP ở FE & BE; gộp vào DIAGRAM_COMP nhãn 'Diagram / Map / Flow-chart Completion'; kiểm tra CSDL có 0 nhóm lưu FLOW_COMP; build và tests 100% pass. |
| GQ-08 | Báo cáo tiến độ cập nhật thẻ câu hỏi theo 5 nhóm | GQ-00..10 | Hoàn thành biên bản tiến độ docs/PROGRESS/2026-11-19-the-cau-hoi-gop.md và docs/PROGRESS/2026-11-19-type-picker-gon.md. |
| SPK-01 | Trang làm bài Speaking hai chế độ (test mic, thẻ câu hỏi gộp khu ghi âm, ghi âm từng câu) | EXAM-02 | **Xong.** Thi thật tự ghi và không ghi lại, Practice ghi lại được. Part 2 có 1 phút chuẩn bị. Có test máy trạng thái. Chi tiết ở [PROGRESS](PROGRESS/2026-11-25-speaking-ban-giao.md). |
| SPK-02 | Bộ chọn thời gian dùng chung và hộp hết giờ Lưu/Không lưu | SPK-01 | **Xong.** Speaking 15 cố định hoặc không giới hạn đến 30 phút; Reading một section đến 20 phút, full test 60. Ghi thời gian hoàn thành mọi chế độ. |
| SPK-03 | Backend lượt làm Speaking, upload bản ghi, hoàn thành, hủy, dọn dẹp | WS-01, migration 26 | **Xong, đã áp migration 26.** Máy chủ giữ giờ, Thi thật một bản ghi mỗi câu, hạn 30 ngày. Còn thiếu kiểm DELETE và job dọn dẹp trên DB thật. |
| SPK-04 | Khôi phục bài dở và lưu offline (IndexedDB, nháp localStorage 24 giờ) | SPK-01, SPK-03 | **Xong.** Luật vào lại chặt cho Thi thật; bốn kỹ năng dùng chung nháp; nút Tiếp tục làm bài ở ExamDetail. Chưa kiểm tay Reading/Listening/Writing sau khi đổi sang localStorage. |
| SPK-05 | Trang xác nhận hoàn thành và hàng đợi upload | SPK-03 | **Xong.** Chỉ dọn dữ liệu local sau khi máy chủ chốt. Nút Gửi chấm chờ SPK-10. |
| SPK-06 | Lịch sử W/S: menu ba chấm (Nghe lại, Tải ghi âm .zip) và nút chính theo trạng thái | SPK-03 | **Xong.** `GET /learner/results` thêm trạng thái nội dung, hạn lưu, trạng thái chấm. Tải ghi âm đã chạy với Supabase thật. |
| SPK-07 | Nút Làm bài một màu chung và bỏ link Làm full test ở ExamDetail | QLBD-13 | **Xong.** |
| SPK-10 | Gửi yêu cầu chấm thật cho Speaking/Writing (thay 501) | CREDIT-01, SPK-03 | Một giao dịch trừ lượt, tạo yêu cầu `WAITING_ASSIGNMENT`, chuyển `content_status` sang `HELD`, hạn phân công 72 giờ. Lịch sử W/S hiện "Chờ phân công" sau khi gửi. Gửi lặp không trừ hai lượt. [Tiến độ đợt 2–3](PROGRESS/2026-11-26-tong-hop.md#lượt-hỗ-trợ-và-phân-công-chấm). |
| SPK-11 | Trang xem kết quả W/S theo id lượt làm | GRADE-03, SPK-10 | Điểm tổng, bốn tiêu chí, nhận xét, nghe lại. Nút "Xem kết quả" ở MyWS mở đúng bài. Điểm giữ khi nội dung hết hạn. |
| SPK-12 | Giữ nội dung khi chờ chấm trong job dọn dẹp, hủy lượt và đọc bản ghi | SPK-10 | Giữ bài `HELD` và bỏ xét hạn gốc khi đọc/tải. Sau hủy khôi phục hạn gốc, sau công bố đặt hạn mới. API trả 410 khi hết hạn. Phần chuyển trạng thái thuộc SPK-10 và GRADE-02/03. |
| SPK-13 | Gắn lịch job `attempts:cleanup` và kiểm trên bản sao DB | SPK-03 | Bật worker bằng `ATTEMPT_CLEANUP_WORKER_ENABLED=true` để chạy lúc khởi động và mỗi giờ, hoặc dùng cron với `--apply`. Lượt W/S bỏ dở quá 48 giờ chuyển `ABANDONED`. Job chạy lại an toàn và thử xóa tệp lỗi. |
| SPK-14 | Dùng thời điểm bắt đầu từ máy chủ khi khôi phục bài | SPK-04 | **Xong.** Vào lại bài có `serverAttemptId` thì lấy `startedAt`/`deadlineAt` từ `GET /skill-attempts/:id` làm gốc (`lib/attempts/server-clock.ts`); sửa nháp không đổi được giờ. COMPLETED sang trang xác nhận, 404/ABANDONED mở như bài mới, offline dùng nháp rồi áp mốc máy chủ khi có mạng. Bù lệch đồng hồ cần backend mở header `Date` qua CORS. |
| SPK-15 | Writing dùng chung luồng lượt làm mới (tạo, hủy, hoàn thành) | SPK-05, WS-01 | **Xong phần frontend (có giới hạn).** `WritingTest` lấy đề từ `GET /learner/exam-skills/:id/writing` (đường dẫn demo dùng đề mẫu, đề thật báo thử lại nếu tải lỗi), tạo lượt idempotent, tự lưu từng Task (debounce 3 giây, blur, chuyển Task, hết giờ, pagehide qua fetch keepalive) bằng hàng đợi văn bản bền ở localStorage (`lib/attempts/writing-queue.ts`), đếm từ cùng quy ước backend và cảnh báo dưới mức tối thiểu (`writing-text.ts`). Giờ Writing tính theo mốc tuyệt đối và lấy gốc từ máy chủ khi vào lại (`AttemptSession` dùng chung với Speaking). Hoàn thành/hết giờ lưu lần cuối cả hai Task, thử lại ngắn rồi mới `complete`; chưa lưu đủ thì sang trang xác nhận ở trạng thái "chưa lưu đủ". "Không lưu" gọi DELETE (lỗi mạng thì xếp hàng xóa). `StudentAttemptDone`/`AttemptDoneSummary` hỗ trợ Writing (`?skill=writing`: số từ từng Task, hạn 30 ngày, Xem lại bài viết, Gửi chấm 501 báo nhẹ). Lịch sử W/S có "Xem bài viết" (popup, 410 báo hết hạn). Test: `writing-text`, `writing-queue`. **Giới hạn:** Đợt 1 đã mở tải .docx từ bài đã lưu và thử trên DB PostgreSQL cô lập; Test có cả Academic và General mở theo phiên bản Writing đã chọn và lưu nháp riêng từng phiên bản (04/12/2026); Task quá `deadline_at` + 120 giây không PUT được nữa (báo "quá giờ", bản gần nhất trên máy chủ được giữ); Practice Writing chưa có bộ chọn thời gian (không giới hạn). |
| SPK-16 | Trang làm bài đọc lựa chọn Part/Section và mức thời gian nhiều section | SPK-02 | **Xong (có giới hạn dữ liệu).** Speaking Practice chạy đúng tập Part đã chọn (`buildSpeakingSteps`, thanh Part, khôi phục bài); Thi thật luôn đủ 3 Part. `section` từ `startExam` thành lựa chọn mặc định ở `StartTestDialog`. Draft chuẩn hóa `parts` (`attempt-draft.ts`). Mức trần Reading = 20 phút x số passage thật được làm (`lib/attempts/part-choice.ts`). Từ 28/11/2026 `ReadingTest` và `ListeningTest` đọc đề thật nên Reading cho chọn nhiều passage (`READING_PLAYABLE_PASSAGES = 3`); Listening chọn một section theo thiết kế. |
| SPK-17 | Ghi theo đoạn để không mất phần đang nói khi đóng tab đột ngột | SPK-04 | **Xong.** `MediaRecorder.start(1000)` lưu từng đoạn vào IndexedDB (`recording-chunks.ts`, `recordings.ts`: `appendChunk/readChunks/dropChunks/chunkQuestionIds`, trần 1200 đoạn và 40 MB mỗi câu). Dừng bình thường: ghép blob, `put` rồi xóa đoạn. Vào lại thấy đoạn mồ côi: Thi thật ghép thành bản dở làm đáp án rồi sang câu kế, Practice bỏ. Dọn cùng `clear`, `purgeRecordings`, quét 24 giờ, đăng xuất. Giới hạn: mất tối đa khoảng 1 giây cuối, Safari mp4 phân mảnh chưa kiểm trên máy thật. Kèm SPK-14b: `mode`/giới hạn lấy từ `GET /skill-attempts/:id` khi vào lại (nháp bị bỏ). |
| SPK-18 | Kiểm tay và kiểm tích hợp trên DB thật các luồng còn thiếu | SPK-03..06 | Ghi kết quả vào PROGRESS: Practice, hủy bài, 410 hết hạn, mất mạng, F5, hai thiết bị. |
| SPK-19 | Chốt thiết kế các màn tự dựng và token màu trạng thái | SPK-01, SPK-05, SPK-06 | **Xong phần kiểm toán và tài liệu (25/11/2026).** Đã đối chiếu MicCheck, thẻ gộp, ConnectionNotice, ModePicker, TimeLimitPicker, hộp xác nhận, trang xác nhận hoàn thành, popup, MenuButton, MyWS, nút ExamDetail và WritingTest với DESIGN.md; sửa code cho khớp (màu banner `#E3ECFD/#2257B8`, `#E6F3EC/#24543D`, `#FBDCD3/#9D301E` qua biến `--attempt-*` mới, nút destructive đặc cho "Xóa bài làm", chiều cao nút 38/44, viền 1.5px, thanh thời gian cao 8) và thêm mục 15 vào DESIGN.md (có bảng 15.13 các điểm cần quyết). **Đã chốt (25/11/2026):** các điểm 1 đến 9 ở 15.13 (nút bo 999, chữ danger-soft `#9D301E`, ngoại lệ hộp thoại Người học, tên trạng thái "Chờ phân công"/"Đang chấm", MyWS thẻ dọc dưới 768px, chip kỹ năng kèm chữ cái); điểm 10 đến 12 để mở có chủ ý (thuộc canvas Reading/Listening và panel dùng chung). **Còn lại:** người dùng xem giao diện trên trình duyệt (kể cả thẻ dọc MyWS ở màn hẹp); vẽ lại lên canvas. |

Khi nhận một dòng liên quan nhiều kỹ năng, thực hiện và kiểm tra từng kỹ năng bằng fixture riêng. Với API mới, cập nhật [hợp đồng](API.md) cùng thay đổi phía gọi và phía phục vụ.
