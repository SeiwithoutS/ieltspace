# Tiến độ gộp Hồ sơ và tiến độ học tập ngày 05/12/2026

## Phạm vi và trạng thái

Kế hoạch GP-01 đến GP-14 gộp `Profile`, `StudentHome` và tab tóm tắt của `PracticeHistory` thành trang "Hồ sơ và tiến độ học tập" của Người học. Trạng thái tại ngày ghi nhận: **đã viết mã và chạy kiểm tra tĩnh, test đơn vị**. Chưa build bản production, chưa thử trên trình duyệt, chưa triển khai. Mục dọn mã chết GP-12 đang chờ.

## Công việc đã thực hiện

- Backend: `GET /learner/study/dashboard` trả thêm `bandAverages` (`buildBandAverages`, `summarizeBands` trong `modules/learner/study-overview.ts`). Mỗi kỹ năng có bài Thi thật có `{ average, count, latest, previous }`, W/S chỉ tính bài đã công bố, không phụ thuộc `days`. `latestBands` còn giữ.
- Backend: `goalSchema` trong `study.routes.ts` cho phép bỏ khóa band kỹ năng (mặc định `null`), chỉ cần `overall` và `dailySessions`.
- Frontend `lib/learner/profile-metrics.ts` (làm tròn 0,5, Trung bình tổng, chênh lệch, thang biểu đồ, số ngày đạt mục tiêu, màu chip kỹ năng) và hàm cắt ảnh đại diện (`avatar-crop`).
- Frontend `components/profile/`: bảy thành phần `AvatarEditor`, `GoalCards`, `SkillAverages`, `HistoryPreview`, `ActivityPanel`, `AccountSidebar`, `CheckInCard`, kèm `profile-panels.css`.
- Ghép lại `pages/account/Profile.tsx` và đổi điều hướng (menu avatar, alias `StudentHome`, nút ở `PracticeHistory`, `home()` trả `StudentLanding` cho Người học).
- Tài liệu: `API.md` (`bandAverages`, goals bỏ khóa), `BUSINESS_RULES.md` (BR-PROFILE-001 đến 007), `DESIGN.md` (màu trang Hồ sơ và tiến độ).

## Kiểm tra và bằng chứng

| Kiểm tra | Môi trường | Kết quả ghi nhận |
|---|---|---|
| Backend `typecheck` | VM phát triển | 2 lỗi có sẵn ở `modules/users/staff-accounts.ts` do Prisma client chưa generate. Không có lỗi mới ghi nhận. |
| Backend test `learner-band-averages` | VM phát triển | 6/6 đạt. |
| Frontend `tsc` | VM phát triển | 0 lỗi. |
| Frontend test `profile-metrics` | VM phát triển | 8/8 đạt. |
| Frontend `vite build` | Chưa chạy | VM thiếu rollup native, cần chạy trên máy người dùng. |
| Thử trên trình duyệt | Chưa chạy | Chưa kiểm hover cột biểu đồ, kéo và thu phóng ảnh, tooltip, 375/768/1366px, chế độ tối. |

## Phần còn mở

- Chưa chạy `vite build`; chưa thử giao diện trên trình duyệt (các mục ở bảng trên).
- Chưa có dữ liệu thật để thử nút "Gửi yêu cầu chấm" trên bảng lịch sử.
- Mục Google Authenticator chỉ hiện cho Quản lý nên khối Bảo mật của học viên không có.
- `GET /learner/activity-calendar` còn ở backend nhưng chưa có màn hình dùng.
- GP-12 (dọn mã chết: `StudentHome.tsx`, `GoalProgress.tsx`, `ActivityCalendar.tsx`, `StudyGoals.tsx` cũ, CSS và `latestBands` không còn dùng) đang chờ.
- `docs/PLAN_GOP_HO_SO_TIEN_DO.md` chưa xóa; xóa sau khi người dùng kiểm tra.

## Bước tiếp theo

1. Chạy `npm run build` ở frontend và backend trên máy người dùng.
2. Thử tay theo danh sách ở mục Kiểm tra: hover và tooltip, đổi mục tiêu phiên thì vạch dịch ngay, đổi ảnh (kéo, thu phóng, ảnh quá lớn, sai định dạng), "Xem thêm" mở đúng `PracticeHistory`, menu avatar, chế độ tối, 375/768/1366px.
3. Sau khi đạt, làm GP-12 và cập nhật tệp này.

## Tài liệu và cách tái hiện

- [API.md](../API.md), [BUSINESS_RULES.md](../BUSINESS_RULES.md), [DESIGN.md](../DESIGN.md).
- Test: backend `learner-band-averages`; frontend `profile-metrics` trong `frontend/tests/`.

## Review và dọn mã (cuối ngày 05/12)
- Đã sửa theo review: reload không xóa dữ liệu sau khi lưu mục tiêu, đổi 7/30 ngày không gỡ biểu đồ, CSS chuyển vào profile-panels.css (pf-*), bandStatus làm tròn 1 chữ số, bỏ mục menu di động trùng, căn ảnh bằng phím mũi tên, trả focus sau Lưu/Hủy, "Chuỗi" khi 0 ngày.
- Đã xóa: StudentHome, GoalProgress, ActivityCalendar (+css), StudyGoals, learner-dashboard.css, pages/account/AvatarMenu.tsx. pages.ts giữ alias AvatarMenu trỏ Profile vì LearnerHeader còn dùng.
- Còn lại chưa xóa: getStudyGoals, getStudyActivityCalendar, LearnerActivityCalendar (không còn dùng).
- Kiểm: tsc 0 lỗi, profile-metrics 9/9, backend band-averages 6/6. Chưa chạy vite build, chưa xem trình duyệt (375/768/1366, tối, tooltip, kéo ảnh), chưa chạy SQL band_history trên DB thật.

## Onboarding mục tiêu (05/12)
- `components/profile/OnboardingGoals.tsx`, gắn ở StudentLanding: tài khoản chưa có mục tiêu (`/learner/progress` trả `goal: null`) được hỏi band tổng (mặc định 6,5) và số phiên/ngày (mặc định 1) sau khi đăng nhập. Lưu qua POST /learner/goals. "Để sau" hoặc Esc ghi `localStorage` theo user nên không hỏi lại; sửa sau ở Hồ sơ và tiến độ.
- Chưa kiểm trên trình duyệt thật.

## Điểm danh tự động và giữ đăng nhập 48 giờ (05/12)
- `components/learner/AutoCheckIn.tsx` gắn trong App cho vai trò LEARNER: khi tải tiến độ thấy hôm nay (giờ Việt Nam) chưa điểm danh thì gọi POST /learner/check-in. Hook tiến độ tự tải lại khi quay lại tab và khi sang ngày mới nên cũng điểm danh được cho tab mở qua nửa đêm. Điểm danh xong phát sự kiện để các khối khác (CheckInCard) tải lại. Nút điểm danh thủ công vẫn giữ làm dự phòng.
- `session-cookie.ts`: cookie refresh còn 48 giờ (trước 7 ngày), được đặt lại mỗi lần refresh nên quay lại trong 48 giờ thì phiên được giữ.
