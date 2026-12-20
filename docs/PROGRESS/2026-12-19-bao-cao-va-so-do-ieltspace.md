# Tiến độ đối chiếu báo cáo và vẽ lại sơ đồ IELTSpace ngày 19/12/2026

## Phạm vi và trạng thái

Đối chiếu ba chương và tài liệu CSDL do nhóm cung cấp với nhánh THuong tại 999fee2. Đã tạo bản gộp để duyệt, giữ nguyên nguồn, chưa chấp nhận các đề xuất và không thay đổi mã ứng dụng, cấu hình triển khai hoặc dữ liệu nghiệp vụ.

## Công việc đã thực hiện

- Đối chiếu luồng Khách, Người học, Giáo viên và Quản lý. Phân biệt nộp bài, gửi giáo viên, chấm AI, hạn truy cập 30 ngày và lịch dọn tệp. Cập nhật năm lượt mỗi tuần, thời gian chờ 72 giờ, phiên bản kỹ năng, chuỗi điểm danh và cách tính điểm hồ sơ.
- Đề xuất bố cục 3.1 kiến trúc và xử lý nghiệp vụ, 3.2 đặc tả 35 UC, 3.3 thiết kế CSDL. Bổ sung chương 4, kết luận, hướng phát triển và nguồn tham khảo.
- Lập sơ đồ cấu trúc nội dung, kiến trúc, tác nhân, 35 cặp hoạt động và tuần tự, quan hệ dữ liệu và các nhóm bảng theo mẫu màu do nhóm gửi. Bản gộp có 78 hình nội dung được đề xuất.
- Tạo bản Google Docs riêng để duyệt. Chuyển 17 nhận xét từ Word, bổ sung lại một nhận xét cho Bảng 1.1 và đọc lại đủ 18. Không thay đổi quyền chia sẻ.

## Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Danh mục PostgreSQL | Supabase, chỉ đọc định nghĩa bảng, cột, khóa và chỉ mục | 58 bảng public, 496 cột, 58 khóa chính, 94 ràng buộc khóa ngoại gồm liên kết auth.users. Không lấy bản ghi người dùng. |
| npm run build tại từng gói | Windows, Node.js 26.13.1 | Hai gói build thành công. |
| node:test với các tệp *.test.mjs | Cục bộ, không dùng DB chung để chạy ca ghi | Frontend 219 đạt. Backend 141 đạt, 7 bỏ qua, 0 lỗi. Không cộng kết quả tích hợp đợt trước vào lần này. |
| Mermaid và draw.io | Mermaid 11, trình xem draw.io chạy trong Edge ngoại tuyến | 110 khối mã hợp lệ, trong đó một khối ER toàn lược đồ. Tệp draw.io gồm 109 trang có các hình và đường nối chỉnh được. Đã kiểm tham chiếu, kết xuất và kiểm tra gói ZIP. |
| DOCX | Microsoft Word và kiểm tra XML | 120 trang khi ẩn đánh dấu sửa, 56 bảng, 18 nhận xét. Kiểm tra neo nhận xét và liên kết nội bộ, sửa lỗi ngắt trang tại các đặc tả dài. |
| Google Docs | Đọc lại qua API | Có đề xuất thêm và xóa, 56 bảng, 78 hình đề xuất thêm và 73 hình đề xuất thay, giữ logo ở bìa. Kiểm tra đề mục chương 4 và tài liệu tham khảo. |

## Phần còn mở

- Một ca cần thông tin tài khoản thử và sáu ca cần PostgreSQL thử. Chưa chạy lại *.integration.mjs, nghiệm thu dịch vụ thật, đo tải đầu cuối, đánh giá chất lượng AI hoặc kiểm tra bản triển khai.
- Trong lần kiểm tra, PDF xuất trực tiếp từ Google Docs chỉ hiển thị nội dung trước đề xuất. Số trang sau duyệt trên Google Docs có thể khác bản Word. Không dùng bản xuất này để nộp.

## Bước tiếp theo

1. Duyệt bằng chế độ xem trước các đề xuất, ưu tiên các mục 3.1, UC07, UC13, UC19, UC32, UC34 và phần CSDL. Kiểm tra lại phân trang sau khi nhóm quyết định giữ hoặc bỏ thay đổi.

## Tài liệu và cách tái hiện

- [Bản Word có theo dõi thay đổi](../IELTSpace-19-12/IELTSpace-De-xuat.docx), [draw.io](../IELTSpace-19-12/IELTSpace.drawio), [mã Mermaid](../IELTSpace-19-12/IELTSpace-Mermaid.md) và [gói sơ đồ](../IELTSpace-19-12/IELTSpace-So-do.zip).
- [Quy tắc nghiệp vụ](../BUSINESS_RULES.md), [lược đồ và SQL](../csdl/README.md), [nhật ký hồi quy](2026-12-13-ra-soat-toan-du-an.md).
- Trong frontend, chạy `node --import ../backend/node_modules/tsx/dist/loader.mjs --test --test-concurrency=3 --test-reporter=tap tests/*.test.mjs`.
- Trong backend, build trước, đặt kết nối tiến trình thử tách khỏi dữ liệu thật và chạy `node --import ./node_modules/tsx/dist/loader.mjs --test --test-concurrency=2 --test-reporter=tap tests/*.test.mjs`. Khi không cấp TEST_DATABASE_URL và tài khoản kiểm thử, các ca cần môi trường đó sẽ bỏ qua.
