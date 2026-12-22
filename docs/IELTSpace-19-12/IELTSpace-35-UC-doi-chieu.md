# IELTSpace – Rà soát 35 đặc tả use case

[Báo cáo Google Docs](https://docs.google.com/document/d/1Rf-u3M5t6wl-rKOueoI-YPOwa5Ly8p4X9l_bGTVtsD8/edit?tab=t.0) · [Sơ đồ lần hai](So-do-20-12/IELTSpace-20-12.drawio) · Nhánh THuong, phiên bản 999fee2

Đối chiếu từng bảng với 35 cặp sơ đồ hoạt động và tuần tự cùng mã nguồn giao diện và máy chủ. Phần chữ được đọc theo phương án chấp nhận các đề xuất đang có để tránh góp ý trùng. Không thay đổi trạng thái duyệt trên tài liệu gốc. Chưa kiểm thử trực tiếp bản web đang triển khai.

Có 37 góp ý cho 29 đặc tả. Ưu tiên UC07–UC08 về phạm vi lượt làm, UC12 về cách lưu phiên, UC23–UC25 về dữ liệu nhập và thống kê, UC34 về thao tác gửi chấm.

## UC01 – Đăng nhập

Hình 3.3 và 3.4 · 1 bình luận trong bảng

**Alternative Flow**

> Người dùng đã có phiên hợp lệ

A1 nên ghi “Khi tải lại một trang được bảo vệ, hệ thống khôi phục phiên còn hiệu lực và kiểm tra quyền trước khi hiển thị trang. Nếu chưa có phiên, người dùng được chuyển đến đăng nhập.” Việc mở trang đăng nhập khi đã có phiên không luôn tự chuyển về trang chủ. Hình 3.3–3.4 mô tả nhánh nhập email và mật khẩu.

*Đối chiếu App.tsx:35–38,197–209 và LoginForm.tsx:11–13.*

## UC02 – Đăng xuất

Hình 3.5 và 3.6 · 1 bình luận trong bảng

**Exception**

> vẫn xóa phiên cục bộ

Sửa bước 4–6, hậu điều kiện và E1 thành “Trình duyệt bắt đầu dọn dữ liệu bài làm cục bộ rồi gửi yêu cầu đăng xuất. Khi thành công, máy chủ xóa cookie, ứng dụng xóa phiên và chuyển về trang đăng nhập. Nếu chưa thu hồi được phiên, ứng dụng báo lỗi để người dùng thử lại.” Bỏ cam kết E2 về cảnh báo lỗi dọn bộ nhớ. Hình 3.6 nên tách nhánh thất bại trước bước xóa cookie.

*Đối chiếu auth.ts:137–148 và auth.routes.ts:401–421.*

## UC03 – Xem trang giới thiệu

Hình 3.7 và 3.8 · Chưa thấy sai lệch đáng kể

Trang giới thiệu và nội dung công khai có thể truy cập khi chưa đăng nhập.

## UC04 – Đăng ký tài khoản

Hình 3.9 và 3.10 · 1 bình luận trong bảng

**Main flow**

> Kiểm tra khả năng sử dụng email đăng ký.

Thay bước 4–6 bằng “Hệ thống gửi thông tin đến dịch vụ xác thực. Khi yêu cầu được tiếp nhận, giao diện hướng dẫn Khách kiểm tra email nếu đủ điều kiện đăng ký. Khách xác minh rồi đăng nhập riêng.” Đồng bộ hậu điều kiện và E2 với phản hồi chung này. Theo Hình 3.10, việc tiếp nhận yêu cầu chưa chứng minh đã tạo tài khoản mới.

*Đối chiếu auth.routes.ts:193–242 và RegisterForm.tsx.*

## UC05 – Xem bài mẫu

Hình 3.11 và 3.12 · 1 bình luận trong bảng

**Alternative Flow**

> Bài mẫu có liên kết với đề hoặc phần thi

Thay A2 bằng “Khi mở bài mẫu Speaking có âm thanh, người xem có thể nghe từng câu và đối chiếu bản ghi lời nói. Nếu không có tệp, người xem vẫn đọc được nội dung.” Bỏ BR3 về liên kết sang đề thi. Dữ liệu bài mẫu lưu đề bài, nguồn và tệp riêng, chưa có liên kết đến mã đề hoặc phần thi như mô tả.

*Đối chiếu samples.schemas.ts:48–110 và SampleSpeaking.tsx:88.*

## UC06 – Quản lý thông tin cá nhân

Hình 3.13 và 3.14 · 1 bình luận trong bảng

**Alternative Flow**

> người dùng thực hiện bước xác minh theo chính sách xác thực

Đề nghị viết rõ A1 “Người dùng nhập mật khẩu hiện tại, nhập và xác nhận mật khẩu mới. Nếu đã bật Google Authenticator, người dùng nhập thêm mã sáu chữ số. Đổi thành công, ứng dụng kết thúc phiên và yêu cầu đăng nhập lại.” Thêm nhánh cho tài khoản Google chưa có mật khẩu IELTSpace thiết lập qua email đã xác minh. Hình 3.13–3.14 chỉ minh họa nhánh sửa tên hoặc ảnh.

*Đối chiếu ProfileDetails.tsx:40–100, auth.routes.ts:514–546 và auth.ts:186–199.*

## UC07 – Làm bài kiểm tra

Hình 3.15 và 3.16 · 2 bình luận trong bảng

**Mô tả**

> một kỹ năng hoặc nhiều kỹ năng trong cùng đề thi

Đổi mô tả thành “Người học chọn một kỹ năng của đề và mở một lượt làm riêng cho kỹ năng đó. Người học có thể tiếp tục với kỹ năng khác bằng lượt mới.” Ở bước 2–4, ghi rõ chế độ, phạm vi và đồng hồ nếu có giới hạn. Hình 3.16 phân nhánh theo kỹ năng của từng lượt, không gộp nhiều kỹ năng vào cùng một lần nộp.

*Đối chiếu lr-sessions.service.ts:174–203, attempts.schemas.ts:45–52 và ExamDetail.tsx.*

**Alternative Flow**

> Hết thời gian: giao diện dừng nhập và gửi yêu cầu hoàn thành

Tách A2 theo kỹ năng “Khi hết giờ Nghe hoặc Đọc, hệ thống chốt lượt theo thời hạn máy chủ. Với Viết hoặc Nói, giao diện dừng làm bài và cho chọn Lưu hoặc Không lưu. Chọn Lưu chuyển sang UC10, chọn Không lưu thì hủy lượt chưa hoàn thành.” Đây là nhánh hết giờ, tách khỏi luồng chủ động xác nhận nộp trong Hình 3.15–3.16.

*Đối chiếu AttemptSession.tsx:735–778, SpeakingTest.tsx:271 và WritingTest.tsx:273–275.*

## UC08 – Luyện tập theo dạng câu hỏi

Hình 3.17 và 3.18 · 2 bình luận trong bảng

**Mô tả**

> luyện riêng một Question Group

Đổi tên thành “Luyện tập theo phần thi”. Sửa mô tả, điều kiện, bước 1–3 và E1 thành “Người học lọc bài theo dạng câu hỏi hoặc chủ đề, sau đó chọn Section của Listening, Passage của Reading, Task của Writing hoặc Part của Speaking. Hệ thống tạo lượt luyện theo phần đã chọn.” Dạng câu hỏi là tiêu chí lọc. Hình 3.17–3.18 cũng cần thay “nhóm câu” bằng Section/Passage.

*Đối chiếu PracticeSkillPage.tsx:32,156, PracticeWsPage.tsx:23,97 và lr-sessions.service.ts:178–189.*

**Post-Conditions**

> phân loại là luyện theo cụm câu hỏi

Đổi hậu điều kiện thành “Hệ thống lưu lượt ở chế độ Luyện tập theo phạm vi đã chọn. Nghe và Đọc hiển thị số câu đúng, tỷ lệ và lời giải, không quy đổi band. Viết và Nói được lưu theo UC10, yêu cầu chấm được gửi riêng theo UC34.” Bước 7 chỉ áp dụng cho Nghe và Đọc. Hình 3.18 kết thúc ở bước mở đề, chưa bao gồm bước nộp.

*Đối chiếu lr-sessions.service.ts:108–117 và PracticeWsPage.tsx:97.*

## UC09 – Xem kết quả và lời giải

Hình 3.19 và 3.20 · 1 bình luận trong bảng

**Alternative Flow**

> Kết quả đang được xử lý

Sửa A3 thành “Trong khi tải kết quả đã lưu, giao diện hiển thị trạng thái đang tải. Nếu chưa nộp hoặc không có quyền, hệ thống không trả đáp án và lời giải.” Nhánh chờ tải trang khác với chờ chấm. Nghe và Đọc được chấm khi chốt lượt, sau đó mới mở kết quả theo Hình 3.19–3.20.

*Đối chiếu lr-sessions.service.ts:108–117 và LrResult.tsx:541.*

## UC10 – Hoàn thành và lưu bài Writing/Speaking

Hình 3.21 và 3.22 · 1 bình luận trong bảng

**Exception**

> Bài viết trống hoặc thiếu tệp âm thanh bắt buộc

Sửa E1 và bước 3–5 để tách việc chốt lượt khỏi điều kiện gửi chấm. Đề xuất “Ứng dụng đồng bộ phần bài đã làm rồi yêu cầu máy chủ chốt lượt. Nếu chưa đồng bộ xong, ứng dụng báo phần còn thiếu và cho thử lại. Phần quá hạn không lưu được phải được chỉ rõ. Khi gửi chấm ở UC34, máy chủ từ chối nếu không có nội dung dùng được hoặc còn bản ghi đang tải.” Giữ nhánh gửi lặp và mốc 30 ngày của Hình 3.22.

*Đối chiếu finish-flow.ts:73–104, attempts.service.ts:319–340 và grading.service.ts:123–136.*

## UC11 – Xem nhận xét của Giáo viên

Hình 3.23 và 3.24 · 1 bình luận trong bảng

**Alternative Flow**

> chưa gửi yêu cầu, chờ phân công, chờ chấm hoặc đã hủy; không hiển thị điểm

Sửa A1 và BR1 thành “Khi Giáo viên chưa công bố, hệ thống hiển thị trạng thái yêu cầu và ẩn phiếu nháp. Nếu bài đã có phản hồi AI, hệ thống có thể hiển thị riêng kết quả tham khảo, ghi rõ nguồn và phạm vi.” Hình 3.23–3.24 xét riêng phiếu Giáo viên. Việc chưa có phiếu công bố không đồng nghĩa chưa có điểm AI.

*Đối chiếu ResultWS.tsx:184–201,385–392 và study-overview.ts:169–175.*

## UC12 – Ôn tập từ vựng bằng flashcard

Hình 3.25 và 3.26 · 1 bình luận trong bảng

**Main flow**

> Hệ thống ghi nhận tương tác và chuyển thẻ.

Sửa bước 1 và 5–7 thành “Người học chọn bộ từ, từ yêu thích hoặc từ chưa nhớ. Giao diện ghi nhận từng lần tự đánh giá. Khi ôn xong, hết giờ hoặc dừng sớm, nếu đã đánh giá ít nhất một thẻ, ứng dụng gửi kết quả cả phiên để máy chủ lưu và xét điều kiện tính phiên.” Giữ BR4. Trong Hình 3.26, chuyển yêu cầu ghi dữ liệu ra sau vòng lặp, bỏ bước máy chủ trả ngưỡng lúc mở bộ thẻ.

*Đối chiếu Flashcard.tsx:90–101, flashcard-api.ts:12–13 và study.routes.ts:138–182.*

## UC13 – Xem lịch sử và thống kê

Hình 3.27 và 3.28 · 1 bình luận trong bảng

**Main flow**

> Yêu cầu vừa bị hủy hoặc vừa có kết quả được đánh dấu chưa xem (chấm đỏ).

Tách bước 3–5 và BR8 theo màn hình “Trang hồ sơ hiển thị tiến độ, chuỗi ngày và điểm theo kỹ năng. Mục bài Viết và Nói hiển thị hạn nội dung, trạng thái yêu cầu và số lượt chấm. Hộp thông báo quản lý trạng thái đã đọc theo UC35.” Bỏ quy tắc tự xóa chấm đỏ khi mở chi tiết bài. Hình 3.27–3.28 minh họa thống kê điểm theo từng kỹ năng, không yêu cầu hoàn tất cả bốn cùng lúc.

*Đối chiếu Profile.tsx:55–65, MyWS.tsx:137–166 và NotificationMenu.tsx:76–88.*

## UC14 – Tùy chỉnh giao diện

Hình 3.29 và 3.30 · Chưa thấy sai lệch đáng kể

Chủ đề sáng hoặc tối được áp dụng tại trình duyệt và lưu cục bộ nếu có thể.

## UC15 – Xem hàng đợi bài chờ chấm

Hình 3.31 và 3.32 · Chưa thấy sai lệch đáng kể

Hàng đợi chỉ hiển thị bài đã giao cho giáo viên hiện tại, có lọc kỹ năng, sắp xếp và dấu hiệu bản nháp.

## UC16 – Chấm bài Writing/Speaking

Hình 3.33 và 3.34 · 2 bình luận trong bảng

**Main flow**

> Nhập điểm và nhận xét theo từng tiêu chí.

Thay bước 5–8 bằng “Giáo viên nhập điểm từng tiêu chí, có thể viết nhận xét chung rồi chọn Lưu nháp hoặc Công bố kết quả. Máy chủ kiểm tra quyền, trạng thái và điểm. Khi công bố phải đủ điểm hợp lệ, hệ thống tính điểm tổng hợp và lưu phiếu.” E1 nên bỏ yêu cầu bắt buộc nhập nhận xét từng tiêu chí. Tách kết quả lưu nháp khỏi kết quả công bố như Hình 3.33–3.34.

*Đối chiếu TeacherGrade.tsx:171–197 và review-rubric.ts:5–10,22–45.*

**Alternative Flow**

> A4. Giáo viên lưu nháp

Sắp xếp lại A1–A4 theo thứ tự. Đặt lưu nháp ở A3, trường hợp chờ thu hồi quyền ở A4. Tách câu cuối thành A5 “Nếu có gợi ý AI phù hợp và chưa có phiếu nháp, Giáo viên kiểm tra các điểm được điền sẵn, sửa hoặc bổ sung trước khi công bố.” Gợi ý AI ở Hình 3.34 áp dụng khi mở bài, độc lập với việc thu hồi quyền.

*Đối chiếu TeacherGrade.tsx:29–36 và ai-reference.ts.*

## UC17 – Xem lịch sử bài đã chấm

Hình 3.35 và 3.36 · Chưa thấy sai lệch đáng kể

Giáo viên chỉ tra cứu bài mình đã chấm. Điểm và nhận xét vẫn xem được khi nội dung hết hạn.

## UC18 – Theo dõi hoạt động hỗ trợ chấm bài

Hình 3.37 và 3.38 · 2 bình luận trong bảng

**Main flow**

> Quản lý lọc theo kỹ năng, Giáo viên, trạng thái, nguyên nhân hủy hoặc thời gian.

Thay bước 2–6 và A1 bằng “Quản lý chọn Chờ phân công, Đang chấm, Tải giáo viên hoặc Đã hủy. Mỗi thẻ hiển thị danh sách tương ứng, có thể làm mới và chuyển trang. Từ Tải giáo viên, Quản lý có thể mở hồ sơ tại UC19.” Màn hình hiển thị mốc hạn, thời điểm giao, lý do hủy và hạn bonus khi có. Bỏ bộ lọc kết hợp, cảnh báo theo ngưỡng và E4 về trạng thái lỗi hoàn lượt vì giao diện chưa hiển thị các mục đó.

*Đối chiếu AdminGrading.tsx:8–58 và GradingQueueList.tsx:9–22.*

**Business Rules**

> Phân biệt hai nguyên nhân hủy

Sửa BR4 thành “Hệ thống phân biệt hủy do quá hạn phân công, Giáo viên không thể hoàn thành và tài khoản Người học bị xóa. Hai trường hợp đầu được hoàn một lượt bonus. Trường hợp xóa Người học không hoàn lượt.” Đồng bộ A3 với UC19 BR8 và giới hạn quy tắc hoàn tại UC34 vào các trường hợp đủ điều kiện.

*Đối chiếu grading.service.ts:11,52–69 và grading-notifications.ts:69–76.*

## UC19 – Quản lý người dùng

Hình 3.39 và 3.40 · 1 bình luận trong bảng

**Business Rules**

> khóa hoặc mở Quản lý cần mã TOTP

Bổ sung vào BR4 “Khi tạo tài khoản Quản lý, cấp quyền quản trị hoặc đổi vai trò, khóa, mở khóa hay xóa một tài khoản Quản lý khác, người thao tác phải xác minh bằng mã Google Authenticator.” Tại bước 6 của bảng, theo Hình 3.40, nếu thiếu mã thì yêu cầu nhập mã trước khi ghi thay đổi. Không áp dụng bước này cho mọi chỉnh sửa tài khoản thông thường.

*Đối chiếu account-actions.ts:23–25, admin-users.routes.ts:155–200 và authenticator.ts:38–42.*

## UC20 – Quản lý Bộ đề và Đề thi

Hình 3.41 và 3.42 · 1 bình luận trong bảng

**Business Rules**

> Bộ đề → Đề thi → Kỹ năng → Phần → Question Group → Question

Đề nghị sửa BR1 và bước 3–4 thành “Mỗi đề có các phiên bản theo kỹ năng. Nghe và Đọc tổ chức Section hoặc Passage thành nhóm câu hỏi, câu hỏi và đáp án. Viết dùng Task, Nói dùng Part và câu hỏi tương ứng. Viết và Nói áp dụng bộ tiêu chí của kỹ năng.” Bước 7 công bố bản nháp kỹ năng sau khi kiểm tra. Khi sửa đề đã đăng, giữ bản đang dùng cho tới khi đăng phiên bản mới. Cách này khớp Hình 1.1 và Hình 3.41–3.42.

*Đối chiếu exam-editor.service.ts, exam-content.mapper.ts và exam-tests.service.ts:187–204.*

## UC21 – Quản lý bài mẫu

Hình 3.43 và 3.44 · 1 bình luận trong bảng

**Main flow**

> Liên kết với đề hoặc phần thi nếu cần.

Thay bước 4–7 bằng “Quản lý nhập đề bài, nội dung mẫu, nguồn và tài nguyên phù hợp. Hệ thống lưu bản nháp. Khi Quản lý chọn đăng, hệ thống kiểm tra dữ liệu và tệp. Nếu hợp lệ, phiên bản mới được công bố. Nếu lỗi, bản đang công khai vẫn giữ nguyên.” Bỏ E2 về liên kết mã đề, A2 và E3 về xóa bài mẫu. Giao diện hiện vô hiệu hóa nút xóa. Giữ chức năng ẩn và nhánh đăng thất bại như Hình 3.44.

*Đối chiếu AdminSamples.tsx:322–333, SampleEditor.tsx:688,885 và samples.schemas.ts.*

## UC22 – Quản lý từ vựng

Hình 3.45 và 3.46 · 1 bình luận trong bảng

**Alternative Flow**

> Ẩn một mục từ khỏi danh sách học mới.

Sửa A1–A3, E3 và BR3–BR4 theo đơn vị quản lý trên web “Quản lý chỉnh danh sách mục từ trong bản nháp của bộ từ. Có thể bỏ mục khỏi bản nháp, đăng bộ từ, ẩn hoặc hiện lại cả bộ. Chỉ xóa được bộ nháp chưa có từ đã công bố.” Một từ vẫn có thể xuất hiện trong bộ công khai khác. Hình 3.45–3.46 nên giữ quan hệ giữa bộ từ và mục từ.

*Đối chiếu SetEditor.tsx:281–303 và vocabulary.routes.ts:354–393,424.*

## UC23 – Nhập dữ liệu hàng loạt

Hình 3.47 và 3.48 · 2 bình luận trong bảng

**Mô tả**

> nhập đề thi, bài mẫu hoặc từ vựng bằng tệp xlsx

Tách UC23 thành các nhánh. Đề thi và bài mẫu dùng XLSX, xem trước, xác nhận rồi lưu nháp. Từ vựng nhận XLSX hoặc CSV. Nếu bộ đang có từ, Quản lý xác nhận thay danh sách trước khi lưu nháp. Sau đó hệ thống tìm ảnh và âm thanh. E4 về gửi lại theo khóa yêu cầu áp dụng cho nhập đề và bài mẫu. Hình 3.47–3.48 đang minh họa nhánh có bước xem trước.

*Đối chiếu SetEditor.tsx:87–121, vocabulary-import.ts:63–92, exam-import.service.ts:165–183 và sample-import.service.ts:236–259.*

**Business Rules**

> cột audio_file/image_file

Sửa BR6 thành “Với đề thi, hệ thống đối chiếu tên tệp kèm theo với các trường trong trang Huong_dan, chẳng hạn section_1_audio cho Listening, passage_1_image cho Reading hoặc task_1_image cho Writing Task 1 Academic. Tệp phải đúng loại, không trùng tên và nằm trong giới hạn dung lượng.” Không áp dụng hai tên cột chung cho mọi loại lô.

*Đối chiếu import-assets.ts:6–38.*

## UC24 – Kiểm tra hợp lệ dữ liệu

Hình 3.49 và 3.50 · 1 bình luận trong bảng

**Main flow**

> Kiểm tra trùng lặp trong tệp và với dữ liệu hiện có.

Thay bước 4–5 bằng “Hệ thống kiểm tra theo loại dữ liệu. Đề thi kiểm tra cấu trúc phần, câu hỏi và tệp tham chiếu. Bài mẫu kiểm tra mã bài, thứ tự và dữ liệu theo từng sheet. Từ vựng kiểm tra cột word, meaning_vi và cấp độ CEFR nếu có. Kết quả được trả về UC23 trước khi lưu.” Không khẳng định mọi loại tệp đều được đối chiếu trùng với toàn bộ CSDL ở bước xem trước.

*Đối chiếu vocabulary-import.ts:74–102, sample-import.service.ts:159–222 và import-assets.ts.*

## UC25 – Xem thống kê hệ thống

Hình 3.51 và 3.52 · 2 bình luận trong bảng

**Mô tả**

> các nguyên nhân hủy và số lượt bonus được hoàn

Đề nghị thay mô tả và bước 2–7 bằng “Quản lý chọn 7 ngày, 30 ngày hoặc khoảng ngày tùy chỉnh. Hệ thống hiển thị tổng hồ sơ và số tài khoản đang khóa tại thời điểm xem. Theo khoảng ngày, hệ thống tổng hợp tài khoản mới, tài khoản có đăng nhập, lượt khóa, phiên flashcard hợp lệ, số người ôn và phiếu hỗ trợ.” Biểu đồ flashcard hiển thị tối đa bảy ngày cuối kỳ. Hình 3.51–3.52 cần gọi đúng các nhóm số liệu này.

*Đối chiếu AdminHome.tsx:261–285 và admin-statistics.routes.ts:27–65.*

**Alternative Flow**

> Chọn xem chi tiết hoạt động chấm: chuyển sang UC18.

Đổi A2–A3 thành “Chọn Tài khoản đang khóa để mở quản lý người dùng, hoặc chọn Phiếu hỗ trợ để mở danh sách phiếu.” Thay BR1–BR4 bằng quy tắc phân biệt số liệu hiện tại và số liệu theo ngày Việt Nam. Chuyển phần trạng thái chấm, lý do hủy và hoàn lượt về UC18. Phiếu hỗ trợ ở bảng thống kê là phản ánh người dùng gửi, khác yêu cầu chấm Writing/Speaking.

*Đối chiếu AdminHome.tsx:273–284 và admin-statistics.routes.ts:31–65.*

## UC26 – Khôi phục mật khẩu

Hình 3.53 và 3.54 · 1 bình luận trong bảng

**Main flow**

> Hệ thống kiểm tra liên kết và chính sách mật khẩu.

Thêm A3 sau bước 7 “Nếu tài khoản đã bật Google Authenticator, hệ thống yêu cầu mã sáu chữ số. Người dùng nhập mã rồi gửi lại yêu cầu. Mã hợp lệ mới cho phép đặt mật khẩu mới.” Thêm ngoại lệ “Mã sai thì giữ nguyên mật khẩu và yêu cầu nhập lại.” Trong Hình 3.54, nên đặt bước xác minh bổ sung sau khi kiểm tra liên kết và trước khi đổi mật khẩu.

*Đối chiếu ResetPassword.tsx:23–29 và auth.routes.ts:136–188.*

## UC27 – Xem thư viện đề

Hình 3.55 và 3.56 · 1 bình luận trong bảng

**Alternative Flow**

> sau đó quay lại đề đã chọn

Sửa A2 thành “Khách chọn làm bài được chuyển tới trang đăng nhập. Đăng nhập thành công, người dùng vào trang theo vai trò. Người học có thể mở lại thư viện và chọn đề.” Hình 3.55–3.56 chỉ thể hiện lời mời đăng nhập. Luồng đăng nhập thông thường chưa lưu địa chỉ đề để tự quay lại.

*Đối chiếu ExamDetail.tsx:60–68 và LoginForm.tsx:11–13.*

## UC28 – Tra cứu thư viện từ vựng

Hình 3.57 và 3.58 · 1 bình luận trong bảng

**Alternative Flow**

> Khách chọn chức năng cá nhân hóa: yêu cầu đăng nhập.

Thay A4 bằng “Khách có thể tìm bộ từ, mở bộ, lọc từ theo cấp độ CEFR và nghe phát âm. Các thao tác yêu thích, sửa ghi chú và ôn bằng flashcard chỉ hiện khi có phiên phù hợp.” Bước 2–4 nên phân biệt tìm tên bộ với tìm từ trong bộ. Hình 3.58 có thể ghi rõ giao diện lọc dữ liệu sau khi tải danh sách công khai.

*Đối chiếu Vocabulary.tsx:24–46,76–85,108,133–146.*

## UC29 – Quản lý từ yêu thích

Hình 3.59 và 3.60 · 1 bình luận trong bảng

**Alternative Flow**

> Chọn ôn danh sách: chuyển sang UC12.

Sửa A2–A3 thành “Người dùng tìm từ trong danh sách yêu thích. Để ôn, Người học mở Flashcard và chọn nguồn Từ yêu thích.” Nút ôn ngay trong thư viện chỉ hiện khi mở một bộ từ. Thêm vào BR5 “Danh sách chỉ hiển thị từ còn thuộc ít nhất một bộ công khai. Bỏ yêu thích vẫn giữ ghi chú.” Hình 3.60 mô tả đúng thao tác thêm và bỏ.

*Đối chiếu Vocabulary.tsx:29–37,78–85, Flashcard.tsx:175–177 và vocabulary.routes.ts:424–431.*

## UC30 – Quản lý ghi chú

Hình 3.61 và 3.62 · 1 bình luận trong bảng

**Post-Conditions**

> Ghi chú, nội dung từ vựng gốc không thay đổi.

Thay hậu điều kiện bằng “Lưu thành công thì ghi chú riêng được tạo hoặc cập nhật. Lưu nội dung rỗng sau khi bỏ khoảng trắng ở hai đầu thì xóa ghi chú. Mục từ gốc, trạng thái yêu thích và lịch sử ôn được giữ nguyên. Nếu lưu thất bại, biểu mẫu vẫn giữ nội dung đang nhập.” Sửa A1 thành xóa nội dung rồi bấm Lưu ghi chú. Ghi giới hạn 4.000 ký tự ở E1.

*Đối chiếu WordNote.tsx:10–24 và vocabulary.routes.ts:420–431.*

## UC31 – Thiết lập mục tiêu học tập

Hình 3.63 và 3.64 · 1 bình luận trong bảng

**Main flow**

> Nhập band mục tiêu theo kỹ năng nếu có nhu cầu.

Bỏ bước 4 và sửa A1, BR3 thành “Người học đặt band mục tiêu tổng từ 0 đến 9, bước 0,5 và chọn từ 1 đến 10 phiên học mỗi ngày trên giao diện. Có thể sửa riêng từng mục tiêu. Điểm trung bình từng kỹ năng được tính từ kết quả đủ điều kiện.” Các trường mục tiêu kỹ năng có trong API nhưng biểu mẫu hiện tại không cho nhập riêng. Hình 3.63–3.64 phù hợp với hai mục tiêu này.

*Đối chiếu GoalCards.tsx:27–28,117–125,135–146 và OnboardingGoals.tsx:20–21,76.*

## UC32 – Xem thông điệp động lực

Hình 3.65 và 3.66 · Chưa thấy sai lệch đáng kể

Thông điệp thay đổi theo mốc 5 phút và đồng bộ khi quay lại thẻ trình duyệt.

## UC33 – Tải bài làm Writing/Speaking

Hình 3.67 và 3.68 · Chưa thấy sai lệch đáng kể

Trình duyệt tạo DOCX từ bài viết. Bản ghi âm sử dụng đường dẫn tải tạm thời.

## UC34 – Gửi yêu cầu hỗ trợ chấm Writing/Speaking

Hình 3.69 và 3.70 · 2 bình luận trong bảng

**Main flow**

> xem số lượt rồi xác nhận

Tách bước 2 và A1 thành “Trên trang kết quả, chọn Chấm bằng AI để gửi yêu cầu ngay. Khi chọn Gửi Giáo viên chấm, hệ thống mở hộp xác nhận. Đóng hộp thoại trước khi gửi thì không mất lượt.” Ở Hình 3.69–3.70, đặt bước xác nhận riêng trên nhánh Giáo viên. Cả hai nhánh chỉ ghi lượt khi máy chủ tiếp nhận yêu cầu mới hợp lệ.

*Đối chiếu ResultWS.tsx:289–315,509–512 và use-ai-feedback.ts:138–146.*

**Alternative Flow**

> AI chỉ cho điểm khi đủ căn cứ.

Mở rộng A3 “Với Speaking chấm từ bản chép lời, AI chỉ nhận xét từ vựng và ngữ pháp. Muốn có đánh giá đủ bốn tiêu chí, Người học có thể gửi Giáo viên chấm.” Thêm A4 “Nếu tác vụ AI lỗi được phép thử lại, hệ thống chạy lại tác vụ đã dùng lượt và không trừ thêm lượt. Nếu Giáo viên đã công bố, từ chối yêu cầu Giáo viên chấm lại cùng bài.” Phân biệt thử lại tác vụ với tạo yêu cầu mới ở BR2.

*Đối chiếu ResultWS.tsx:382–387, ai-feedback.service.ts:272–310 và grading.service.ts:119–125.*

## UC35 – Xem và quản lý thông báo

Hình 3.71 và 3.72 · 2 bình luận trong bảng

**Main flow**

> Người dùng chọn liên kết để mở bài làm hoặc chức năng liên quan, nếu có.

Gộp bước 4–6 thành “Người dùng chọn thông báo. Nếu chưa đọc, hệ thống đánh dấu đã đọc cho đúng người nhận. Với thông báo có đích, hệ thống xác định trang phù hợp và kiểm tra quyền truy cập khi mở. Nếu không có đích, người dùng tiếp tục xem danh sách.” Thao tác chọn thông báo có thể mở đích ngay như Hình 3.72, không cần bấm liên kết lần hai.

*Đối chiếu NotificationMenu.tsx:16–26,76–88.*

**Business Rules**

> Giáo viên – được phân công bài mới, bị thu hồi quyền chấm

Sửa BR7 thành “Thông báo trong ứng dụng gồm thông báo chung theo đối tượng, phản hồi phiếu hỗ trợ, tiếp nhận yêu cầu chấm, giao bài cho Giáo viên, công bố kết quả, hủy yêu cầu và thông tin hoàn lượt nếu có. Hệ thống có thể nhắc bài sắp hết hạn khi bật cấu hình.” Chưa thấy sự kiện riêng cho thu hồi quyền chấm hoặc yêu cầu Quản lý xác nhận Giáo viên không thể hoàn thành. Không coi hai thao tác quản trị đó là thông báo đã triển khai.

*Đối chiếu grading-notifications.ts:6–14,69–81, announcements.ts:12–29 và support.routes.ts:155.*
