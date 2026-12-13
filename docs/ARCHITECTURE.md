# Kiến trúc IELTSpace

Trình duyệt chạy React 18 và Vite 5. Backend là một dịch vụ Node.js 20+ dùng Express 4, TypeScript, Zod và Prisma 6. Supabase cung cấp Auth, PostgreSQL và kho tệp theo thiết kế. Frontend có cả TS/TSX và JSX, Tailwind 3 chạy cùng CSS và kiểu viết ngay trong component.

## Bản đồ mã nguồn

| Vị trí | Trách nhiệm hiện tại hoặc dự kiến |
|---|---|
| `frontend/src/main.tsx`, `app/` | Khởi động ứng dụng, chọn trang, điều hướng theo phiên và vai trò. |
| `frontend/src/pages/`, `components/` | Màn hình theo nghiệp vụ và thành phần dùng lại. Trang Khách đọc nội dung công khai qua API. Hộp nhập đề kiểm tra XLSX trên trình duyệt rồi gửi nội dung và tệp kèm theo đến API quản lý. |
| `frontend/src/lib/` | Logic theo tính năng trong `auth/`, `attempts/`, `exams/`, `notifications/`, `samples/` và `vocabulary/`. Client HTTP và các tiện ích dùng chung nằm trong `shared/`. |
| `frontend/src/assets/`, `styles/` | Tài nguyên giao diện, gồm bảng màu tối ở `assets/theme/` và CSS dùng chung. |
| `backend/src/app.ts`, `routes.ts` | CORS, cookie, JSON, mount Auth và health, sau cùng xử lý 404/lỗi. |
| `backend/src/modules/auth/`, `middleware/`, `lib/` | Route xác thực, kiểm tra hồ sơ/quyền, kết nối Prisma và Supabase. |
| `backend/src/modules/`, `jobs/`, `integrations/storage/` | Module đang chạy: exams, attempts, grading, learner, notifications, samples, statistics, support, users, vocabulary. `imports`, `motivation`, `reports` còn là thư mục rỗng. |
| `backend/prisma/` | Schema đọc hồ sơ. Thư mục migrations là nơi quản lý SQL triển khai trong tương lai. |

## Luồng chạy

1. **Đăng nhập email.** Form gửi JSON đến Express. Supabase xác thực, backend tra hồ sơ hoạt động qua Prisma, trả access token và đặt cookie HttpOnly. Frontend giữ token trong bộ nhớ. Khi tải lại trang, frontend gửi cookie để khôi phục phiên.
2. **Google.** Backend bắt đầu PKCE, trình duyệt chuyển đến nhà cung cấp. Callback backend đổi code, kiểm tra hồ sơ và đặt cookie. Frontend nhận chuyển hướng rồi gọi refresh. [Chi tiết hợp đồng](API.md).
3. **Nạp đề.** Trình duyệt đọc XLSX và ghép tệp theo tên trong sheet Huong_dan. Module exams kiểm tra quyền quản lý, Test, kỹ năng, form và tệp rồi ghi nháp và biên nhận trong một giao dịch. Tệp đính kèm được ghi riêng vào Storage. Xem [hợp đồng nhập đề](API.md#nhập-xlsx-đề-thi-từ-chi-tiết-bộ-đề). Công khai đề là thao tác riêng.
4. **Nộp và lấy bài theo thiết kế.** Backend xác định người dùng, phiên bản và thời hạn. L/R chấm trên máy chủ. W/S lưu nội dung và metadata. Khi tải, kiểm tra sở hữu/phân công và hạn còn lại rồi cấp quyền tải tạm. Storage dùng cho tệp âm thanh, ảnh và tệp xuất.
5. **Xử lý nền theo thiết kế.** Cấp lượt tuần, xét phân công, hủy quá hạn, hoàn bonus, xóa nội dung hết hạn. Mỗi lần chạy lại kiểm tra trạng thái và khóa duy nhất. Thông báo dựa trên sự kiện đã ghi nhận. [Điều kiện giao dịch](BUSINESS_RULES.md).

## Ranh giới triển khai

Duy trì một backend chia module. Route/controller đọc đầu vào và trả HTTP. Service kiểm tra quyền theo bản ghi, áp dụng quy tắc và mở giao dịch. Lớp truy cập dữ liệu dùng Prisma/SQL. Auth hiện tập trung phần lớn xử lý ở auth.routes.ts. Vercel cho frontend tĩnh và Render cho backend là phương án triển khai. Cần kiểm thử redirect, HTTPS, CORS và cookie với tên miền thực. [Cấu hình Auth của dự án](PROGRESS/2026-11-07-trang-thai-du-an.md#cấu-hình-auth).

## Cấu trúc kết nối CSDL và Hiệu năng (Performance Architecture)

- **Supavisor Pooler & Direct URL**: 
  - Backend dùng `DATABASE_URL` cho kết nối qua Supavisor. Nếu chuỗi kết nối chưa đặt giới hạn, Prisma dùng một kết nối cho mỗi tiến trình và chờ lấy kết nối tối đa 20 giây. Các tham số `connection_limit` và `pool_timeout` đã đặt trong URL vẫn có hiệu lực. Transaction tương tác mặc định chờ lấy kết nối 20 giây. Thời gian chạy transaction giữ theo thiết lập hiện có.
  - Dùng URL do Supabase cấp cho chế độ đã chọn. URL mẫu dùng transaction mode qua cổng 6543 với `pgbouncer=true`. Với session mode qua cổng 5432, mỗi kết nối Prisma giữ một kết nối PostgreSQL. Khi tăng giới hạn hoặc số tiến trình, tính tổng kết nối theo sức chứa của pool Supabase.
  - `DIRECT_URL` trỏ vào PostgreSQL trực tiếp qua cổng 5432 cho Prisma CLI thực thi các câu lệnh DDL migration.
- **Xác thực JWT tại chỗ (Local JWKS)**:
  - Middleware `requireAuth` xác thực chữ ký JWT bằng public key từ endpoint JWKS của Supabase (`jose` quản lý cache khóa cục bộ), không gọi HTTP tới Supabase Auth qua mạng.
  - Hồ sơ người dùng được lưu tạm trong bộ nhớ RAM (`Map<authUserId, {user, expires}>`) với TTL 60 giây, giúp giảm thời gian xác thực từ 250–950ms xuống < 1.5ms mỗi request.
- **Ghi theo lô (Batch Writes)**:
  - Sinh UUID v4 trực tiếp tại ứng dụng Node.js và thực hiện chèn dữ liệu theo lô qua Prisma `createMany` (sections → groups → questions → options → answers), giảm từ hàng trăm truy vấn lặp xuống 5 câu lệnh SQL duy nhất.
- **Quan hệ nạp dữ liệu bằng JOIN (relationLoadStrategy: 'join')**:
  - Prisma 6 với `previewFeatures = ["relationJoins"]` nạp toàn bộ cây dữ liệu bộ đề và kỹ năng trong một câu truy vấn SQL JOIN đơn lẻ, loại bỏ việc nạp lồng nhiều câu lệnh rời rạc.
- **Khung giao diện quản trị đáp ứng (StaffLayout)**:
  - Khung chuẩn hóa `StaffLayout` quản lý thanh bên (Sidebar) co giãn theo breakpoint: mở rộng (≥ 1280px), thu gọn icon (1024–1279px), ngăn kéo phủ overlay khi thao tác nút ☰ (768–1023px) và dải cảnh báo thiết bị (< 768px).

## Luồng làm bài — cập nhật 14/11/2026

Các thư mục frontend/src/pages/attempts, pages/results và components/attempts đã chuyển sang TSX. AttemptSession nhận snapshot qua callback đã định kiểu trong types.ts. parseAttemptDraft kiểm tra nháp trên trình duyệt trước khi cấp initialState cho trang. Dữ liệu mẫu được tập trung trong data/attempt-samples.ts. DesktopOnly kiểm tra điều kiện hiển thị tại đầu vào bốn trang làm bài; Popup dùng native dialog và nhận trạng thái desktop qua context.

## Phân hệ từ vựng — thiết lập và kiến trúc ngày 16/11/2026

### Đường đi của dữ liệu hiện tại

Người quản lý tạo bộ → thêm từ hoặc nhập CSV/XLSX → tra ảnh và audio → xem trước → lưu nháp hoặc công bố. React giữ dữ liệu đang sửa trong state. Lớp dữ liệu ghi danh mục, nháp và bản công bố vào localStorage. Trang người học trên cùng trình duyệt đọc bản công bố; sao và ghi chú được lưu theo tài khoản. Đổi thiết bị hiện chưa đồng bộ được bộ từ.

| Thành phần | File chính và trách nhiệm |
|---|---|
| Danh mục và thông tin bộ | `frontend/src/pages/vocabulary/SetDirectory.tsx` tạo/sửa tên, bìa, mô tả, tìm và mở bộ. |
| Editor và import | `AdminVocabulary.tsx` điều phối tra media tự động, tìm lại theo lựa chọn, lưu và công bố. `frontend/src/lib/vocabulary/vocabulary-import.ts` đọc CSV/XLSX, giới hạn 5 MB và 500 từ. |
| Dữ liệu và thư viện | `frontend/src/data/vocabulary.ts` đọc/ghi bộ cục bộ. `Vocabulary.tsx` hiển thị bộ công khai. `components/vocabulary/WordCard.tsx` phát audio và sử dụng giọng hệ thống phù hợp khi thiếu bản ghi. |

### Nguồn ảnh và audio — sau cập nhật 16/11/2026

React gọi Express qua client xác thực để tra Free Dictionary + Merriam và Unsplash + Pixabay. Backend kiểm tra ADMIN, chuẩn hóa ứng viên, giới hạn request và cache. Dropdown cho chọn nguồn audio; bấm hình chọn ảnh từ máy. Media API đã viết và kiểm thử mô phỏng; key Merriam/Pixabay/Unsplash chưa cấu hình trong môi trường kiểm tra. Bộ từ vẫn lưu localStorage, chưa có API ghi PostgreSQL.

Chi tiết thiết lập key, luồng dữ liệu, file liên quan, cache, giới hạn và các bước tích hợp Supabase nằm trong [Kiến trúc và thiết lập từ vựng](KIEN_TRUC_TU_VUNG.md). Kế hoạch import ở [kế hoạch từ vựng](KE_HOACH_IMPORT_TU_VUNG.md); cấu hình CSDL ở [hướng dẫn Supabase](HUONG_DAN_SUPABASE_TU_VUNG.md).
