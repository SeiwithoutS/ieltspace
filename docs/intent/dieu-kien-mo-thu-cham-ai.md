# Vận hành chấm AI Writing và Speaking

Ngày 06/12/2026 · AI-WS-06

**Cập nhật AI-WS-06:** Chấm AI là chức năng của tài khoản học viên cho bài luyện đã lưu. API và worker được khởi động cùng ứng dụng. Migration 30–33 đã được áp dụng lên Supabase chính theo xác nhận của chủ dự án.

## Phạm vi đã chốt

| Nội dung | Quyết định |
|---|---|
| Đối tượng | Chủ bài có vai trò Người học. Bài Luyện tập đã hoàn thành và nội dung còn hiệu lực. |
| Dữ liệu | Kiểm thử dùng bản ghi và bài viết tự tạo. Khi người học bấm gửi, UI cho biết dữ liệu nào được gửi sang nhà cung cấp. |
| Speaking | Một lượt tạo nhận xét riêng cho bản chép lời và bản ghi. Backend tính band tham khảo khi đủ tiêu chí trong phạm vi đã làm. |
| Writing | Chấm từng Task đã làm. Backend tính band tham khảo theo phạm vi và trọng số IELTS. |
| Lỗi dịch vụ | UI mở hộp thoại hướng học viên về Lịch sử để gửi giáo viên chấm. |

Gemini yêu cầu người dùng API từ 18 tuổi và hạn chế ứng dụng hướng đến hoặc có khả năng được người dưới 18 tuổi truy cập. Điều khoản dịch vụ miễn phí cho phép Google dùng dữ liệu gửi lên để cải thiện sản phẩm và yêu cầu tránh gửi dữ liệu cá nhân, nhạy cảm hoặc bí mật. Giữ luồng thử trong môi trường nội bộ với mẫu phi cá nhân. [Điều khoản Gemini API](https://aistudio.google.com/docs/terms).

## Lưu kết quả

- PostgreSQL giữ một job cho mỗi lượt, gồm lượt hỗ trợ đã dùng, trạng thái, kết quả AI v1, nhận xét và dẫn chứng. Điểm AI không ghi vào điểm giáo viên hay thống kê học tập.
- Dùng hạn nội dung hiệu lực của bài gốc. Với lượt Luyện tập thông thường, hạn gốc là 14 ngày từ lúc hoàn thành. Việc mở lại, gửi AI hoặc nhận kết quả AI không kéo dài hạn. Hạn của luồng giáo viên tiếp tục theo BR-CONTENT-001/002. [Quy tắc nghiệp vụ](../BUSINESS_RULES.md).
- Hết hạn, hủy hoặc xóa tài khoản chặn truy cập theo API. Lượt quét tiếp theo xóa `details` chứa điểm AI, nhận xét và dẫn chứng, giữ mã job, metadata liên kết và trạng thái `EXPIRED`. Hàng đợi không lưu bản sao của audio hoặc toàn bộ transcript. Xóa cứng lượt gốc xóa job theo khóa ngoại. [Migration 30](../csdl/30_ai_feedback_jobs.sql).

## Hạn mức và ngân sách

- Ngân sách tiền API đã duyệt cho đợt này là **0**. Kiểm thử hiện dùng phản hồi giả lập và không gửi dữ liệu người thật. Giới hạn tích lũy Gemini mặc định đều bằng 0. Giới hạn app không thay thế kiểm tra billing của project.
- Tài khoản có **5 lượt miễn phí mỗi tuần**, dùng chung Speaking/Writing và Giáo viên/AI khi luồng tương ứng mở. Gửi lại cùng job không trừ lượt. Worker dùng job hiện có để thử lại lỗi tạm thời.
- Mỗi đợt kiểm cloud cần xác nhận Free Tier và model của Gemini, Free plan và hạn mức của Groq, cùng quyền dùng dữ liệu. Biên trên đề xuất cho một lượt kiểm nội bộ là 24 lần gửi Gemini, 96.000 token giữ chỗ và 600 giây audio giữ chỗ. Với Groq đặt kế hoạch tối đa 12 lượt phiên âm và 10 phút audio cho đợt nhỏ này, theo dõi riêng ở console. Trần Groq là giới hạn vận hành của đợt kiểm. Ứng dụng hiện chưa đếm Groq toàn hệ thống. [Hạn mức Gemini](https://aistudio.google.com/docs/rate-limits) · [Hạn mức Groq](https://console.groq.com/docs/rate-limits).

## Cấu hình nhà cung cấp và theo dõi

1. Dùng PostgreSQL đã chạy migration 30–33. Cấu hình khóa và ngân sách Gemini cùng khóa Groq trên backend.
2. Chỉ xác nhận `GEMINI_FEEDBACK_FREE_TIER_CONFIRMED` và `AI_FEEDBACK_GROQ_FREE_TIER_CONFIRMED` sau khi kiểm tra gói tương ứng. Khởi động lại backend sau khi đổi cấu hình nhà cung cấp.
3. Theo dõi số job theo trạng thái, tỷ lệ lỗi và thiếu dẫn chứng, số request, token và giây audio Gemini. Với Groq đọc số request, giây audio và giới hạn từ console. Dùng số đo tổng hợp, không ghi nội dung bài, khóa hoặc URL tải tạm.

```sql
select status, count(*) from public.ai_feedback_jobs group by status order by status;
select reserved_requests, reserved_tokens, reserved_audio_seconds, reported_tokens
from public.ai_feedback_gemini_budget;
```

## Kiểm tra chất lượng điểm

- Speaking transcript cần nghiệm thu WER, mức hữu ích và sai lệch ở từ vựng/ngữ pháp. Luồng transcript luôn để trống điểm phát âm, độ trôi chảy và band toàn bài.
- Speaking audio hoặc Writing cần ít nhất 30 bài đối chứng độc lập có cặp band. MAE band ≤ 0,5 và ít nhất 80% cặp nằm trong ±0,5. Ghi độ phủ band, tỷ lệ lỗi/thiếu bằng chứng và sai lệch theo nhóm, rồi xét riêng độ ổn định và giá trị sử dụng. [Bộ tiêu chí Speaking IELTS](https://ielts.org/cdn/ielts-guides/ielts-speaking-band-descriptors.pdf) · [Backlog và ngưỡng dự án](backlog-cham-diem-speaking-writing-ai.md#các-quyết-định-trước-khi-mở-thử).

Đã đối chiếu rubric và ví dụ có nhận xét giám khảo công khai. Bộ mẫu đó có thể làm mốc theo đúng phạm vi nhãn công bố. Chưa có số đo độc lập đủ để kết luận về độ chính xác của band AI. [Đối chiếu rubric và bài mẫu](../PROGRESS/2026-12-06-tong-hop-cham-ai-speaking-writing.md#đối-chiếu-rubric-ielts-và-bài-mẫu-công-khai).
