# Hướng dẫn triển khai IELTSpace ngày 19/12/2026

## Phạm vi và trạng thái

Bản demo đã được chủ dự án triển khai. Trong hướng dẫn bên dưới, thay `ten-web.vercel.app` bằng `ieltspace-omega.vercel.app` và `ten-api.onrender.com` bằng `ieltspace.onrender.com`. Lần kiểm tra sau khi triển khai không thay đổi cấu hình hoặc chạy migration.

## Công việc đã thực hiện

Đã kiểm tra nhánh GitHub, lệnh build, biến cấu hình, các đường dẫn đăng nhập và tác vụ nền. Nếu dùng chung Supabase với máy phát triển, backend mới có thể xử lý các yêu cầu chấm và thông báo đang chờ ngay khi khởi động. Dừng backend phát triển khi chuyển sang chạy bản demo chung. Nếu cần thử hoàn toàn độc lập, dùng database, khóa và kho tệp thử riêng.

### 1. Lấy địa chỉ web trên Vercel

1. Vào [Vercel](https://vercel.com/new), đăng nhập bằng GitHub, chọn kho IELTSpace và bấm Import. Kiểm tra nhánh Production là `main`.
2. Chọn Vite, Root Directory `frontend`, Install Command `npm ci --include=dev`, Build Command `npm run build`, Output Directory `dist`. Giữ [cấu hình chuyển hướng](../../frontend/vercel.json) cho đăng nhập và đặt lại mật khẩu.
3. Nếu chưa có URL Render, đặt tạm `VITE_API_URL=/api` để bản build đầu tiên không gọi localhost. Deploy để lấy tên miền Production ổn định. Chưa dùng bản này để đăng nhập. Sau bước 2 phải đổi URL và triển khai lại.

### 2. Tạo backend trên Render

Vào [Render](https://dashboard.render.com/), chọn New, Web Service, kết nối cùng kho GitHub. Chọn nhánh `main`, Root Directory `backend`, runtime Node, một instance. Chọn khu vực gần database. Có thể dùng Free khi demo. Đặt Health Check Path `/api/health`.

| Trường | Giá trị |
|---|---|
| Build Command | `npm ci --include=dev && npm run prisma:generate && npm run build` |
| Start Command | `npm start` |

Trong Environment, đặt các biến sau. Render tự cấp `PORT`. Nếu tên miền Render thực tế khác ví dụ, cập nhật callback sau khi dịch vụ được tạo.

```dotenv
NODE_ENV=production
NODE_VERSION=24.x
FRONTEND_ORIGIN=https://ten-web.vercel.app
AUTH_EMAIL_REDIRECT_URL=https://ten-web.vercel.app/login
AUTH_GOOGLE_CALLBACK_URL=https://ten-api.onrender.com/api/auth/google/callback
COOKIE_SAME_SITE=none
NOTIFICATION_WORKER_ENABLED=true
GRADING_WORKER_ENABLED=true
ATTEMPT_CLEANUP_WORKER_ENABLED=false
SAMPLE_MEDIA_CLEANUP_WORKER_ENABLED=false
VOCABULARY_IMAGE_CLEANUP_WORKER_ENABLED=false
```

Chép riêng các giá trị cần thiết từ `backend/.env` vào Render, theo [cấu hình backend](../../backend/src/config.ts). Giữ nguyên tên bucket có dữ liệu và không thêm dấu gạch chéo cuối `FRONTEND_ORIGIN`.

| Chức năng | Biến đưa vào Render |
|---|---|
| Database và Auth | `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| Đề, bài mẫu và tệp cũ | Giữ các biến `STORAGE_BUCKET_*` đang cấu hình |
| R2 | `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_AVATAR_BUCKET`, `R2_RECORDINGS_BUCKET`, `R2_VOCABULARY_BUCKET` |
| Chấm AI và phiên âm | `GEMINI_API_KEY` giữ danh sách phân cách bằng dấu phẩy, `GROQ_API_KEY`, `GROQ_API_KEY_PILOT` nếu có. Chép `GEMINI_FEEDBACK_FREE_TIER_CONFIRMED` và `AI_FEEDBACK_GROQ_FREE_TIER_CONFIRMED` theo gói đã xác nhận. Giữ các biến model nếu đang dùng. |
| Từ điển và ảnh | `MW_LEARNERS_KEY`, `MW_DICTIONARY_KEY`, `MW_DICTIONARY_PRODUCT`, `PIXABAY_API_KEY`, `UNSPLASH_ACCESS_KEY` nếu dùng |

Không đưa `TEST_*`, khóa bí mật hay file môi trường vào Git. Không đưa khóa backend lên frontend. Với database hiện có, giữ URL Session pooler cổng 5432. Không chạy `db push`, reset hoặc migrate từ schema Prisma rút gọn. Xem [quy tắc dự án](../RULES.md) và [các migration](../csdl/README.md).

Tạo dịch vụ, kiểm tra log build và mở `https://ten-api.onrender.com/api/health`. Kết quả mong đợi là `{"status":"ok","service":"ieltspace-backend"}`. Route này chỉ xác nhận Express đang chạy.

### 3. Nối frontend và xác thực

1. Vercel → Project → Settings → Environment Variables → Production. Đổi `VITE_API_URL=https://ten-api.onrender.com/api`. Vào Deployments và Redeploy bản Production. Xác nhận URL trong Network không còn trỏ đến máy phát triển.
2. Supabase → Authentication → URL Configuration. Đặt Site URL là `https://ten-web.vercel.app`. Thêm từng Redirect URL sau và giữ các URL localhost cần dùng khi phát triển.

```text
https://ten-web.vercel.app/login
https://ten-web.vercel.app/reset-password
https://ten-api.onrender.com/api/auth/google/callback
```

3. Nếu dùng Google, kiểm tra Authorized redirect URIs trong Google Cloud trùng URL do Supabase hiển thị ở Google provider, dạng `https://<project-ref>.supabase.co/auth/v1/callback`. Sau đó Supabase mới chuyển trình duyệt tới backend. Backend chuyển tiếp về `/auth/callback` trên web.
4. Nếu dùng email xác nhận hoặc đặt lại mật khẩu cho người ngoài nhóm dự án, kiểm tra SMTP riêng trong Supabase. Kiểm tra cả mẫu email tùy chỉnh nếu còn gắn cứng localhost.

## Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Sau khi triển khai lại | Vercel và Render | Trang chủ HTTP 200, bản JavaScript dùng `https://ieltspace.onrender.com/api`. Health trả 200. OPTIONS cho login và refresh trả 204 với đúng origin và cho phép cookie. |
| Đối chiếu dữ liệu | Supabase chính, chỉ đọc | Auth health trả 200. API trả đúng một bộ đề có mã khớp dữ liệu đã công bố trong PostgreSQL và bốn mục luyện Writing. Các phép kiểm tra này chưa chứng minh phiên cá nhân được giữ sau F5. |
| Google OAuth trước bản sửa | Vercel và Render | Edge hiển thị lỗi sau khi quay về trang đăng nhập. Bước bắt đầu trả HTTP 200 và đúng callback Render. Cookie PKCE vẫn là Lax trong khi cookie phiên được cấu hình None. Giao diện xóa mã lỗi khỏi URL sau khi đọc nên không xác định được mã của lần đăng nhập thật. |
| Google OAuth sau bản sửa | Backend, Edge trên hai site thử | Đổi [cookie PKCE](../../backend/src/lib/supabase-oauth.ts) sang None khi COOKIE_SAME_SITE=none. Giữ HttpOnly, Secure trên production, hạn 10 phút và phạm vi /api/auth/google. Với Supabase và người dùng giả, Lax dẫn tới invalid_oauth_callback. None trả 200 khi khôi phục phiên và tiếp tục trả 200 sau hai lần tải lại. |
| Hồi quy | Node.js | [Ca khác site](../../backend/tests/google-cookie.test.mjs) thất bại trước khi sửa và đạt sau sửa. Typecheck và build backend đạt. Bốn ca backend và năm ca liên kết xác thực frontend đạt. |
| Nhánh triển khai | GitHub, chỉ đọc | `main` tại `d054af3` đã chứa `320846b` của `THuong`. |
| Build và cấu hình | Mã nguồn | Đã đối chiếu [frontend](../../frontend/package.json), [backend](../../backend/package.json), [API](../../backend/src/routes.ts), [worker](../../backend/src/server.ts) và [cookie](../../backend/src/modules/auth/session-cookie.ts). Chưa build trên hosting. |
| Lưu bài và chấm | [Báo cáo 13/12](2026-12-13-ra-soat-toan-du-an.md) | Báo cáo ghi nhận migration 39–41 đã áp dụng. Chưa truy vấn lại DB trong lần hướng dẫn này. |

## Phần còn mở

- Bản sửa Google đang ở mã nguồn trên máy. Sau khi merge vào main, kiểm tra Render đã chạy đúng commit, đăng nhập Google từ đầu và F5 trên tên miền thật. Giữ callback `https://ieltspace.onrender.com/api/auth/google/callback` trong danh sách Redirect URLs của Supabase.

- [Render Free](https://render.com/docs/free) ngủ sau 15 phút không có truy cập đến. Khi dịch vụ ngủ, việc phân công, chấm AI, xử lý hết giờ và gửi thông báo có thể trễ. Chọn dịch vụ chạy liên tục khi sử dụng thường xuyên.
- Trên hai miền khác nhau, trình duyệt có thể [chặn cookie bên thứ ba](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies). Nếu F5 mất phiên, kiểm tra cookie và yêu cầu refresh. Nên dùng hai tên miền con HTTPS cùng miền gốc khi có tên miền riêng, đổi `COOKIE_SAME_SITE=lax` và cập nhật toàn bộ URL tương ứng.
- [Express sau proxy](https://expressjs.com/en/guide/behind-proxies/) cần nhận đúng IP khách để giới hạn theo IP hoạt động. Ứng dụng chưa cấu hình `trust proxy`. Kiểm tra trên hosting trước khi mở cho nhiều người, tránh tin mọi proxy.

## Bước tiếp theo

1. Dùng tài khoản thử để kiểm tra đăng nhập, tải lại trang, đăng xuất, khôi phục mật khẩu và đăng nhập Google. Thử với trình duyệt chặn cookie bên thứ ba.
2. Mở đề, nghe Listening, làm Reading, lưu Writing, ghi âm và nghe lại Speaking. Kiểm tra ảnh và âm thanh sau F5.
3. Dùng bài tự tạo để kiểm tra chấm AI, gửi giáo viên, phân công, lưu nháp và công bố. Xác nhận mỗi yêu cầu mới trừ đúng một lượt. Kiểm tra phiên âm, điểm và thông báo sau F5.

## Tài liệu và cách tái hiện

Xem [Vercel monorepo](https://vercel.com/docs/monorepos), [Render Web Service](https://render.com/docs/web-services), [Supabase pooler](https://supabase.com/docs/guides/database/connecting-to-postgres), [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls), [Google OAuth](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) và [SMTP](https://supabase.com/docs/guides/auth/auth-smtp).
