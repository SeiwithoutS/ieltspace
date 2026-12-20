# IELTSpace – Đánh giá bộ sơ đồ lần 3

Đối chiếu 35 đặc tả với 37 góp ý, mã nguồn nhánh THuong tại 999fee2 và 70 hình hoạt động, tuần tự. Mức đánh giá áp dụng cho bộ hình trong báo cáo. Đây là nhận định chuyên môn khi tự rà soát, chưa có kết quả chấm của giảng viên hay kiểm thử trực tiếp trên môi trường triển khai.

## Kết quả tự đánh giá

| Tiêu chí | Tối đa | Lần 2 | Lần 3 | Căn cứ |
|---|---:|---:|---:|---|
| Khớp nghiệp vụ và quyền | 4 | 3,0 | 3,8 | Đã tách phạm vi luyện, lưu bài, sử dụng lượt, dữ liệu thống kê và điều kiện tải. Chưa kiểm thử trực tiếp môi trường triển khai. |
| Ký hiệu và ngữ nghĩa UML | 2,5 | 2,0 | 2,3 | Phân biệt tác nhân và thành phần, lời gọi và phản hồi, điều kiện và hợp luồng. Một số dịch vụ được gộp ở mức phân tích. |
| Độ chi tiết của kịch bản | 2 | 1,4 | 1,8 | Mô tả kết quả và nhánh quan trọng. Các biến thể như OAuth và một số lỗi mạng vẫn để ở đặc tả. |
| Bố cục, khả năng sửa và truy vết | 1,5 | 1,2 | 1,4 | Mỗi cặp có mã UC, tên, số hình và hai nguồn sửa được. Hình tổng quan có 35 ca nên cần phóng to khi đọc trên màn hình nhỏ. |
| **Tổng** | **10** | **7,6** | **9,3** | Đánh giá nội bộ theo bốn tiêu chí trên. |

## Đọc hình cùng đặc tả

- Hình 1.1 mô tả cấu trúc nội dung và Hình 3.1 mô tả kiến trúc. Đây là hai hình minh họa kỹ thuật. Hình 3.2 dùng biên hệ thống, tác nhân ngoài biên và liên kết từ UC23 tới UC24 bằng «include».
- Sơ đồ hoạt động biểu diễn bước xử lý, điều kiện trong ngoặc vuông, điểm hợp cho các nhánh loại trừ và điểm kết thúc. Các nhánh từ chối có thể kết thúc sớm. Không dùng thanh đồng bộ cho nhánh lựa chọn.
- Trong sơ đồ tuần tự, đường liền là thông điệp gọi, đường đứt ngang là phản hồi hoặc đường phân cách các toán hạng của khung. Khung alt phân biệt các trường hợp, opt mô tả phần có điều kiện và loop mô tả phần lặp. Các hình tập trung vào vai trò và dữ liệu trao đổi, không liệt kê mọi hàm trong mã.
- Tham chiếu [OMG UML 2.5.1](https://www.omg.org/spec/UML/2.5.1/), các chương 15, 17 và 18. Bản draw.io là bản dùng để trình bày ký hiệu. Các sơ đồ hoạt động và ca sử dụng trong Mermaid được biểu diễn gần đúng bằng flowchart. Việc kết xuất thành công không tự chứng minh tính đúng đắn của nghiệp vụ hay ký hiệu.

## Đối chiếu theo từng ca sử dụng

| Mã | Hình | Trọng tâm khi kiểm tra |
|---|---|---|
| UC01 | 3.3–3.4 | Xác thực email và mật khẩu, phân biệt hồ sơ hoạt động với hồ sơ thiếu hoặc khóa. |
| UC02 | 3.5–3.6 | Hủy thao tác đăng xuất, dọn dữ liệu cục bộ và xử lý lỗi thu hồi. |
| UC03 | 3.7–3.8 | Trang công khai vẫn có phần giới thiệu khi thiếu gợi ý. |
| UC04 | 3.9–3.10 | Tiếp nhận yêu cầu đăng ký và hướng dẫn kiểm tra email. |
| UC05 | 3.11–3.12 | Phiên bản bài công khai và âm thanh mẫu nếu có. |
| UC06 | 3.13–3.14 | Đổi tên, ảnh hoặc mật khẩu, xác thực bổ sung khi cần. |
| UC07 | 3.15–3.16 | Từng lượt theo kỹ năng, hết giờ và cách chốt bài. |
| UC08 | 3.17–3.18 | Lọc theo dạng, luyện theo phần, chấm tự động hoặc chuyển UC10. |
| UC09 | 3.19–3.20 | Kiểm tra chủ bài và trạng thái trước khi trả lời giải. |
| UC10 | 3.21–3.22 | Đồng bộ trước khi chốt, giữ hạn 30 ngày ban đầu khi gửi lặp. |
| UC11 | 3.23–3.24 | Ẩn nháp giáo viên và tách phản hồi AI. |
| UC12 | 3.25–3.26 | Gửi cả phiên khi kết thúc, xét số thẻ khác nhau. |
| UC13 | 3.27–3.28 | Trung bình theo kỹ năng với lượt Thi thật đủ phạm vi. |
| UC14 | 3.29–3.30 | Áp dụng tại trình duyệt và xử lý khi không lưu được tùy chọn. |
| UC15 | 3.31–3.32 | Hàng đợi thuộc giáo viên được giao bài. |
| UC16 | 3.33–3.34 | Nháp, công bố, điểm bắt buộc và thời hạn sau công bố. |
| UC17 | 3.35–3.36 | Lịch sử đã công bố của giáo viên, quyền xem nội dung còn hạn. |
| UC18 | 3.37–3.38 | Hàng đợi, mốc giao, trạng thái hủy và tải giáo viên. |
| UC19 | 3.39–3.40 | Kiểm tra quyền và TOTP cho thao tác quản trị có yêu cầu. |
| UC20 | 3.41–3.42 | Đăng phiên bản kỹ năng, giữ lịch sử của lượt cũ. |
| UC21 | 3.43–3.44 | Tách bản nháp và bản công bố bài mẫu. |
| UC22 | 3.45–3.46 | Phân biệt mục từ và trạng thái bộ từ. |
| UC23 | 3.47–3.48 | Hai nhánh nhập, xác nhận và kiểm tra lặp theo loại dữ liệu. |
| UC24 | 3.49–3.50 | Kiểm tra dữ liệu theo loại tệp trước khi ghi chính thức. |
| UC25 | 3.51–3.52 | Thống kê theo ngày, phân biệt phiếu hỗ trợ và yêu cầu chấm. |
| UC26 | 3.53–3.54 | Khôi phục qua email, TOTP nếu đã bật. |
| UC27 | 3.55–3.56 | Khách được mời đăng nhập, tài khoản mở trang theo vai trò. |
| UC28 | 3.57–3.58 | Tìm bộ và lọc mục từ trên trình duyệt. |
| UC29 | 3.59–3.60 | Bỏ yêu thích giữ ghi chú. |
| UC30 | 3.61–3.62 | Ghi chú trống thì xóa, tối đa 4.000 ký tự. |
| UC31 | 3.63–3.64 | Band tổng và số phiên học mỗi ngày. |
| UC32 | 3.65–3.66 | Đổi câu theo mốc 5 phút. |
| UC33 | 3.67–3.68 | DOCX từ trình duyệt và đường dẫn tạm từng bản ghi. |
| UC34 | 3.69–3.70 | Gửi AI ngay, xác nhận riêng với Giáo viên, hạn phân công 72 giờ. |
| UC35 | 3.71–3.72 | Đánh dấu đã đọc rồi xác định đích truy cập. |

## Kiểm tra bản giao

- Đã thay trực tiếp Hình 3.2 đến 3.72 trong [báo cáo Google Docs](https://docs.google.com/document/d/1Rf-u3M5t6wl-rKOueoI-YPOwa5Ly8p4X9l_bGTVtsD8/edit?tab=t.0). Đã kiểm tra thứ tự, khung ảnh và vị trí chú thích trên bản PDF 144 trang. Cả 71 hình mới đều đi cùng chú thích và không bị cắt.
- [Thư mục nguồn trên Drive](https://drive.google.com/drive/folders/1hBJONa3pBx8X07Pkqt1zmIRC2UUAnRVz) có bản draw.io, mã Mermaid tổng hợp và gói ZIP. Cả 81 trang draw.io và 81 khối Mermaid đều kết xuất được. Gói ZIP gồm hai tệp nguồn tổng hợp, 81 ảnh PNG và 81 tệp .mmd.
- Nội dung chữ giữ nguyên để tác giả duyệt. Ở UC08, tên trong hình là “Luyện tập theo phần thi”. Tiêu đề và chú thích Hình 3.17, 3.18 còn ghi “Luyện tập theo dạng câu hỏi”. Dạng câu hỏi là tiêu chí lọc, còn đơn vị luyện là Section, Passage, Task hoặc Part tùy kỹ năng.
- Đã ghi 9 bình luận đề xuất cho tên và chú thích UC08, mục 3.2.2, mô tả trong Bảng 3.5 và nội dung Chương 1. Có thể xem các ý kiến trong bảng bình luận của tài liệu. Chúng không tự thay đổi văn bản khi đánh dấu đã giải quyết.
