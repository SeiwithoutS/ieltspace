# Hợp đồng phản hồi AI Writing/Speaking v1

Ngày 06/12/2026 · AI-WS-01 và AI-WS-02. Hợp đồng có schema kiểm được và bộ mẫu nội bộ. API kiểm tra chủ bài và trạng thái lượt kỹ năng trước khi trả kết quả. [Schema Zod](../../backend/src/modules/grading/ai-feedback-contract.ts) · [Mẫu phản hồi](../../backend/tests/fixtures/ai-feedback.mjs).

## Dữ liệu trả về

`GET /learner/skill-attempts/:id/ai-feedback` trả đối tượng có `schemaVersion: 1`, `skillAttemptId` và các trường sau. `POST` trả trạng thái job mới được tiếp nhận hoặc job hiện có cùng yêu cầu. Backend xác định kỹ năng và phạm vi từ bài của chủ lượt. [API lưu yêu cầu và kết quả](../API.md#lưu-yêu-cầu-và-kết-quả-chấm-ai-ws).

| Trường | Ý nghĩa |
|---|---|
| `mode` | `WRITING_TEXT`, `SPEAKING_TRANSCRIPT`, `SPEAKING_RETRANSCRIPTION`, `SPEAKING_AZURE` hoặc `SPEAKING_AUDIO` cho kết quả kết hợp cũ. Writing xác định Academic/General từ phiên bản đề khi dựng đầu vào. |
| `result.speaking` | Có ở lượt chấm kết hợp Speaking. Chứa `transcriptModel` và `audioModel`. Trong mỗi group, điểm từ vựng và ngữ pháp dùng `TRANSCRIPT_QUOTE`; điểm độ trôi chảy, mạch lạc và phát âm dùng `AUDIO_RANGE`. Kết quả đã lưu trước khi có hai phần vẫn đọc được. |
| `scope` | `{ kind, sections }`. `kind` là `FULL_SKILL` hoặc `SECTION`. `sections` tăng dần, đánh số từ 1. Đủ `[1, 2]` với Writing hoặc `[1, 2, 3]` với Speaking mới là `FULL_SKILL`. Phạm vi mô tả phần được chọn, có thể rộng hơn phần có đủ bằng chứng để chấm. |
| `jobId`, `updatedAt` | Mã job và thời điểm trạng thái đổi theo UTC. `NOT_REQUESTED` có `jobId: null` và bỏ `updatedAt`. |
| `status` | `NOT_REQUESTED`, `QUEUED`, `PROCESSING`, `RETRY_SCHEDULED`, `COMPLETED`, `INSUFFICIENT_EVIDENCE`, `FAILED` hoặc `EXPIRED`. |
| `result` | Có ở `COMPLETED` và `INSUFFICIENT_EVIDENCE`. Ca thứ hai có thể trả `null` hoặc phần nhận xét còn căn cứ. `SPEAKING_RETRANSCRIPTION` trả `null` ở cả hai trạng thái và đưa nội dung vào `transcripts`. `EXPIRED` bỏ `result`, `transcripts` và `previousTranscript`. |
| `retainedScores` | Chỉ có thể xuất hiện khi `EXPIRED` và còn điểm được phép giữ. Gồm `overallBand` và `groups` với `sectionNumber`, `band`, `criteria` chỉ chứa `code`, `score`. Điểm chưa có vẫn là `null`. Không chứa nội dung bài hay nhận xét. |
| `retainedFeedback` | Tùy chọn khi `EXPIRED`. Chủ bài xem lại `overallBand`, `summary`, `nextSteps` và `groups` theo cấu trúc kết quả, gồm cả `questionComments` nếu có. Chỉ giữ dẫn chứng `WRITING_QUOTE` hoặc `TRANSCRIPT_QUOTE` nguyên văn. Không trả toàn văn, tệp hoặc mốc nghe. Có thể có nhận xét dù chưa có điểm. |
| `transcripts` | Nguồn và trạng thái theo câu Speaking. Job `SPEAKING_TRANSCRIPT` mới trả thêm `text` và `revision` cho dòng `FINAL`. Bản chép lời có thể xuất hiện từ khi đang chấm và giữ lại nếu thử lại hoặc thất bại. |
| `previousTranscript` | Nhận xét bản chép lời và nguồn theo câu đã lưu trong một số job `SPEAKING_AUDIO` cũ. |
| `result.azureAudio` | Dùng cho `SPEAKING_AZURE`. Mỗi mục `clips` có mã câu, revision, mốc nghe và hai số `pronunciation`, `fluency` trên thang 100. `overallBand` là `null`, `groups` rỗng. |
| `reason`, `retryAt`, `retryable` | `RETRY_SCHEDULED` có mã lý do và `retryAt` UTC. `FAILED` có mã lỗi đã chuẩn hóa và `retryable`, gồm `BUDGET_EXHAUSTED`, `PROVIDER_UNAVAILABLE` và `QUOTA_LIMIT` của luồng Gemini. UI hiển thị thông báo từ mã lỗi, tránh chuyển thông báo thô từ provider cho người học. |

## Kết quả và phạm vi tính điểm

- `result` có `overallBand`, `groups`, `summary`, `nextSteps` và `versions` gồm ID/phiên bản rubric, phiên bản prompt, provider và model. Ghi điểm ước tính theo bước trong rubric hiện có. Mỗi tiêu chí có mã ổn định, điểm hoặc `null`, lý do nếu thiếu điểm, nhận xét và dẫn chứng.
- Writing trả một `group` mỗi Task trong phạm vi. `sectionNumber` là số Task, `band` là band Task khi đủ bốn tiêu chí. Toàn bài cần đủ hai Task và đủ tiêu chí để có `overallBand`. Áp trọng số Task 2 gấp đôi trên điểm thô, làm tròn tổng ở backend. Task 1 dùng `TASK_ACHIEVEMENT`, Task 2 dùng `TASK_RESPONSE`.
- Writing có thể kèm metadata `result.writing` với form, phiên bản đề, thời gian xử lý và token provider báo của lần chấm lưu kết quả. Các mã thiếu điểm gồm `MISSING_PROMPT`, `MISSING_TASK_IMAGE`, `OFF_TOPIC`, `INSUFFICIENT_LANGUAGE_SAMPLE` và `INSUFFICIENT_CRITERION_EVIDENCE`. Kết quả cũ không có metadata mới vẫn hợp lệ.
- Speaking transcript trả `group` theo Part. `FLUENCY_COHERENCE` có thể nhận xét về mạch ý từ văn bản. Tiêu chí này và `PRONUNCIATION` có `score: null`, `reason: AUDIO_REQUIRED`. `COMPLETED` trong chế độ này nghĩa là đã có điểm tham khảo về từ vựng và ngữ pháp cho phạm vi chọn. Khi thiếu dữ liệu có thể dùng `TRANSCRIPT_INCOMPLETE` hoặc `INSUFFICIENT_LANGUAGE_SAMPLE` ở tiêu chí cần văn bản. Cả `band` và `overallBand` đều `null`.
- Speaking audio đủ ba Part dùng một `group` với `sectionNumber: null`, `band: null`, và `overallBand` là band toàn kỹ năng khi đủ bốn tiêu chí. Khi luyện theo Part, `band` nằm trong từng nhóm và `overallBand` là `null`. Khi thiếu bằng chứng, giữ phần nhận xét có căn cứ với `INSUFFICIENT_EVIDENCE`.
- Dẫn chứng có ba dạng. `WRITING_QUOTE` gắn `sectionNumber` và `quote`. `TRANSCRIPT_QUOTE` gắn `questionId` và `quote`. `AUDIO_RANGE` gắn `questionId`, `revision`, `startMs`, `endMs`. Giá trị `null` chỉ bản ghi đời cũ không có revision. Trường revision có thể vắng với kết quả job lưu trước khi có chức năng phát đoạn nghe. Schema kiểm định dạng, phạm vi và thứ tự mốc. Worker đối chiếu trích dẫn với nguồn, mốc với thời lượng clip, và tính band từ điểm tiêu chí theo phiên bản rubric. [Quy tắc tính điểm](ke-hoach-cham-diem-speaking-writing-ai.md#4-tính-band-trên-backend).

## Dữ liệu của thử nghiệm nội bộ

- Groq Whisper phiên âm ở backend từ đúng bản ghi Speaking đã xác nhận. `FINAL` nghĩa là có bản chép dùng được. `UNAVAILABLE` ghi nhận câu thiếu transcript, với `source: null` nếu chưa phiên âm được bản ghi. Dữ liệu hết hạn cùng bài của học viên.
- Đợt thử chạy trên loopback với lượt mẫu đã lưu. Việc đánh giá độ chính xác dùng bản chép đối chứng riêng.
