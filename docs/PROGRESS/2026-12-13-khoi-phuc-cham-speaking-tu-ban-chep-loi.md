# Tiến độ khôi phục chấm Speaking từ bản chép lời ngày 13/12/2026

## Phạm vi và trạng thái

Đã sửa và kiểm thử luồng học viên gửi Speaking cho AI và giáo viên. Giữ bố cục, nút và cách tự điền điểm trên phiếu mới. Chưa triển khai. Không cần migration mới cho thay đổi này.

## Công việc đã thực hiện

- Worker chỉ dùng Groq Whisper để phiên âm. Gemini nhận câu hỏi và bản chép lời theo Part, chấm Từ vựng và Ngữ pháp khi đủ dẫn chứng. Mạch ý chỉ có nhận xét. Điểm Phát âm, Trôi chảy và mạch lạc, band Part và band toàn bài để trống.
- Chặn xử lý chấm audio AI trong worker. Giữ khả năng đọc kết quả cũ và phiên âm lại miễn phí cho bài đủ điều kiện.
- Cập nhật lời hướng dẫn cho học viên. Giữ cơ chế tính một lượt cho mỗi yêu cầu mới được chấp nhận, một lần cho AI và một lần cho giáo viên.
- Giữ bản chép lời và gợi ý AI trên phiếu giáo viên. Điểm giáo viên đã lưu được ưu tiên khi tải lại.
- Bỏ khối hướng dẫn màu vàng phía trên các ô chấm Speaking và Writing. Giữ điểm gợi ý cạnh từng tiêu chí và cách tự điền điểm.
- Với Part nhiều bản ghi, Gemini nhận các đoạn văn bản có mã, nhận xét từng câu và đề xuất hai điểm chung cho cả Part. Máy chủ lấy nguyên văn từ mã đoạn. Học viên và giáo viên đều xem được nhận xét từng câu.
- Mở lại yêu cầu Speaking bị lỗi phản hồi AI bằng nút **Chấm lại bằng AI**. Dùng lại bản chép lời đúng phiên bản và lượt đã gửi.
- Giữ hai mục tham khảo Speaking trên phiếu giáo viên. **Nhận xét của AI từng tiêu chí** hiển thị điểm và nhận xét ngắn cho Từ vựng và Ngữ pháp theo Part. **Nhận xét AI và bản chép lời** giữ bản chép lời, nhận xét chi tiết, dẫn chứng và nhận xét mạch ý. Phiếu mới chỉ nhận điểm Từ vựng và Ngữ pháp từ các Part được giao, kể cả khi bài trước đây từng chấm cả audio.
- Khôi phục bảng điểm và cách hiển thị kết quả cũ của học viên. Bảng Speaking có đủ bốn thanh tiêu chí. Với bài AI chấm từ bản chép lời, hai tiêu chí cần nghe bản ghi và band tổng hiển thị dấu gạch ngang khi chưa có điểm.

## Kiểm tra và bằng chứng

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

## Phần còn mở

- Không có phản hồi thô của lần lỗi cũ để xác định trường sai. Đợt này chưa đo chất lượng Groq hoặc hiệu chuẩn điểm Gemini với giáo viên. Các bài tự tạo dùng để kiểm tra cách trả kết quả.

## Bước tiếp theo

1. Khi cần đo chất lượng, dùng bài có quyền gửi nhà cung cấp và đối chiếu với bản chép lời cùng phiếu giáo viên độc lập.

## Tài liệu và cách tái hiện

Xem [hợp đồng API](../API.md), [BR-CREDIT-001](../BUSINESS_RULES.md), [kiểm thử worker](../../backend/tests/ws-attempts.integration.mjs) và [kiểm thử tự điền điểm](../../frontend/tests/ai-reference.test.mjs). Để tái hiện trên giao diện, dùng bài Speaking đã lưu và còn hạn, thực hiện lần lượt bốn thao tác gửi AI, gửi giáo viên, lưu nháp và công bố. Kiểm tra lại sau F5 ở mỗi bước.
