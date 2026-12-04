# Kế hoạch chấm Speaking và Writing bằng AI

Ngày 05/12/2026 · Đề xuất sau MVP, chưa triển khai.

Người học chủ động yêu cầu phản hồi AI sau khi lưu bài. Mục tiêu đầu tiên là thử nội bộ với dữ liệu phi cá nhân, trong hạn mức miễn phí. Thứ tự đề xuất là Speaking từ transcript, Writing, rồi Speaking từ audio. Chức năng hiển thị **Band AI tham khảo** khi đủ căn cứ và đã qua đối chiếu với giáo viên. [Nghiên cứu nhà cung cấp và rubric](nghien-cuu-cham-diem-speaking-writing-ai.md).

## 1. Vị trí trong IELTSpace

| Phần hiện có | Cách đưa vào kế hoạch |
|---|---|
| Speaking ghi bằng `MediaRecorder` và lưu mỗi câu trong `submission_contents`, có bản ghi `UPLOADED` trong Supabase Storage riêng tư. | Dùng audio đã lưu và khóa câu của đúng bản đề. Gắn transcript theo `questionId` và lần ghi. Practice lấy lần ghi cuối cùng đã xác nhận. |
| Writing đã lưu văn bản theo Task. Lượt làm tham chiếu phiên bản `exam_skills` và phạm vi trong `attempts.selected_scope.wsSections`. | Backend lấy bài, đề, form và media từ bản đề gắn với lượt làm. Bài cũ thiếu phạm vi chỉ dùng quy tắc suy luận có căn cứ từ dữ liệu đã lưu. Nếu còn mơ hồ thì trả trạng thái thiếu dữ liệu. |
| `StudentAttemptDone`, `MyWS` và `ResultWS` đã có giao diện gửi/xem chấm giáo viên. | Đề xuất nút **Nhận phản hồi AI** ở trang Hoàn thành và Lịch sử W/S. Kết quả có trạng thái riêng theo nguồn trên trang kết quả. Mỗi bài đã lưu có thể có cả phản hồi AI và phiếu giáo viên. |
| `grading_requests`, `grading_reviews` và `support_credits` phục vụ chấm giáo viên. Dashboard so mục tiêu bằng band W/S đã công bố. | AI dùng bản ghi riêng. Chỉ luồng giáo viên dùng lượt hỗ trợ, phân công, hoàn bonus, gia hạn nội dung và cập nhật band dùng cho Dashboard. |

[API W/S](../API.md#lượt-làm-speakingwriting-và-bản-ghi-âm-văn-bản-người-học) · [Thiết kế W/S](../DESIGN.md#15-màn-làm-bài-writingspeaking-xác-nhận-hoàn-thành-và-lịch-sử-ws-25112026) · [Quy tắc nghiệp vụ](../BUSINESS_RULES.md) · [Phạm vi MVP](../PRD.md).

## 2. Speaking

### Giai đoạn 1 · Transcript và phản hồi về ngôn ngữ

1. Giữ `MediaRecorder` độc lập. Cho phép thử `SpeechRecognition` khi người học biết trình duyệt có thể gửi tiếng nói đến dịch vụ nhận dạng và chủ động đồng ý trước lúc ghi. Dò `SpeechRecognition` hoặc `webkitSpeechRecognition`, dùng tiếng Anh, chốt kết quả `final` theo câu và lần ghi. Bắt đầu/dừng nhận dạng cùng phiên ghi của câu. Với trình duyệt hỗ trợ `start(audioTrack)`, thử dùng track đã thu và kiểm trên từng phiên bản trình duyệt. Lỗi quyền, mất mạng, nhận dạng tự dừng hoặc thao tác ghi lại vẫn cho phép ghi/lưu bình thường. Transcript thiếu hoặc đứt đoạn được đánh dấu để tránh chấm nhầm. [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) · [MDN start()](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/start).
2. Nếu không có transcript đủ dùng, lấy audio đã xác nhận sau khi lưu và chuyển sang STT trong môi trường được phép. Ưu tiên thử **Whisper chạy trên máy có sẵn** khi cần giữ audio nội bộ. Adapter **Groq Whisper** hiện có cho editor Listening là đường thử cloud ít công nhất với audio phi cá nhân trong quota. Có thể dùng lại phần gọi provider và segment, nhưng luồng Speaking phải kiểm tra quyền, thời hạn, định dạng và khóa câu của bài nộp. Không dùng job Listening trong RAM làm nơi lưu kết quả Speaking. [Adapter hiện có](../../backend/src/integrations/ai/transcription.ts) · [Nghiên cứu STT](nghien-cuu-cham-diem-speaking-writing-ai.md).
3. Gửi câu hỏi hoặc cue card đi kèm transcript, giữ thứ tự Part/câu và dấu hiệu ngập ngừng nếu STT trả được. Khi chất lượng chép lời đủ, có thể cho điểm tham khảo theo từng tiêu chí Lexical Resource và Grammatical Range and Accuracy. Mạch ý có thể nhận xét từ văn bản. Fluency and Coherence còn phần độ trôi chảy cần audio, Pronunciation cần audio, nên hai tiêu chí này chưa có điểm ở giai đoạn này và chưa tính band Speaking. Transcript sửa tay có thể phục vụ tự học dưới nhãn riêng. Chấm bài thu âm dựa trên transcript máy có nguồn gốc rõ ràng và audio gốc khi cần.

### Giai đoạn 3 · Phản hồi phát âm và band tham khảo

- Thử **Gemini nhận audio và transcript** trên bộ kiểm phi cá nhân. Gửi bản ghi có nhãn câu, hoặc đoạn có mốc thời gian ánh xạ về bản gốc. Giữ ngắt nghỉ bên trong câu và tránh tính khoảng nghỉ chuyển câu vào Fluency. Yêu cầu dẫn chứng theo câu/mốc thời gian cho phát âm, mức dễ hiểu, ngắt nghỉ, nhịp và ngữ điệu. Kiểm tra MIME, thời lượng và dung lượng thực. Giải mã/chuyển WebM/Opus và MP4/AAC ở backend nếu provider yêu cầu. [Gemini Audio](https://aistudio.google.com/docs/audio).
- So sánh với **Azure Speech Pronunciation Assessment** ở chế độ nói tự do nếu quota, locale và điều kiện chi phí đáp ứng. Azure Whisper là STT. Điểm 0–100 của Pronunciation Assessment chỉ dùng làm tín hiệu và dẫn chứng để đối chiếu với rubric. Band IELTS không tính bằng cách nhân điểm Azure với `9/100`, hay suy ra từ độ tự tin của STT, tốc độ nói hoặc giọng vùng miền. [Microsoft Transcription models](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/transcribe-overview) · [Microsoft Pronunciation Assessment](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment).
- Band toàn kỹ năng dựa trên bốn tiêu chí chấm một lần trên bằng chứng đủ của cả ba Part. Luyện một Part hiện nhận xét hoặc band của Part khi đủ dữ liệu. Luyện nhiều Part chưa đủ ba thì trình bày theo từng Part. Âm im lặng, nhiễu, nhận dạng sai hoặc audio tải thiếu trả trạng thái bằng chứng không đủ với lý do cụ thể. Lượt còn bản ghi `PENDING` chờ tải xong trước khi nhận chấm.

## 3. Writing

1. Gửi nguyên văn bài đã lưu, đề đúng phiên bản, form, Task và số từ do backend tính. Academic Task 1 cần ảnh gốc của biểu đồ/bản đồ/quy trình hoặc dữ liệu nguồn tương đương đã được xác minh, để chấm việc chọn ý, tổng quan và độ chính xác. General Training Task 1 cần tình huống viết thư, các ý yêu cầu và ngữ cảnh để đánh giá giọng điệu. Task 2 dùng đề essay, câu hỏi và các yêu cầu cần trả lời. Ảnh thiếu hoặc không đọc được thì trả nhận xét phần có căn cứ và đánh dấu Task Achievement thiếu bằng chứng. [IELTS Academic Writing](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-writing) · [IELTS General Training Writing](https://ielts.org/take-a-test/test-types/ielts-general-training-test/ielts-general-training-format-writing) · [IELTS Writing descriptors](https://ielts.org/cdn/Guides/ielts-writing-band-descriptors.pdf).
2. Mỗi Task trả bốn điểm, nhận xét, trích dẫn ngắn từ bài gốc và ưu tiên sửa. Task 1 dùng Task Achievement, Task 2 dùng Task Response. Ba tiêu chí còn lại là Coherence and Cohesion, Lexical Resource và Grammatical Range and Accuracy. Số từ 150/250 giúp nhận diện bài thiếu triển khai. Mức ảnh hưởng dựa trên descriptor và bằng chứng của bài. Bài thiếu Task, bài trắng, lạc đề và ảnh thiếu cần các trạng thái rõ, với chính sách điểm bài trắng được chốt trong hiệu chuẩn. Luyện một Task chỉ hiển thị kết quả Task đó.

## 4. Tính band trên backend

| Phạm vi | Quy tắc đề xuất |
|---|---|
| Speaking đủ ba Part | Trung bình của Fluency and Coherence, Lexical Resource, Grammatical Range and Accuracy, Pronunciation với trọng số ngang nhau. Ví dụ `6, 7, 6, 6` → `6.25` → **6.5** theo quy tắc IELTSpace. |
| Writing đủ hai Task | Trung bình bốn tiêu chí mỗi Task, sau đó `(Task 1 thô + 2 × Task 2 thô) / 3`. Làm tròn ở cuối. Ví dụ Task 1 `6.00`, Task 2 `7.25` → `6.833…` → **7.0**. |
| Một Task hoặc Part | Trung bình bốn tiêu chí của phần khi đủ căn cứ. Nhãn ghi rõ phần đã chấm. |
| Thiếu bằng chứng | Điểm tiêu chí thiếu là `null` và có lý do. Band toàn kỹ năng để trống. |

Rubric IELTSpace hiện dùng tiêu chí 0–9, bước 1, làm tròn tổng về bước 0.5, mốc `.25` và `.75` làm tròn lên. Dùng phiên bản rubric gắn với bài và tái sử dụng `calculateReview` để tổng hợp khi đủ điểm. Quy tắc làm tròn component ở đây là quy ước đã có của IELTSpace. Trang IELTS công bố ví dụ `.25` và `.75` cho **Overall Band** của bốn kỹ năng. [IELTS scoring](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail) · [Rubric SQL](../csdl/06_quy_tac_cham_ws.sql) · [Hàm tính hiện có](../../backend/src/modules/grading/review-rubric.ts).

Model chỉ trả kết quả theo từng tiêu chí trong JSON schema gồm mã tiêu chí/phần, mức điểm hoặc `null`, lý do, dẫn chứng và gợi ý. Backend dùng Zod để kiểm schema, nhóm điểm, biên/bước điểm và dẫn chứng có thật trong bài hoặc mốc audio hợp lệ. Câu trả lời của người học được xử lý như dữ liệu, kể cả khi chứa chỉ dẫn yêu cầu AI cho điểm. Mỗi kết quả ghi phiên bản model, rubric, prompt và nguồn bằng chứng để so sánh khi hiệu chuẩn. [Gemini Structured Outputs](https://aistudio.google.com/docs/structured-output).

## 5. Gemini và xoay key

Đề xuất một adapter backend dùng danh sách khóa dự phòng có thứ tự, mỗi khóa có bí danh và mã project. Lưu secret ở môi trường triển khai. Ưu tiên Gemini auth keys có quyền tối thiểu. Khi đổi khóa định kỳ, thêm khóa mới vào secret config, xác minh bằng một request thử rồi thu hồi khóa cũ. Log bí danh, loại lỗi, loại hạn mức và thời gian. Khi lỗi liên quan quota thì xét theo **project và quota của model**, vì mọi key trong cùng project dùng chung hạn mức. [Gemini API keys](https://aistudio.google.com/docs/api-key) · [Gemini rate limits](https://aistudio.google.com/docs/rate-limits).

| Tình huống | Cách xử lý đề xuất |
|---|---|
| Khóa không hợp lệ, bị thu hồi hoặc bị chặn | Cô lập khóa lỗi sau khi phân loại nguyên nhân và thử khóa còn khỏe trong cùng cấu hình. Cảnh báo vận hành. Lỗi thiếu quyền ở cấp project cần xử lý ở project. |
| `429` do tốc độ, token hoặc quota ngày | Đưa job về hàng chờ, cooldown đúng hạn mức, ưu tiên thời gian chờ do provider trả hoặc backoff có jitter. Hạn mức ngày đợi tới lượt reset. Phương án dự phòng sử dụng provider/model đã được phê duyệt và đã qua hiệu chuẩn, tuân theo quota và điều khoản áp dụng. |
| Hết ngân sách hoặc tín dụng (`402` khi cạn tín dụng trả trước) | Dừng cấu hình liên quan, hiển thị trạng thái tạm hết lượt AI. Đề xuất pilot với mức trần cứng của ứng dụng và chỉ dùng mức chi phí đã chốt. |
| `5xx`, timeout, dịch vụ quá tải | Thử lại có giới hạn. Nếu quá thời gian, trả trạng thái có thể thử lại. Khi một lần gọi có thể đã tới provider, vẫn giữ giới hạn lần gọi và chỉ công bố một kết quả cho cùng yêu cầu. |
| `400` do đầu vào, lỗi chính sách hoặc model không hỗ trợ dữ liệu | Kiểm cấu hình/đầu vào hoặc trả lỗi nghiệp vụ tương ứng. Dùng khóa dự phòng cho lỗi của khóa. |

[Gemini Troubleshooting](https://aistudio.google.com/docs/troubleshooting) · [Google API Terms §2(d)](https://developers.google.com/terms/).

Đo request, token và giây audio trên từng loại bài với model ổn định mà project cho phép. Ví dụ 10 phút audio Gemini ước tính 19.200 input token trước khi cộng transcript và đề. Xác định mức trần pilot theo hạn mức chạm trước, dành dư địa cho retry. Nếu dùng chung quota ở nhiều instance, áp dụng giới hạn và thời gian chờ dùng chung. Kiểm tra model, free tier và điều khoản lại trước khi bật. [Gemini Audio](https://aistudio.google.com/docs/audio#technical-details) · [Gemini Pricing](https://aistudio.google.com/docs/pricing).

## 6. API, hàng đợi và vòng đời dữ liệu

1. Đề xuất `POST` và `GET /learner/skill-attempts/:id/ai-feedback`. `POST` nhận lựa chọn xử lý dữ liệu hợp lệ, dùng khóa idempotency và trả mã job hoặc kết quả đã có. `GET` trả trạng thái và kết quả cho chủ bài. Backend kiểm quyền, `COMPLETED`, kỹ năng, phạm vi, hạn nội dung và sẵn sàng của bài gốc. Với phần ghi đã tải đủ nhưng thiếu câu, worker đưa ra nhận xét theo phần có đủ bằng chứng hoặc trả thiếu dữ liệu. Teacher/Admin tiếp tục dùng quyền hiện có với chấm giáo viên.
2. Khi thử luồng UI hoàn chỉnh, dùng một bảng job/kết quả PostgreSQL để giữ trạng thái chờ, đang xử lý, thành công, thiếu dữ liệu hoặc lỗi. Khoá duy nhất theo bài, phạm vi và chế độ đánh giá để bấm lại chỉ nhận job cũ. Worker nhận job bằng lease, thử lại trong khoảng giới hạn và ghi kết quả có điều kiện theo lease. Tiến độ xử lý và lần thử có thể khôi phục khi dịch vụ khởi động lại. API đọc trạng thái qua polling có khoảng nghỉ. Cấu hình bật riêng theo kỹ năng và có mức trần job theo ngày, mỗi người và toàn hệ thống.
3. Job lưu tham chiếu bài thay cho bản sao audio/văn bản. Kiểm lại hạn và trạng thái tài khoản trước khi lấy dữ liệu, trước khi gửi ra ngoài và trước khi ghi kết quả. Hủy/hết hạn khi bản gốc hết quyền truy cập, đồng thời dọn transcript tạm, media và trích đoạn theo hạn nội dung. Chốt chính sách giữ điểm và nhận xét đã lược bỏ nội dung gốc trước khi pilot thật. Nếu dùng kho file của provider, kiểm điều kiện lưu và vòng đời xóa trước thử. Không log bài, transcript, URL ký, audio hoặc API key. [Quy tắc lưu/xóa nội dung](../BUSINESS_RULES.md) · [Quy tắc triển khai](../RULES.md).
4. Pilot Gemini dùng dữ liệu phi cá nhân đã chuẩn bị riêng. Gemini Developer API có điều khoản về dịch vụ có khả năng được người dưới 18 truy cập và về dữ liệu cá nhân/nhạy cảm trên dịch vụ miễn phí. Trước khi mở cho người học, cần xác nhận đối tượng, đường truyền dữ liệu và nhà cung cấp phù hợp. Nếu IELTSpace phục vụ cả người dưới 18 hoặc phải giữ nội dung nội bộ với ngân sách API bằng 0, khảo sát STT và model chấm chạy trên hạ tầng có sẵn, hoặc dùng luồng giáo viên nếu chưa có cấu hình đáp ứng. [Gemini Terms](https://aistudio.google.com/docs/terms).

## 7. Các mốc và điều kiện nghiệm thu đề xuất

| Mốc | Kết quả cần có trước khi qua mốc |
|---|---|
| 1. Speaking transcript | Thử Chrome, Edge, Safari trên cấu hình được IELTSpace hỗ trợ. Đối chiếu đúng câu, đúng lần ghi khi ghi lại, flush và F5. Thử không hỗ trợ API, mất mạng, từ chối mic, bản ghi chưa upload và nhận dạng tự dừng. Đo tỷ lệ transcript dùng được và lỗi từ so với bản chép tay, gồm giọng Việt và nhiều chất lượng mic. Luồng ghi/lưu/giáo viên vẫn qua kiểm tra. |
| 2. Writing | Đủ Academic/General, đề Task 1 có/thiếu ảnh, Task 2, luyện từng Task, đủ hai Task và bài thiếu một Task. Chạy kiểm tra trọng số, mốc làm tròn `.25/.75`, lỗi JSON và câu trả lời chèn chỉ dẫn. Chạy Gemini dự phòng với key lỗi, 429 cùng project, 5xx, hết ngân sách và mọi key không khả dụng. Kiểm chặn người khác xem kết quả, gửi lặp, hết hạn giữa job và khởi động lại worker. |
| 3. Speaking audio | So sánh mù transcript-only, Gemini audio và phương án đánh giá âm thanh khác nếu có. Kiểm mốc dẫn chứng, giọng Việt, ghi âm WebM/Opus và MP4/AAC, đoạn ngắn/im lặng/nhiễu và phạm vi Part. Chỉ mở band toàn kỹ năng sau khi đạt kiểm tra chất lượng, ngân sách và quyền dữ liệu. |

Đề xuất mỗi kỹ năng có ít nhất 30 bài đánh giá độc lập cho pilot, tách bộ chỉnh prompt khỏi bộ nghiệm thu. Hai giáo viên chấm độc lập và đối soát ca lệch. Đo sai số band trung bình, tỷ lệ lệch tối đa 0.5, lệch theo từng tiêu chí, tỷ lệ thiếu căn cứ, độ trễ và số yêu cầu/token/phút audio trên mỗi bài. Ngưỡng mở thử đề xuất là sai số trung bình ≤ 0.5 và ít nhất 80% bài có band lệch tối đa 0.5, kèm phân tích các ca lệch theo form, phạm vi, nhóm giọng và chất lượng mic. Báo cả tỷ lệ bài bị từ chối để thấy độ phủ. Các ngưỡng này là tiêu chí nội bộ thử nghiệm và cần chốt với nhóm trước khi làm.

Các quyết định cần chốt trước triển khai gồm phạm vi pilot sau MVP, đối tượng đủ điều kiện, nhà cung cấp được phép nhận bài thật, giới hạn miễn phí, và có mở chấm AI cho bài **Thi thật** sau pilot **Luyện tập** hay không.
