# IELTSpace · Phạm vi sản phẩm

IELTSpace là ứng dụng web cho người học IELTS tại Việt Nam. Người học chọn đề, làm bài và theo dõi kết quả từng kỹ năng. Listening và Reading cho phản hồi tự động. Với Writing và Speaking, người học có thể lưu hoặc tải bài ngay, rồi chủ động dùng lượt hỗ trợ để nhận nhận xét của giáo viên hoặc AI. Mỗi yêu cầu dùng một lượt trong hạn mức chung.

## Người dùng và phạm vi nghiệm thu

| Người dùng | Công việc thuộc MVP | Kết quả cần quan sát |
|---|---|---|
| Khách | Xem giới thiệu, bộ đề và từ vựng đã công khai, thư viện bài mẫu Writing/Speaking. Đăng ký, xác minh email, đăng nhập hoặc khôi phục tài khoản. | Khách xem được nội dung công khai. Hệ thống yêu cầu đăng nhập khi bắt đầu làm đề hoặc mở flashcard. |
| Người học | Quản lý hồ sơ, mục tiêu và giao diện. Chọn bài đầy đủ hoặc luyện theo nhóm câu, Task, Part. Tiếp tục lượt làm dở, nộp bài, xem lời giải và lịch sử. | Bài nộp gắn với đúng phiên bản đề. Kết quả ghi rõ phạm vi đánh giá. |
| Người học | Tra cứu từ, lưu yêu thích, ghi chú, ôn flashcard. Theo dõi phiên học, streak và thông điệp hằng ngày. | Mỗi người chỉ thấy ghi chú, mục tiêu và tiến độ của mình. |
| Người học | Lưu, tải bài viết/bản ghi âm, gửi yêu cầu chấm và xem thông báo trong hệ thống. | Xem được trạng thái, hạn nội dung, lượt đã dùng và kết quả sau công bố. |
| Giáo viên | Theo dõi hàng đợi cá nhân, lưu nháp chấm theo tiêu chí, công bố kết quả và xem lịch sử chấm. | Chỉ mở được bài mình được giao theo quyền kỹ năng. |
| Quản lý | Quản lý tài khoản, quyền và tải chấm. Quản lý bộ đề, phiên bản, bài mẫu, từ vựng, nhập XLSX, xem thống kê. | Lỗi nhập chỉ ra vị trí cần sửa. Ẩn bộ đề đã có lượt làm vẫn giữ lịch sử. |

## Ranh giới phát hành

MVP chạy trên web. Giao diện điều hướng bằng tiếng Việt, nội dung đề giữ tiếng Anh. Ứng dụng native, thương mại hóa, quản trị thang band/rubric qua UI và thông báo nghiệp vụ qua push/email nằm ngoài phạm vi. Email xác thực và khôi phục thuộc luồng tài khoản. Phần ngữ pháp ở Chương 1 chưa có ca sử dụng tương ứng ở Chương 3. Nhãn từ vựng đã được loại trong bản rà soát.

## Hiện trạng để lập kế hoạch

Tính đến 13/12/2026, backend Express và các màn hình đã nối API thật cho xác thực (email, Google, khôi phục, TOTP), hồ sơ, quản lý bộ đề và bốn editor, làm bài Listening/Reading/Writing/Speaking, lượt hỗ trợ và chấm Writing/Speaking, thông báo, mục tiêu và tiến độ học, từ vựng và flashcard, người dùng, thống kê, hỗ trợ và bài mẫu. Trang Khách đã đọc nội dung công khai. Nhập XLSX đề thi hỗ trợ bốn kỹ năng và có thể chọn kèm tệp theo [hợp đồng nhập đề](API.md#nhập-xlsx-đề-thi-từ-chi-tiết-bộ-đề). AI chấm Writing và hai tiêu chí Speaking từ bản chép lời gồm Từ vựng và Ngữ pháp. Giáo viên nghe bản ghi và tự quyết định điểm công bố. Tạo đề từ tài liệu bằng AI là phần mở rộng. Các luồng bằng dịch vụ thật (email xác minh, Google, chấm trọn chuỗi W/S) còn chờ nghiệm thu. Nghiệm thu tính năng cần chạy được từ UI qua API đến dữ liệu của đúng người dùng. Xem [các việc tiếp theo](TASKS.md), [quy tắc nghiệm thu nghiệp vụ](BUSINESS_RULES.md) và [căn cứ xác định phạm vi](DECISIONS.md).
