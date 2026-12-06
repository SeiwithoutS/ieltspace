# Backlog chấm AI Speaking và Writing

Ngày 06/12/2026 · Kế hoạch sau MVP. Các mốc dưới đây dùng để giao việc và nghiệm thu. [Thiết kế kỹ thuật](ke-hoach-cham-diem-speaking-writing-ai.md) · [Căn cứ nghiên cứu](nghien-cuu-cham-diem-speaking-writing-ai.md).

## Hiện trạng và thứ tự làm

Luồng nội bộ đã có worker cho Speaking và Writing, lưu job trong PostgreSQL và xem lại trên trang kết quả sau F5. Groq và Gemini đã qua một lượt kiểm với bài mẫu ngắn. Báo cáo tổng hợp có trạng thái của từng mã task và bằng chứng kiểm thử. [Báo cáo tổng hợp](../PROGRESS/2026-12-06-tong-hop-cham-ai-speaking-writing.md).

Speaking đã chốt phiên âm Groq từ bản ghi lưu. Trang kết quả có nguồn theo câu và phát đúng mốc dẫn chứng của job mới. AI-S-07 và AI-W-05 còn chờ bộ bài và phiếu chấm độc lập của giáo viên. Việc mở cho học viên cần qua điều kiện phát hành. [Danh sách việc còn mở](../PROGRESS/2026-12-06-tong-hop-cham-ai-speaking-writing.md#phần-còn-mở) · [Điều kiện mở thử](dieu-kien-mo-thu-cham-ai.md).

| Mốc | Công việc | Đầu ra để nghiệm thu |
|---|---|---|
| 1. Speaking từ transcript | Làm nền dùng chung `AI-WS-01` đến `AI-WS-05`. Thử `AI-S-01` song song với nền. Nối `AI-S-02` đến `AI-S-04`. | Bài Speaking mẫu đã lưu có phản hồi từ vựng, ngữ pháp và mạch ý theo đúng câu. Điểm toàn kỹ năng và tiêu chí cần audio để trống. |
| 2. Writing | Làm `AI-W-01` và chuẩn bị tập bài đối chứng trong lúc làm mốc 1. Nối chấm từ `AI-W-02` đến `AI-W-05` trên nền chung. | Thử nội bộ Writing Academic và General Training từ trang đã lưu bài tới kết quả từng Task và band toàn kỹ năng khi đủ căn cứ. |
| 3. Speaking từ audio | `AI-S-05` đến `AI-S-07`. Tận dụng bản ghi đã lưu và kết quả mốc 1. | So sánh điểm với giáo viên. Bài đủ ba Part và bốn tiêu chí có thể hiện band toàn kỹ năng khi đạt ngưỡng đã duyệt. |
| 4. Mở thử cho người học | `AI-WS-06` sau nghiệm thu kỹ năng tương ứng. | Có thể bật từng kỹ năng hoặc từng mức phản hồi cho nhóm Luyện tập đủ điều kiện, trong hạn mức đã chốt. |

Người học chủ động gửi bài đã hoàn thành của mình. Đề xuất pilot ở chế độ Luyện tập và vận hành ngoài lượt hỗ trợ giáo viên. Các task kiểm hồi quy lượt, phân công, hạn lưu, band do giáo viên công bố và thống kê Hồ sơ. [Quy tắc nghiệp vụ](../BUSINESS_RULES.md) · [Quyết định D01, D20, D21](../DECISIONS.md).

## Task dùng chung

| Mã | Công việc và đầu ra | Phụ thuộc | Xong khi |
|---|---|---|---|
| AI-WS-01 | Chốt hợp đồng phản hồi AI và bộ dữ liệu thử. Định nghĩa trạng thái, phạm vi Task/Part, điểm có thể `null`, dẫn chứng, lý do thiếu dữ liệu, phiên bản rubric/prompt/model và quy tắc xác định nội dung được phép xử lý. Dùng fixtures phi cá nhân khi thử cloud. | UI minh họa, WS-01/02, GRADE-03 | Có mẫu phản hồi Writing đủ hai Task, Speaking chỉ transcript và các ca đang xử lý, thiếu dữ liệu, retry, hết hạn. Chốt nguồn dữ liệu được phép cho thử nội bộ. |
| AI-WS-02 | API và PostgreSQL cho yêu cầu/kết quả AI. `POST` và `GET` theo `skill_attempt_id`, xác thực chủ bài, lấy đúng phiên bản đề, kỹ năng và phạm vi từ server. Lưu job và kết quả AI riêng. | AI-WS-01 | Người khác không mở được. Hai lần gửi đồng thời nhận lại cùng job. F5 đọc đúng trạng thái. Lượt chấm giáo viên và band thống kê giữ đúng dữ liệu trước đó. |
| AI-WS-03 | Worker xử lý hàng đợi, timeout, giới hạn thử lại và dọn dữ liệu. Kiểm hạn trước khi đọc nội dung, gửi provider và ghi kết quả. Lưu tham chiếu tới bài và dọn transcript/trích đoạn hết hạn theo chính sách. | AI-WS-02 | Hai worker không ghi hai kết quả cho một job. Worker khởi động lại phục hồi được job có thể chạy tiếp. Bài hết hạn hoặc người học bị xóa giữa job dừng đúng điểm, dọn được dữ liệu dẫn xuất. |
| AI-WS-04 | Adapter Gemini, key chính/dự phòng và ngân sách thử. Phân loại lỗi theo key, project, model và hạn mức. Chỉ giữ secret phía server, cấu hình trần request/token/phút audio, đo bằng số liệu đã lược nội dung. | AI-WS-01 | Thử khóa lỗi chuyển sang khóa hợp lệ. `429` áp thời gian chờ theo hạn mức project, kể cả còn key khác cùng project. Hết ngân sách hoặc mọi cấu hình tạm ngừng trả trạng thái rõ. `5xx`/timeout retry có giới hạn. Cấu hình ở chế độ thử chỉ dùng ngân sách đã duyệt, mặc định 0 phí API. |
| AI-WS-05 | Nối UI với API và worker. Dùng lại ba điểm vào và component đã có. Hiển thị gửi yêu cầu, chờ, đang xử lý, kết quả, thiếu dữ liệu, hết hạn và thử lại. Dữ liệu mẫu dùng ở bản xem trước. | AI-WS-02, AI-WS-03 | Từ cả ba điểm vào đọc cùng một trạng thái. Có thể đóng và mở lại sau F5, giảm polling khi rời trang, thao tác được bằng bàn phím. Nghiệm thu tối/sáng ở 375px, 768px, 1366px và màn ngang thấp theo phạm vi từng trang. |
| AI-WS-06 | Quyết định mở thử theo kỹ năng hoặc mức phản hồi. Chốt điều khoản, đối tượng, chính sách giữ điểm/nhận xét sau hạn, ngân sách, giới hạn mỗi người và cờ bật tính năng. | AI-WS-03 đến 05, AI-W-05 hoặc AI-S-04/07 tùy phạm vi mở | Có ghi nhận phê duyệt cho đúng provider và nhóm người dùng. Xác minh cờ tắt ngăn tạo job mới, giám sát thấy tỷ lệ lỗi/thiếu dữ liệu và ngân sách. Khi mở cho học viên thật, có căn cứ xử lý bài và bằng chứng về chất lượng theo mức phản hồi đã mở. |

## Task Speaking

| Mã | Công việc và đầu ra | Phụ thuộc | Xong khi |
|---|---|---|---|
| AI-S-01 | Dùng bản ghi Speaking đã lưu làm nguồn phiên âm Groq. Đợt thử đã bỏ Web Speech. | SPK-01/03 | Kiểm mở bài, chấm và nghe lại trên Edge, Chrome và Safari theo thiết bị có thể thử. Phiên âm chỉ chạy khi chủ lượt mẫu gửi chấm. |
| AI-S-02 | Worker ghép câu hỏi hoặc cue card đúng phiên bản với transcript Groq theo từng câu. | AI-S-01, AI-WS-01/03 | Dùng đúng lần ghi đã xác nhận và đúng Part/câu. Hàng `PENDING` chờ tải xong. Kiểm sai quyền, lỗi kho, MIME, clip rỗng và hết hạn. Đo tỷ lệ lỗi từ và độ trễ trên bộ đối chứng. |
| AI-S-03 | Chấm phản hồi dựa trên transcript. Tạo prompt và schema cho nhận xét mạch ý, Lexical Resource và Grammatical Range and Accuracy. Kèm dẫn chứng trích từ transcript và cảnh báo khi nhận dạng thiếu. | AI-S-02, AI-WS-04 | Có điểm từ vựng/ngữ pháp khi đủ dữ liệu. Fluency and Coherence, Pronunciation và band Speaking toàn kỹ năng để trống trong chế độ transcript. API phân biệt thiếu bằng chứng với lỗi kỹ thuật. |
| AI-S-04 | Nghiệm thu Speaking transcript trên UI. Hiện phản hồi theo Part, lý do tiêu chí bỏ trống và nguồn bản chép lời. Đối chiếu độ hữu ích với bản chép tay và giáo viên. | AI-S-03, AI-WS-05 | Thử luyện một Part, nhiều Part, đủ ba Part, giọng Việt, tiếng nền và transcript ngắt đoạn. Kết quả hiện đúng phạm vi sau F5. Đo và ghi tỷ lệ transcript đủ dùng cùng lệch ở hai tiêu chí có điểm. |
| AI-S-05 | Thử đánh giá giọng nói từ audio đã lưu. Thử Gemini nhận audio kèm transcript trên bộ phi cá nhân và đối chiếu Azure Pronunciation Assessment nếu tài khoản đáp ứng chi phí/điều kiện. Giữ mốc thời gian từng câu và phân biệt khoảng ngắt trong câu với thời gian chuyển câu. | AI-S-02, AI-WS-04 | WebM/Opus và MP4/AAC được kiểm trên tệp thu thật từ trình duyệt. Dẫn chứng thời gian nằm trong đúng clip. Báo số request, phút audio, token, độ trễ, chi phí và tỷ lệ phân tích được. |
| AI-S-06 | Áp rubric Speaking. Chấm bốn tiêu chí từ audio và transcript. Tính band ở backend. Đủ cả ba Part thì chấm một bộ tiêu chí cho toàn bài. Luyện theo phần hiện kết quả từng Part. | AI-S-03/05, AI-WS-01/05 | Ví dụ `6, 7, 6, 6` cho kết quả `6.5` sau làm tròn. Audio im lặng, thiếu Part hoặc không đủ bằng chứng ở một tiêu chí giữ band toàn kỹ năng trống. Mốc dẫn chứng nghe lại được khi audio còn hạn. |
| AI-S-07 | Hiệu chuẩn và nghiệm thu Speaking audio. So sánh mù giữa transcript, audio và phiếu giáo viên trên bộ kiểm độc lập. | AI-S-06 | Báo sai số theo tiêu chí và band, ca thiếu dữ liệu, chênh lệch theo nhóm giọng/chất lượng mic và chi phí. Đạt ngưỡng nghiệm thu đã chốt trước khi mở band toàn kỹ năng. |

## Task Writing

| Mã | Công việc và đầu ra | Phụ thuộc | Xong khi |
|---|---|---|---|
| AI-W-01 | Chuẩn bị đầu vào từ bài đã lưu. Backend lấy nguyên văn từng Task, số từ, đề/form gắn với lượt làm và ảnh đề Academic Task 1. Với bài cũ, dùng phạm vi có thể xác định từ dữ liệu đã lưu. | WS-01/02, AI-WS-01 | Có fixtures Academic Task 1 có biểu đồ/bản đồ/quy trình, General Task 1 dạng thư, Task 2 essay, luyện từng Task, bài thiếu ảnh, thiếu Task và lượt cũ. Đề cập nhật sau khi nộp vẫn dùng đúng bản đề cũ. |
| AI-W-02 | Chấm từng Task theo rubric. Academic Task 1 đối chiếu overview, số liệu và thông tin trực quan. General Task 1 kiểm mục đích, các ý được yêu cầu và giọng thư. Task 2 kiểm Task Response theo chính đề essay. Kiểm JSON, thang điểm và trích dẫn ở backend. | AI-W-01, AI-WS-04 | Mỗi Task có bốn tiêu chí, dẫn chứng và ưu tiên sửa. Thiếu ảnh đặt Task Achievement ở trạng thái thiếu bằng chứng. Kiểm bài trắng, ngắn, lạc đề, dẫn chứng không khớp và bài chứa chỉ dẫn yêu cầu AI tự đổi điểm. |
| AI-W-03 | Tính band Writing và kết quả theo phạm vi. Dùng rubric gắn với phiên bản bài và tái sử dụng phần tổng hợp ở backend. Task 2 có trọng số gấp đôi. | AI-W-02 | Luyện một Task trả band Task khi đủ điểm. Band toàn kỹ năng tính từ `(Task 1 thô + 2 × Task 2 thô) / 3` và làm tròn một lần đến 0.5. Có kiểm `.25`, `.75`, thiếu Task hoặc tiêu chí thiếu căn cứ. |
| AI-W-04 | Nối kết quả thật vào UI Writing. Hiện đúng Task, điểm từng tiêu chí, dẫn chứng, phản hồi ưu tiên và band theo phạm vi. Giữ luồng đọc bài viết và chấm giáo viên. | AI-W-03, AI-WS-05 | Một Task chỉ hiện phần đã làm. Hai Task chuyển tab và mở lại đúng bài sau F5. Bài có điểm giáo viên vẫn xem được cả hai nguồn điểm. Khi hết hạn chỉ còn dữ liệu được phép giữ. |
| AI-W-05 | Hiệu chuẩn và nghiệm thu Writing. Hai giáo viên chấm độc lập, dùng bộ kiểm riêng với bộ chỉnh prompt và tách kết quả Academic/General, Task 1/2. | AI-W-04 | Có báo sai số band/tiêu chí, tỷ lệ thiếu dẫn chứng, tỷ lệ bài đủ điều kiện có band, độ trễ và số token mỗi bài. Quyết định phạm vi mở thử dựa trên các số liệu đó. |

## Các quyết định trước khi mở thử

- Chọn phạm vi khởi đầu là Luyện tập nội bộ và bộ mẫu phi cá nhân. Với bài thật, xác nhận đối tượng có thể truy cập, nhà cung cấp được phép xử lý dữ liệu và thời hạn giữ điểm/nhận xét. Kế hoạch cho Thi thật cần quyết định riêng.
- Chốt trần dùng miễn phí theo người học và hệ thống từ số đo thực tế. Khi chạm trần, job chờ tới lúc có quota hoặc báo tạm hết lượt AI. Xoay key xử lý lỗi khóa. Quy trình tăng hạn mức tuân thủ điều khoản provider.
- Chốt bộ đối chứng và ngưỡng mở band. Ngưỡng đề xuất từ kế hoạch kỹ thuật là ít nhất 30 bài độc lập mỗi kỹ năng, sai số band tuyệt đối trung bình ≤ 0.5 và ít nhất 80% bài có band nằm trong ±0.5 so với điểm tham chiếu, đồng thời báo tỷ lệ bài có band. Áp ngưỡng band cho Writing và Speaking từ audio. Giai đoạn Speaking transcript chỉ đánh giá chất lượng chép lời và hai tiêu chí có điểm.
