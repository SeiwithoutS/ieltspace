# Hợp đồng HTTP hiện có

Base URL local là `http://localhost:3001/api`. Bảng dưới dùng đường dẫn tương đối với base này. Các route Auth đặt Cache-Control: no-store. Mọi POST Auth yêu cầu Origin khớp FRONTEND_ORIGIN. Trình duyệt gửi credentials để nhận/gửi cookie. Body có dữ liệu dùng JSON. [Router Auth](../backend/src/modules/auth/auth.routes.ts) và [middleware bảo vệ](../backend/src/middleware/auth.ts) là căn cứ.

| Method và đường dẫn | Người gọi và đầu vào | Thành công | Lỗi cần xử lý |
|---|---|---|---|
| GET /health | Công khai | 200, status=ok, service=ieltspace-backend | Lỗi kết nối dịch vụ |
| POST /auth/register | Công khai, email, password 8–128 ký tự, fullName sau trim 2–100 ký tự | 202 {message}, hướng dẫn kiểm tra email | 400, 429, lỗi đăng ký/dịch vụ |
| POST /auth/login | Công khai, email, password 1–128 ký tự | 200 {user,session}, đặt cookie | 401 LOGIN_FAILED, 403 EMAIL_NOT_VERIFIED hoặc hồ sơ, 429, 503 |
| POST /auth/resend-verification | Công khai, chỉ nhận {email}, tối đa 5 yêu cầu mỗi phút theo IP tại ứng dụng | 202 {message} trung tính sau khi gửi yêu cầu xác minh đăng ký qua Supabase Auth | 400 sai đầu vào hoặc gửi thất bại, 429, 503 |
| POST /auth/refresh | Cookie phiên hiện tại, không cần body | 200 {user,session}, thay cookie và đọc lại hồ sơ | 401 NO_SESSION/SESSION_EXPIRED, 403 hồ sơ, 503 |
| POST /auth/logout | Cookie phiên hiện tại, không cần body | 204, xóa cookie. Thiếu phiên cũng trả 204 | LOGOUT_FAILED hoặc lỗi dịch vụ |
| GET /auth/me | Authorization: Bearer accessToken | 200 {user} của chính phiên | 401 UNAUTHENTICATED/INVALID_TOKEN, 403 hồ sơ, 503 |
| POST /auth/forgot-password | Công khai, email | 202 {message} chung, tránh tiết lộ tài khoản | 400, 429, 503 |
| POST /auth/reset-password | `{ tokenHash, password, code? }`, mật khẩu mới 8–128 ký tự | 200 `{ message }`, xóa cookie. Với tài khoản có TOTP, website yêu cầu mã 6 số sau khi xác minh liên kết và giữ phiên khôi phục trong cookie HttpOnly tối đa 5 phút. | 400 INVALID_RECOVERY/RESET_FAILED, 403 AUTHENTICATOR_REQUIRED/AUTHENTICATOR_FAILED, 429, 503 |
| POST /auth/google | Công khai, không cần body | 200 {url}, frontend điều hướng đến URL OAuth | GOOGLE_LOGIN_START_FAILED, 429, 503 |
| GET /auth/google/callback | Trình duyệt quay về với code và cookie PKCE, hoặc lỗi provider | 303 tới frontend /auth/callback sau khi đặt cookie | Khi OAuth thất bại, chuyển hướng về /login với auth_error |

**Dữ liệu phiên.** user có id, auth_user_id, full_name, display_name, email, avatar_url, role, status và must_change_password. Cờ này dùng để nhắc nhân sự đổi mật khẩu tạm. session có accessToken, expiresAt, expiresIn và tokenType. Cookie ielts_refresh_token là HttpOnly, path=/api/auth, Secure ở production, SameSite theo cấu hình. Cookie có hạn 48 giờ kể từ lần làm mới gần nhất. Khi Auth đã xoay token nhưng DB tạm lỗi, máy chủ giữ cookie mới và trả 503, chưa trả phiên truy cập. Các API này xác định người dùng từ phiên. BR-AUTH-001 áp dụng khi kiểm tra hồ sơ.

**Lỗi.** HttpError trả {message,code}. Zod hoặc JSON hỏng trả 400 {message}. Bộ giới hạn tần suất đăng nhập có dạng {error:{code,message}}. 403 INVALID_ORIGIN khác với 403 PROFILE_NOT_FOUND/ACCOUNT_UNAVAILABLE. Frontend cần xử lý theo trạng thái HTTP và kiểu body thực tế.

### Hồ sơ cá nhân

Đọc hồ sơ bằng `GET /auth/me` hoặc dữ liệu phiên hiện có. Các route bên dưới dùng Bearer, kiểm tra tài khoản còn hoạt động và dùng được cho Người học, Giáo viên và Quản lý. Với thao tác ghi, `Origin` phải khớp `FRONTEND_ORIGIN`. `user.id` được xác định từ phiên.

| Method và đường dẫn | Đầu vào | Thành công và lỗi cần xử lý |
|---|---|---|
| PATCH /auth/me | `{ displayName }`, 2–100 ký tự sau trim | 200 `{ user }`. 400 tên hoặc trường không hợp lệ. |
| GET /auth/me/avatar-options | Không có | 200 `{ maxBytes }`. Giới hạn cố định 5 MiB. |
| PUT /auth/me/avatar | Body nhị phân JPG/PNG, giới hạn theo `avatar-options` | 200 `{ user }`. 413 quá dung lượng, 415 sai định dạng, 503 lỗi Storage. |
| GET /auth/me/avatar | Không có | 200 `{ url }`, `null` nếu chưa có ảnh của ứng dụng. URL ký hết hạn sau 5 phút. |
| DELETE /auth/me/avatar | Không có | 200 `{ user }`, đã gỡ ảnh. |
| GET /auth/me/password-options | Không có | 200 `{ google, canSendSetupEmail, authenticator }` lấy từ Auth. |
| POST /auth/me/password | `{ currentPassword, newPassword, code? }`, mật khẩu mới 8–128 ký tự. Tài khoản có TOTP cần mã 6 số. | 200 `{ message }`, xóa refresh cookie và yêu cầu đăng nhập lại. 400 nếu sai mật khẩu hiện tại, mật khẩu trùng hoặc mật khẩu mới bị từ chối. |
| POST /auth/me/password/setup | Không có | 202 `{ message }` khi Auth tiếp nhận yêu cầu gửi link đặt mật khẩu đến email đã xác minh của tài khoản có Google. 403 khi chưa đủ điều kiện. |
| GET /auth/me/authenticator | Quản lý đang hoạt động | 200 `{ enabled }`. |
| POST /auth/me/authenticator/enroll | Quản lý đang hoạt động, đã đổi mật khẩu tạm nếu có | 201 `{ factorId, qrCode }`. Mã QR là ảnh chỉ hiện trong lúc thiết lập. |
| POST /auth/me/authenticator/verify | `{ factorId, code }`, mã TOTP 6 số từ ứng dụng đã quét QR | 200 `{ user, session }` và cập nhật cookie phiên sau khi bật TOTP. |

Backend lưu mọi avatar mới vào bucket R2 riêng tư `R2_AVATAR_BUCKET`. Cần cấu hình đủ `R2_ENDPOINT`, `R2_ACCESS_KEY_ID` và `R2_SECRET_ACCESS_KEY` để upload. Khi R2 chưa được cấu hình hoặc ghi thất bại, upload trả `503 AVATAR_UPLOAD_FAILED` và hồ sơ giữ ảnh hiện tại. Giá trị `users.avatar_url` bắt đầu bằng `r2:` với ảnh trong R2. Khóa cũ không có tiền tố vẫn dùng `STORAGE_BUCKET_AVATARS` để đọc và dọn ảnh trong Supabase Storage.

Tài khoản Google dùng template khôi phục và trang `/reset-password` hiện có. Sau khi đổi mật khẩu, backend yêu cầu thu hồi refresh session toàn cục. Access token cũ có thể còn hiệu lực đến khi hết hạn theo D11.

### Mục tiêu và Flashcard người học

Yêu cầu Bearer, vai trò `LEARNER` và `Origin` hợp lệ đối với POST. Backend truy vấn theo chủ sở hữu từ phiên. Cần [migration 14](csdl/14_learner_study_history.sql) cho metadata và nguồn Flashcard `REVIEW`.

| Method và đường dẫn | Đầu vào | Thành công |
|---|---|---|
| GET /learner/goals | Không có | `{ current, history }`, lịch sử 20 bản có hiệu lực gần nhất. |
| POST /learner/goals | `{ overall, listening, reading, writing, speaking, dailySessions }`. Band nullable, từ 0 đến 9 theo bước 0,5. Có thể bỏ khóa `listening`, `reading`, `writing`, `speaking` (mặc định `null`), chỉ cần `overall` và `dailySessions`. `dailySessions` là số nguyên dương. Khi sửa một thẻ, gửi thêm `editedField` bằng `overall` hoặc `dailySessions`. Máy chủ giữ giá trị mới nhất của thẻ còn lại sau khi khóa dòng người học. Bỏ `editedField` để lưu cả hai giá trị. | `{ current, history }`. Tạo bản mới với `effectiveFrom` nếu nội dung thay đổi. |
| POST /learner/flashcards | `{ id, ownerId, title, source, cardIds, reviews, finishedAt, elapsedSeconds, reason }`. `id` là UUID ổn định. `source.type` là `SET` (có `setId`), `FAVORITES` hoặc `REVIEW`. Mỗi đánh giá là `{ wordId, remembered }`. `finishedAt` tính bằng ms Unix. `reason` nhận `completed`, `timeout`, `stopped`. `ownerId` phải trùng phiên đăng nhập để tránh gửi nhầm khi đổi tài khoản. | 201 `{ id }` khi tạo. 200 cùng `id` nếu phiên của người học đã lưu. 409 nếu mã đã thuộc tài khoản khác. |
| GET /learner/flashcards | `before` tùy chọn (UUID phiên cuối trang trước) | `{ items, nextCursor, stats? }`. Trang đầu trả số phiên, số từ khác nhau đã ôn và ID các từ chưa nhớ theo đánh giá gần nhất. Các trang sau trả danh sách phiên. |
| GET /learner/progress | Không có | `{ today, nextDayAt, goal, todaySessions, todayGoalSessions, currentStreak, longestStreak, checkedInToday, checkInDays, flashcards }`. `checkInDays` gồm bảy phần tử `{ date, checkedIn }` từ thứ Hai đến Chủ nhật. Ngày và thời điểm nửa đêm kế tiếp lấy theo giờ Việt Nam. `goal` có thể `null`. `todaySessions` đếm hoạt động học chung cho thẻ Mục tiêu hôm nay. `todayGoalSessions` dùng riêng trong khối Tiến độ so với mục tiêu học tập của Dashboard, đếm mỗi lượt Thi thật hoàn thành trọn kỹ năng hoặc trọn đề một lần. |
| GET /learner/dashboard | `days=7\|30`, mặc định 7 | `{ practice, flashcards, reviewedWords, days, skills, latestBands, bandAverages }`. Đếm lượt làm bài đã hoàn thành, phiên Flashcard đã lưu và số từ khác nhau đã ôn của người học. `days` gồm `{ date, practice, flashcards }` theo ngày Việt Nam, kể cả ngày chưa có hoạt động. `skills` đếm lượt hoàn thành theo kỹ năng. `latestBands` chứa `{ band, date }` theo kỹ năng khi một lượt Thi thật có band toàn kỹ năng trong khoảng chọn. `date` là ngày Việt Nam, theo lúc hoàn thành L/R hoặc công bố W/S. `bandAverages` có dạng `{ [LISTENING\|READING\|WRITING\|SPEAKING]: { average, count, latest, previous } }`, chỉ có khóa của kỹ năng đã có bài Thi thật có band (không có thì không trả khóa). `average` là trung bình band làm tròn 2 chữ số, `count` là số bài, `latest` là band bài Thi thật gần nhất, `previous` là band bài liền trước của cùng kỹ năng hoặc `null` khi mới có một bài. Chỉ tính lượt `REAL` đã hoàn thành đủ một kỹ năng của cùng đề (40 câu L/R, 2 Task W hoặc 3 Part S). W/S lấy một band toàn kỹ năng, ưu tiên điểm Giáo viên đã công bố rồi đến band AI đã hoàn tất. Trung bình không phụ thuộc `days`. Hồ sơ so `average` với band mục tiêu tổng. `latest` và `previous` được giữ để tương thích. `latestBands` còn giữ cho đến khi dọn mã (GP-12). |
| GET /learner/activity-calendar | `year` tùy chọn. Mặc định 365 ngày gần nhất gồm hôm nay. | `{ startDate, endDate, years, days }` theo giờ Việt Nam. `years` gồm năm hiện tại và các năm có hoạt động. `days` gồm `{ date, practice, flashcards }` cho những ngày có lượt thi/luyện hoàn thành hoặc Flashcard đủ điều kiện. Ngày hiện tại là giới hạn cuối khi xem năm đang diễn ra. Hiện chưa có màn hình nào dùng endpoint này (trang Hồ sơ và tiến độ lấy biểu đồ từ `dashboard`). |
| POST /learner/check-in | `{ ownerId }` khớp tài khoản người học trong phiên hiện tại. | Ghi một lượt điểm danh cho ngày Việt Nam hiện tại và trả cùng cấu trúc với `GET /learner/progress`. Gửi lại trong ngày trả tiến độ mới nhất và dùng lại lượt điểm danh của ngày đó. |
| GET /learner/results | `kind=all\|band\|practice\|recent`, tùy chọn `group=LR\|WS`, `skill`, `before` là ID kết quả cuối trang, `limit` 1–25 | `{ items, nextCursor }`. `band` và `accuracy` nullable theo phạm vi kết quả. Khi có `group` và `kind=all`, trả cả bài hoàn thành chưa có điểm. `kind=recent` dùng cho Bài làm gần đây và trả các lượt hoàn thành có điểm hoặc là Speaking, kể cả Speaking chưa có điểm. Bài luyện theo phần hoặc nhóm câu dùng tỷ lệ đúng đã lưu. Band Writing/Speaking toàn kỹ năng lấy từ điểm Giáo viên đã công bố, nếu chưa có thì lấy điểm AI đã hoàn tất, kể cả điểm được giữ khi hết hạn. `kind=all` trong lịch sử Hồ sơ hoặc `group=WS` trả cả band của một Task hoặc Part lẻ. Khi có `selected_scope.wsSections`, danh sách này xác định phần đã làm kể cả khi loại lượt là `FULL_SKILL`. Band phần của AI phải khớp số Task hoặc Part đã chọn. Điểm lẻ không vào `kind=band` hoặc trung bình toàn kỹ năng. Mỗi kết quả có thêm `bandSource` (`TEACHER\|AI\|null`) để ghi nhãn. Item WRITING/SPEAKING có thêm: `contentStatus` (`AVAILABLE\|HELD\|EXPIRED\|DELETED\|null`, `AVAILABLE` được tính là `EXPIRED` khi đến hạn), `contentExpiresAt` (ISO\|null), `grading` `{ status: WAITING_ASSIGNMENT\|ASSIGNED\|COMPLETED\|CANCELLED\|null, cancelReason, assignmentDeadlineAt }` lấy từ yêu cầu chấm mới nhất (null nếu chưa gửi chấm), `published` (đã công bố nhận xét), `recordingCount` (số bản ghi `UPLOADED`, chỉ Speaking), `attemptMode` (`REAL\|PRACTICE\|null`). `sections` là số thứ tự Task/Part đã chọn (từ 1) hoặc `null` cho lượt cũ. Item Listening/Reading không có các trường này. |

`POST /learner/flashcards` ghi một hoạt động hợp lệ trong cùng giao dịch với phiên và thẻ. Với nguồn `SET`, mọi `cardIds` phải còn thuộc bộ đã chọn tại lúc lưu. Nếu có từ ngoài bộ hoặc không tồn tại, API trả `400 UNKNOWN_FLASHCARD` và hoàn tác toàn bộ phiên. Gửi lại phiên đã lưu của cùng người học vẫn trả 200 theo ID phiên. Ngưỡng là số thẻ khác nhau theo cấu hình (mặc định 10), giảm xuống số thẻ đã chọn nếu tập nhỏ hơn. Tiến độ cộng thêm các lượt làm bài đã hoàn tất theo `attempts.id`, mỗi lượt một lần. Các phiên Flashcard đủ điều kiện đã lưu trước được bổ sung bằng [migration 15](csdl/15_learner_activity.sql). Chuỗi đăng nhập và kỷ lục đọc từ bảng điểm danh được tạo trong [migration 16](csdl/16_learner_checkins.sql).

### Lượt làm Speaking/Writing và bản ghi âm, văn bản (Người học)

Yêu cầu Bearer, vai trò `LEARNER`; POST/PUT/DELETE cần `Origin` hợp lệ. Mã trong `skill-attempts` là `skill_attempts.id`. Người không phải chủ lượt nhận 404 `ATTEMPT_NOT_FOUND`. Cần [migration 26](csdl/26_speaking_attempts.sql) và bucket Storage riêng tư. Mã nguồn: `backend/src/modules/attempts`.

| Method và đường dẫn | Đầu vào | Thành công | Lỗi cần xử lý |
|---|---|---|---|
| GET /learner/exam-skills/:examSkillId/speaking | `attempt` (UUID lượt Speaking, tùy chọn) | `{ examSkillId, title, durationMinutes, parts }`. `parts` luôn 3 phần tử theo thứ tự Part 1, 2, 3: `{ kind:'qs', questions:string[], instr? }` hoặc `{ kind:'cue', cue:{ prep, speak, text, topic? } }`. `prep`, `speak` tính bằng phút. Nếu có `attempt`, chủ lượt có thể đọc đúng phiên bản của lượt kể cả sau khi lưu trữ. Mở đề mới yêu cầu kỹ năng và bộ đề `PUBLISHED`. Phản hồi không kèm thông tin chấm. | 404 EXAM_SKILL_NOT_FOUND, ATTEMPT_NOT_FOUND |
| GET /learner/exam-skills/:examSkillId/writing | Không có | `{ examSkillId, title, form ('ACADEMIC'\|'GENERAL'\|null), durationMinutes, tasks }`. `tasks` luôn 2 phần tử: `{ taskKey:'task1'\|'task2', prompt, imageUrl (URL công khai hoặc null), minWords (cấu hình đề, mặc định 150/250), essayType?, topic? }`. Chỉ ô kỹ năng Writing `PUBLISHED` trong bộ `PUBLISHED`; không có thông tin chấm. Id của kỹ năng khác (Speaking...) trả 404. | 404 EXAM_SKILL_NOT_FOUND |
| POST /learner/skill-attempts | `{ clientAttemptId (uuid), examSkillId (Speaking hoặc Writing), mode: REAL hoặc PRACTICE, limitMinutes: 1..60 hoặc null, sections?: number[] }` | 201 `{ id, status, startedAt, deadlineAt }` (`deadlineAt` có thể `null`). Gọi lại cùng `clientAttemptId` của cùng người dùng trả 200 với bản cũ. `started_at` do máy chủ ghi; kỹ năng do máy chủ suy ra từ `examSkillId`. REAL: Speaking `deadlineAt = startedAt + 15 phút`, Writing `+ 60 phút`, bỏ qua `limitMinutes`. PRACTICE: `sections` ghi thứ tự Task/Part từ 1, bỏ trùng và kiểm với kỹ năng. Bỏ `sections` hoặc chọn REAL thì lưu cả kỹ năng. `limitMinutes=null` là không giới hạn, Speaking tối đa 30 phút, Writing tối đa 60. | 400 VALIDATION_ERROR hoặc INVALID_SECTION, 404 EXAM_SKILL_NOT_FOUND, 409 CLIENT_ATTEMPT_ID_CONFLICT (mã đã dùng cho đề khác hoặc cho lượt không phải Speaking/Writing) |
| GET /learner/skill-attempts/:id | Không có | `{ id, examSkillId, skill ('SPEAKING'\|'WRITING'), status, mode, startedAt, deadlineAt, completedAt, contentStatus, contentExpiresAt, sections, elapsedSeconds, recordings:[{ questionId, partIndex, status, durationMs, size, revision? }] }`, `status` của bản ghi là `PENDING` hoặc `UPLOADED`. `elapsedSeconds` chỉ có khi `COMPLETED`, ngược lại `null`. `HELD` trả hạn `null`. Lượt hết hạn vẫn trả metadata, không trả bản ghi hoặc số từ. Lượt Writing: `recordings` luôn `[]` và có thêm `tasks:[{ taskKey, wordCount, updatedAt }]` (không kèm nội dung; `[]` khi chưa lưu gì hoặc nội dung đã hết hạn). | 404 ATTEMPT_NOT_FOUND |
| GET /learner/skill-attempts/:id/writing | Không có | 200 `{ sections, tasks:[{ taskKey, text }] }` cho chủ lượt Writing đã hoàn thành. Chỉ trả Task có văn bản. Trình duyệt dùng phản hồi này để xem và tạo tệp .docx. | 404 ATTEMPT_NOT_FOUND, 409 ATTEMPT_NOT_COMPLETED, 410 CONTENT_EXPIRED |
| PUT /learner/skill-attempts/:id/writing/:taskKey | `{ text: string, tối đa 20.000 ký tự (có thể rỗng) }`, `taskKey` là `task1` hoặc `task2` | 200 `{ taskKey, wordCount, updatedAt }`. Lưu văn bản vào `submission_contents.text_content` (`question_key` = taskKey, `section_id` = Task tương ứng); ghi đè được nhiều lần, gọi lại cùng nội dung vẫn 200 (idempotent). Chỉ nhận khi `IN_PROGRESS` và chưa quá `deadline_at` + 120 giây; sau `COMPLETED` không sửa được (client phải PUT lần cuối trước khi gọi `complete`). Chỉ lượt Writing của chính người gọi; lượt Speaking hoặc của người khác trả 404. Nội dung bài viết không được ghi log. | 400 VALIDATION_ERROR, 404 ATTEMPT_NOT_FOUND, TASK_NOT_FOUND; 409 ATTEMPT_TIME_EXPIRED, ATTEMPT_NOT_ACTIVE; 410 CONTENT_EXPIRED |
| GET /learner/skill-attempts/:id/writing/:taskKey | Không có | 200 `{ taskKey, text, wordCount, updatedAt }` cho chủ lượt Writing (khôi phục bài dở hoặc xem lại). Chưa lưu gì cho Task đó thì `{ text:'', wordCount:0, updatedAt:null }`. Không đổi hạn nội dung. | 404 ATTEMPT_NOT_FOUND, TASK_NOT_FOUND; 410 CONTENT_EXPIRED (đến hạn 30 ngày hoặc đã dọn) |
| POST /learner/skill-attempts/:id/recordings | `{ questionId (p{partNumber}q{index}, Part 1..3, index bắt đầu từ 0 sau khi bỏ câu trống), partIndex 0..2 (Part 1 = 0), revision? (số nguyên dương nhận diện lần ghi), durationMs, mimeType (audio/*), size (1 byte đến 25 MB) }` | 200 `{ uploadUrl, path, alreadyUploaded }`. Backend đối chiếu khóa câu với Part được gửi và câu hiện diện trong bản đề gắn với lượt làm. Client PUT file lên `uploadUrl` (URL ký của Supabase, hiệu lực do Supabase quy định, hiện 2 giờ, không chỉnh được), rồi gọi `confirm`. Tạo hoặc cập nhật hàng `PENDING` ở `submission_contents`. REAL: câu đã `UPLOADED` thì 409; câu `PENDING` được cấp lại URL nhưng storage vẫn cấm ghi đè (tắt upsert). Hàng `PENDING` đã có thì giữ nguyên `path`, loại và dung lượng đã khai lần đầu (chỉ cấp lại URL, không xóa file cũ); `mimeType` khác loại đã khai (bỏ phần sau `;`) thì 409 RECORDING_MIME_MISMATCH. Nếu hàng `PENDING` đã có và file đã nằm trên storage đúng dung lượng thì trả `{ uploadUrl:null, path, alreadyUploaded:true }`: client bỏ PUT và gọi `confirm`. PRACTICE đang làm: ghi lại được. Mỗi `revision` dùng đường dẫn riêng, và khi gửi lại đúng lần ghi đã lên Storage có thể bỏ PUT. Sau `COMPLETED` PRACTICE cũng như REAL (chỉ tải nốt hàng `PENDING`, không ghi đè). Chỉ nhận khi `IN_PROGRESS` (đến `deadline_at` + 120 giây ân hạn) hoặc trong 15 phút sau `COMPLETED`; sau hoàn thành, mọi chế độ chỉ cho hàng đã đăng ký lúc đang làm. | 400 VALIDATION_ERROR, INVALID_PART, INVALID_QUESTION, QUESTION_PART_MISMATCH; 404; 409 RECORDING_ALREADY_EXISTS, ATTEMPT_TIME_EXPIRED, ATTEMPT_NOT_ACTIVE; 410 CONTENT_EXPIRED; 503 STORAGE_UNAVAILABLE |
| POST /learner/skill-attempts/:id/recordings/:questionId/confirm | Không có | 200 `{ status:'UPLOADED' }`. Kiểm file có trong storage và dung lượng khớp `size` đã khai. Gọi lại khi đã `UPLOADED` vẫn 200. Không phụ thuộc `deadline_at`, ân hạn hay cửa sổ 15 phút sau hoàn thành (file đã nằm trên storage); chỉ chặn khi nội dung đã hết hạn lưu. | 404 RECORDING_NOT_FOUND, 409 RECORDING_NOT_UPLOADED, 410 CONTENT_EXPIRED, 422 RECORDING_SIZE_MISMATCH |
| POST /learner/skill-attempts/:id/complete | `{ elapsedSeconds, reason?: SUBMITTED hoặc TIME_UP }` | 200 `{ status:'COMPLETED', completedAt, contentExpiresAt (= completedAt + 30 ngày), durationSeconds }`. Một transaction cập nhật `skill_attempts` và `attempts`. Máy chủ tự tính `durationSeconds` từ `started_at`, không vượt giới hạn của lượt; `elapsedSeconds` của client chỉ để tham chiếu (số >= 0, không giới hạn trên, máy chủ không dùng). Gọi lại trả đúng kết quả lần đầu. Không tự gửi chấm (BR-CONTENT-001). | 404, 409 ATTEMPT_NOT_ACTIVE (lượt đã hủy) |
| GET /learner/skill-attempts/:id/recordings/:questionId/url | Không có | 200 `{ url, expiresAt }`, URL tải ký tối đa 300 giây, chỉ cho bản ghi `UPLOADED`. Khi còn thời hạn, TTL được giới hạn theo số giây tròn còn lại và trả 410 nếu không còn đủ một giây để ký. Bài `HELD` dùng TTL 300 giây. Không đổi hạn nội dung. URL không được ghi log. | 404 RECORDING_NOT_FOUND, 410 CONTENT_EXPIRED (đến hạn 30 ngày hoặc đã dọn) |
| DELETE /learner/skill-attempts/:id | Không có | 204. Chỉ hủy lượt chưa `COMPLETED`. Lượt có audio chuyển `ABANDONED`, dọn tệp sau giao dịch và giữ đường dẫn đến khi xóa thành công. Lượt không có audio được xóa trực tiếp. Idempotent (lượt không tồn tại hoặc của người khác cũng 204, không làm gì). | 409 ATTEMPT_ALREADY_COMPLETED (lượt đã hoàn thành), 409 ATTEMPT_ALREADY_SUBMITTED (đã có yêu cầu chấm) |
| GET /learner/skill-attempts/:id/grading-request | Không có | `{ request }` của chủ bài, `null` khi chưa từng gửi. | 404 ATTEMPT_NOT_FOUND |
| POST /learner/skill-attempts/:id/grading-request | `{ retryOf?: uuid }`. Gửi lần đầu dùng `{}`. Gửi lại sau khi hủy dùng mã yêu cầu đã hủy đang hiện trên bài. | 201 khi tiếp nhận, 200 với yêu cầu đã có khi gọi lại. Tạo `WAITING_ASSIGNMENT`, trừ một lượt, giữ nội dung và đặt hạn 72 giờ trong cùng giao dịch. | 404 ATTEMPT_NOT_FOUND, 409 ATTEMPT_NOT_COMPLETED, RECORDINGS_PENDING, GRADING_CONTENT_MISSING, GRADING_ALREADY_GRADED, NO_GRADING_CREDIT, GRADING_REQUEST_CHANGED, 410 CONTENT_EXPIRED |

Bản ghi nằm ở bucket `STORAGE_BUCKET_RECORDINGS` (mặc định `speaking-recordings`), khóa `speaking/{userId}/{skillAttemptId}/{questionId}.{ext}`. Bản ghi Practice có `revision` dùng hậu tố `-{revision}` trước đuôi tệp. Tạo bucket thủ công trên Supabase Storage với **Public bucket tắt** (riêng tư), không cần policy cho người dùng cuối vì backend ký URL bằng service role. Đặt giới hạn dung lượng file của bucket tối thiểu 25 MB. Khi xóa tài khoản, backend chỉ dọn bản ghi dưới `speaking/{userId}/` trong bucket Supabase này. Đường dẫn ngoài thư mục của người dùng sẽ giữ tác vụ ở trạng thái chờ xử lý. Hàm dọn dẹp `cleanupAttemptContent` (`modules/attempts/attempts.service.ts`) đổi trạng thái DB trước (có điều kiện: lượt `COMPLETED` quá `content_expires_at` không có yêu cầu chấm `WAITING_ASSIGNMENT`/`ASSIGNED`, hoặc lượt `IN_PROGRESS` bị bỏ quá 48 giờ), rồi mới xóa file; xóa file lỗi thì `audio_path` của hàng `DELETED` còn nguyên và được thử lại ở lần chạy sau. Sau `npm run build`, gọi `npm run attempts:cleanup` (xem trước) hoặc `npm run attempts:cleanup -- --apply`. Đặt `ATTEMPT_CLEANUP_WORKER_ENABLED=true` để backend dọn khi khởi động và mỗi giờ. Mặc định worker tắt để có thể chủ động bật theo môi trường hoặc dùng cron bên ngoài. Khi đến hạn, API đọc/tải trả 410 dù job chưa chạy (BR-CONTENT-002). Với `HELD`, tạm ngưng xét hạn khi đọc/tải và dọn. Bên gửi chấm cần chuyển trạng thái trong cùng giao dịch, dùng hạn gốc khi hủy và hạn mới khi công bố. Job cũng đặt `text_content = NULL` và `recording_status = 'DELETED'` cho văn bản Writing hết hạn (cùng điều kiện, không xóa bài đang chờ chấm). Các endpoint bản ghi âm (`recordings`) chỉ dành cho lượt Speaking, `writing/:taskKey` chỉ cho lượt Writing; sai kỹ năng trả 404 `ATTEMPT_NOT_FOUND`. Writing dùng các cột sẵn có. Lượt W/S giữ `attempt_type=FULL_SKILL` để tính tiến độ và lưu phần đã chọn trong `attempts.selected_scope.wsSections`. Đọc/tải dùng `Cache-Control: no-store`.

### Phiên âm Speaking từ bản ghi đã lưu (thử nội bộ)

`POST /learner/skill-attempts/:id/recordings/:questionId/sample-transcript` là tuyến kiểm thử chỉ được đăng ký khi router nhận một lượt mẫu qua fixture kiểm thử. Service kiểm chủ sở hữu, Speaking, `PRACTICE`, `COMPLETED`, phạm vi, phiên bản đề và hạn lưu trước khi đọc audio.

Thân yêu cầu gồm `revision` lấy từ metadata bản ghi, hoặc `null` với bản ghi cũ có đối chiếu revision rỗng. Server lấy audio `UPLOADED` trong Storage riêng tư rồi phiên âm bằng Groq Whisper. API trả `skillAttemptId`, `examSkillId`, `questionId`, `part`, `revision`, `prompt`, `language`, `source: 'GROQ_WHISPER'`, `status` và `text`. Prompt hoặc cue card lấy từ bản đề gắn với lượt làm. Nếu Groq không trả từ dùng được thì `status: 'UNAVAILABLE'`, `text: null`.

Lượt ngoài danh sách mẫu hoặc không thuộc người gọi trả `404`. Lượt chưa hoàn thành, bản ghi còn chờ upload hoặc revision đã đổi trả `409`. Hết hạn lưu trả `410`. Audio sai định dạng hoặc sai dung lượng trả `422`. Lỗi hạn mức và lỗi dịch vụ được ánh xạ thành `429`/`502`/`503`. Phản hồi dùng `Cache-Control: no-store`. API chỉ trả dữ liệu phiên âm, không tạo yêu cầu chấm và không ghi transcript vào bài.

### Nhận xét Speaking theo Part từ transcript (thử nội bộ)

`POST /learner/skill-attempts/:id/speaking-parts/:partNumber/sample-feedback` nhận `{}`. Dùng cùng giới hạn lượt mẫu, quyền truy cập và điều kiện nội dung như API phiên âm ở trên. `partNumber` là `1`, `2` hoặc `3` thuộc phạm vi lượt luyện. Backend dùng Groq cho bản ghi đã lưu. Gemini chỉ nhận số Part, câu hỏi và transcript của các câu có văn bản.

Phản hồi `200` gồm `schemaVersion`, `mode: 'SPEAKING_TRANSCRIPT'`, `skillAttemptId`, `examSkillId`, `scope`, `status`, `warnings`, `coverage`, `group`, `overallBand` và `versions`. `coverage` cho biết số câu được chép trên tổng số câu, số từ và nguồn của từng bản ghi. `group`, nếu có, chứa `sectionNumber`, `band: null` và bốn `criteria` theo hợp đồng v1. Backend kiểm trích dẫn `TRANSCRIPT_QUOTE` xuất hiện trong chính transcript của `questionId`. `FLUENCY_COHERENCE` có nhận xét về mạch ý và điểm `null`. `PRONUNCIATION` và `overallBand` cũng có điểm `null`.

`COMPLETED` nghĩa là có cả hai điểm tham khảo từ vựng và ngữ pháp. Thiếu transcript của một câu, mẫu dưới 30 từ hoặc AI thiếu bằng chứng cho điểm thì trả `INSUFFICIENT_EVIDENCE`. Ngưỡng 30 từ dành cho thử nghiệm nội bộ. Nếu còn câu có transcript, kết quả có thể kèm nhận xét. Nếu toàn bộ transcript rỗng, `group` và `versions` là `null`, Gemini không được gọi. API trả trực tiếp, không tạo job, không lưu vào lịch sử, không trừ lượt chấm. [Cấu hình và lỗi Gemini](#khóa-và-model-gemini) · [Kết quả thử AI-S-03](PROGRESS/2026-12-06-tong-hop-cham-ai-speaking-writing.md#2026-12-06-ai-s-03-phan-hoi-tu-transcript).


### Nhận xét phát âm và độ trôi chảy theo bản ghi (thử nội bộ)

`POST /learner/skill-attempts/:id/recordings/:questionId/sample-audio-feedback` nhận `{ revision }`, dùng cùng danh sách lượt mẫu và kiểm tra quyền như `sample-transcript`. Backend mở đúng bản ghi đã xác nhận, giới hạn 3 phút và 8 MB cho thử nghiệm. Groq Whisper nhận audio và trả transcript có mốc theo từ. Gemini nhận cùng audio, câu hỏi, transcript và các đoạn nghe được backend dựng từ mốc Groq. Gemini chọn ID đoạn, backend kiểm và trả `AUDIO_RANGE` theo mili giây trong clip. Khoảng ngắt ước tính chỉ nằm giữa các từ được nhận dạng trong cùng clip. `overallBand` luôn là `null`.

API trả nhận xét trong `pronunciation` và `fluency`. Khi một tiêu chí thiếu căn cứ, trường tương ứng là `null` và trạng thái là `INSUFFICIENT_EVIDENCE`. Bản ghi không có lời nói hoặc mốc dùng được sẽ dừng ở bước Groq. `metrics` ghi số yêu cầu, độ trễ và token để đo thử. API không lưu nhận xét hoặc trừ lượt chấm. Mốc nghe là ước tính để người thử đối chiếu, chưa dùng để tính điểm.

`GET /learner/skill-attempts/:id/recordings/:questionId/sample-audio-feedback/audio?revision=2` cấp `{ questionId, revision, url }` cho chủ lượt mẫu do fixture kiểm thử chỉ định. Bản ghi cũ dùng `revision=null`. Lượt ngoài phạm vi trả `404`, revision đã đổi hoặc bản ghi chưa tải xong trả `409`, hết hạn trả `410`. URL ký tối đa 60 giây và không lưu vào kết quả. [Kiểm tra nhận xét audio trên Edge](PROGRESS/2026-12-06-tong-hop-cham-ai-speaking-writing.md#2026-12-06-ai-s-05-nhan-xet-giong-noi-speaking).

### Chấm Speaking theo rubric từ audio và transcript (thử nội bộ)

`POST /learner/skill-attempts/:id/sample-speaking-rubric` nhận `{}` để chấm toàn bài hoặc `{ part: 1 | 2 | 3 }` để chấm riêng một Part. Dùng cùng điều kiện sở hữu, lượt mẫu, phiên bản đề, bản ghi đã xác nhận và hạn lưu như API audio. Một lần thử tối đa 24 clip, 8 MB và 8 phút trên phạm vi được chọn. Mỗi clip tối đa 3 phút.

Phản hồi có `coverage` của từng Part, `criteria` của bốn tiêu chí, `overallBand`, `sectionBand`, `status`, `rubricVersion` và `model`. Mỗi mục `criteria` có điểm hoặc `null`, lý do thiếu điểm, nhận xét nếu có căn cứ và các mốc `AUDIO_RANGE` mang đúng `questionId` và `revision`. Mở mốc nghe bằng API audio ngay phía trên.

`overallBand` chỉ có khi cả ba Part đủ bản ghi và transcript theo đề, đồng thời cả bốn tiêu chí có điểm với dẫn chứng từ từng Part. Ngưỡng riêng của bản thử là 30, 50 và 30 từ có mốc lần lượt ở Part 1, 2 và 3. Backend chấm một bộ tiêu chí trên cả bài, lấy trung bình ngang trọng số và làm tròn đến 0,5 theo quy ước IELTSpace. Ví dụ `6, 7, 6, 6` thành `6.5`. Với yêu cầu riêng một Part, band nếu đủ dữ liệu nằm ở `sectionBand`. Khi thiếu bằng chứng, trả `INSUFFICIENT_EVIDENCE` và giữ phần nhận xét còn căn cứ. Kết quả tạm thời, chưa ghi vào lịch sử hoặc trừ lượt chấm. [Kiểm tra rubric trên Edge](PROGRESS/2026-12-06-tong-hop-cham-ai-speaking-writing.md#2026-12-06-ai-s-06-rubric-speaking).

<a id="lưu-yêu-cầu-và-kết-quả-chấm-ai-ws-thử-nội-bộ"></a>

### Lưu yêu cầu và kết quả chấm AI W/S

`POST /learner/skill-attempts/:id/ai-feedback` nhận `{}` hoặc `{ mode }`. Mặc định Writing dùng `WRITING_TEXT`, Speaking dùng `SPEAKING_TRANSCRIPT`. Với Speaking, một yêu cầu chấm dùng một lượt. Groq Whisper phiên âm từng bản ghi. Gemini chỉ nhận văn bản gồm số Part, cờ cho phép chấm, câu hỏi và bản chép lời. Khi đủ dẫn chứng, mỗi Part có điểm Từ vựng và Ngữ pháp, kèm nhận xét về mạch ý. Điểm Trôi chảy và mạch lạc, Phát âm, band Part và band toàn bài đều là `null`. Job mới không có `result.speaking`. `SPEAKING_AUDIO`/`SPEAKING_AZURE` chỉ còn để đọc kết quả cũ. Máy chủ lấy kỹ năng, phiên bản đề, quy tắc chấm nếu có và phạm vi từ lượt đã lưu. Phải là lượt Luyện tập hoàn thành, nội dung còn hạn và có ít nhất một phần đã lưu để gửi. Bản ghi chờ upload cần hoàn tất trước.

Lần đầu gửi một chế độ được hỗ trợ trả `201` với `QUEUED`. Gửi lại cùng chế độ trả `200` với job hiện có. `GET` nhận `?mode=...` để đọc đúng job, gồm kết quả cũ theo chế độ `SPEAKING_AUDIO` và `SPEAKING_AZURE`. Mặc định dùng cùng quy tắc chọn chế độ với `POST`. Tạo job mới cho hai chế độ bản ghi âm trả `409 AI_FEEDBACK_MODE_RETIRED` trước khi tính lượt. `GET` trả `NOT_REQUESTED` khi chế độ chưa có job và `EXPIRED` khi job đã hết hạn. Với `EXPIRED`, chủ bài nhận metadata và có thể có `retainedScores` gồm `overallBand` và `groups` theo Task hoặc Part với `sectionNumber`, `band` và `criteria` chỉ chứa `code`, `score`. Khi không có điểm để giữ, trường này được bỏ qua. Trường tùy chọn `retainedFeedback` giữ `overallBand`, `summary`, `groups` và `nextSteps`, gồm nhận xét từng câu nếu có, điểm, lý do thiếu điểm, nhận xét theo tiêu chí và dẫn chứng `WRITING_QUOTE` hoặc `TRANSCRIPT_QUOTE`. Bài chưa đủ căn cứ cho điểm vẫn có thể có nhận xét. API bỏ toàn văn bài làm, bản chép lời, liên kết tệp và mốc nghe. Dữ liệu cũ đã dọn chỉ còn điểm vẫn đọc được. Cả hai dùng [hợp đồng v1](intent/hop-dong-phan-hoi-ai-ws-v1.md). Phản hồi không được lưu cache.

Lượt của tài khoản khác hoặc ngoài phạm vi Luyện tập trả `404`. Sai chế độ kỹ năng trả `400 AI_FEEDBACK_MODE_INVALID`. Bài chưa hoàn thành, đang chờ bản ghi, thiếu nội dung hoặc không xác định được phạm vi trả `409`. Gửi bài hết hạn trả `410`. Kết quả và trạng thái do backend ghi theo revision của job. Điểm AI được lưu riêng với điểm giáo viên, lượt hỗ trợ và thống kê.

Áp dụng các migration [30](csdl/30_ai_feedback_jobs.sql), [31](csdl/31_ai_feedback_worker.sql), [32](csdl/32_ai_feedback_gemini_budget.sql), [33](csdl/33_weekly_grading_credits.sql), [34](csdl/34_ai_feedback_previous_transcript.sql), [35](csdl/35_ai_feedback_jobs_by_mode.sql), [36](csdl/36_ai_feedback_speaking_transcript.sql), [37](csdl/37_ai_feedback_repeat_transcription.sql) và [38](csdl/38_ai_feedback_retained_band.sql). Backend khởi động worker xử lý phiên âm, chấm bản chép lời và chấm Writing.

Tạo job dùng một lượt trong quỹ chung với Giáo viên. Thiếu cấu hình nhà cung cấp bị chặn trước khi tạo job và trừ lượt. Hết lượt trả `409 NO_GRADING_CREDIT`. Gửi lại cùng chế độ dùng lại job hiện có và không trừ lại.

Writing và Speaking cần quy tắc chấm đã gắn. API từ chối bài thiếu rubric trước khi dùng lượt. Trong job bản chép lời, Groq Whisper phiên âm từ bản ghi đã lưu. Backend lưu bản chép lời trước khi Gemini nhận văn bản để chấm từ vựng, ngữ pháp và nhận xét mạch ý. Giáo viên nghe bản ghi và quyết định điểm cả bốn tiêu chí trên phiếu chấm. Có thể đặt `GROQ_API_KEY_PILOT` hoặc dùng `GROQ_API_KEY`. `AI_FEEDBACK_GROQ_FREE_TIER_CONFIRMED=true` xác nhận gói Groq.

Writing dùng Gemini với `writing-task-v4` và quy tắc riêng cho Academic Task 1, General Task 1 và Task 2. Prompt yêu cầu bốn tiêu chí độc lập, nhận xét theo bài nộp gốc, trích dẫn nguyên văn và đánh dấu rõ ví dụ chỉnh sửa. Backend đối chiếu dẫn chứng với đúng Task. Tiêu chí có dẫn chứng không hợp lệ sẽ để trống điểm và thay nhận xét bằng lý do. Tiêu chí còn căn cứ vẫn được lưu. JSON sai hợp đồng, kể cả thêm band do model tự tính, bị từ chối. Backend tính band từ điểm tiêu chí, với trọng số Task 1 và Task 2 là 1:2. [Rubric IELTS Writing](https://ielts.org/cdn/ielts-downloadable-assets/ielts-guidance-and-support/ielts-guides/ielts-writing-band-descriptors.pdf).

Kết quả Azure đã lưu có `AccuracyScore` và `FluencyScore` thang 100 cùng mốc nghe lại. Worker hiện kết thúc các job bản ghi âm cũ còn chờ khi đến lượt xử lý, không gửi bản ghi sang dịch vụ chấm audio.

Mỗi Task Writing có bốn tiêu chí và trích dẫn đã đối chiếu với nguyên văn. Task 1 Academic thiếu ảnh giữ Task Achievement trống. Bài thiếu Task hoặc thiếu điểm tiêu chí giữ band toàn bài trống. Với bài đủ bằng chứng, backend dùng điểm thô của từng Task theo trọng số 1:2 rồi làm tròn một lần theo quy tắc đã gắn. Kết quả Writing có thể kèm `writing.form`, `examVersion`, `latencyMs` và `totalTokens` phục vụ kiểm thử. [Cách tính điểm Writing](https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-writing).

`prepareWritingInput` đọc form, số phiên bản, đề và nguyên văn theo Task của `exam_skill_id` đã lưu cho chủ lượt Luyện tập đã hoàn thành và còn hạn. Bài cũ dùng phạm vi từ section đã lưu hoặc từ các Task có văn bản hợp lệ nếu thiếu thông tin phạm vi. Với Task 1 Academic, hàm đọc ảnh JPG, PNG hoặc WebP từ bucket đề thi. Dữ liệu thiếu có mã `MISSING_RESPONSE`, `MISSING_PROMPT` hoặc `MISSING_TASK_IMAGE`. Backend giữ đầu vào trong bộ nhớ trong lúc xử lý và không trả về qua API trạng thái job. [Kiểm thử đầu vào Writing](PROGRESS/2026-12-06-tong-hop-cham-ai-speaking-writing.md#2026-12-06-ai-w-01-dau-vao-writing).

Worker giới hạn tối đa ba lần nhận một job. Mỗi lần xử lý `SPEAKING_TRANSCRIPT` có tối đa sáu phút cho nhiều bản ghi và nhiều Part. Chấm Writing và phiên âm lại có tối đa hai phút. Lỗi tạm thời thử lại sau 15 và 30 giây. Với lỗi hạn mức có thể thử lại, lịch chạy tiếp cách ít nhất 60 và 120 giây hoặc theo `retryAt` muộn hơn. Worker có thể phục hồi job sau khi hết lease, dài hơn thời gian xử lý 30 giây. Khi bài hết hạn, API của chủ bài trả điểm và phản hồi đã lọc theo quy tắc trên, kể cả khi chưa chạy dọn. Việc dọn chi tiết tự động theo hạn phụ thuộc lịch dọn bài. Khi tài khoản hoặc bài đã bị xóa, worker vẫn dọn chi tiết của job. [Kiểm tra worker](PROGRESS/2026-12-06-tong-hop-cham-ai-speaking-writing.md#2026-12-06-ai-ws-03-worker-cham-ai).

### Khóa và model Gemini

Đặt `GEMINI_API_KEY=key1,key2,key3` trong `backend/.env` theo thứ tự ưu tiên. Backend bỏ khoảng trắng, giá trị trống và khóa trùng. Đặt `GEMINI_FEEDBACK_FREE_TIER_CONFIRMED=true` cho các project đã xác nhận Free Tier rồi khởi động lại backend. Gemini tính quota theo project. Với danh sách đơn giản, app ghi thời gian chờ theo dấu băm của khóa và model vì danh sách không có ID project. Cấu hình cũ `GEMINI_FEEDBACK_PROJECT_KEYS` vẫn hỗ trợ khai báo nhóm khóa cùng project. [Ví dụ biến môi trường](../backend/.env.example) · [Hạn mức Gemini](https://aistudio.google.com/docs/rate-limits).

Backend gọi `generateContent` trực tiếp. Các biến `GEMINI_FEEDBACK_MAX_*` đã ngừng dùng. Lượt hỗ trợ của học viên tiếp tục tính một lượt cho yêu cầu chấm. Model mặc định lần lượt là `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, `gemini-3.6-flash`, `gemini-3.8-flash` và `gemini-2.5-flash-lite`. Có thể đặt `GEMINI_WRITING_FEEDBACK_MODEL` hoặc `GEMINI_SPEAKING_FEEDBACK_MODEL` để ưu tiên model trước danh sách mặc định. Quyền truy cập 2.5 Flash-Lite phụ thuộc project. Kết quả ghi model thực sự đã trả phản hồi. [Danh mục model Gemini](https://aistudio.google.com/docs/models).

Lỗi khóa, thiếu quyền và hết quota chuyển sang khóa hoặc model kế tiếp. HTTP 402 và 429 lưu thời gian chờ theo `Retry-After` và `RetryInfo`. Với quota ngày, mốc chờ ít nhất đến nửa đêm giờ Pacific. Khi các lựa chọn khả dụng đều chạm quota, API trực tiếp trả `429 FEEDBACK_QUOTA_EXHAUSTED` và job trả `FAILED` với lý do `QUOTA_LIMIT`. Học viên thấy hộp thoại hướng dẫn gửi giáo viên. Khi gặp HTTP 408 hoặc 5xx, backend có thể thử thêm một khóa trước khi chuyển model. Lỗi kết nối hoặc quá 15 giây cho một lần gọi sẽ chuyển model. Mỗi bước nhận xét văn bản có tối đa 55 giây cho toàn bộ chuỗi gọi. Worker lên lịch thử lại nếu dịch vụ vẫn lỗi tạm thời. Lỗi định dạng yêu cầu kết thúc job. [Hướng dẫn xử lý lỗi Gemini](https://aistudio.google.com/docs/troubleshooting#retry-strategy).

Trên trang `/#ResultWS?attempt=<UUID>`, **Chấm bằng AI** gửi job tương ứng với kỹ năng. **Gửi Giáo viên chấm** mở hộp thoại xác nhận. Chọn **Gửi yêu cầu** gọi `POST /learner/skill-attempts/:id/grading-request` cho đúng bài. Yêu cầu giáo viên được chấp nhận dùng một lượt riêng, kể cả khi đã có điểm AI. Khi tab ẩn, màn hình tạm dừng kiểm tra tự động và đọc lại khi quay lại. Nút **Kiểm tra lại** đọc trạng thái hiện tại.

Với Part có nhiều câu đã phiên âm, `result.groups[].questionComments` chứa từng cặp `{ questionId, comment }` theo thứ tự câu. Gemini chọn mã đoạn từ bản chép lời. Backend tra lại đoạn gốc để lưu dẫn chứng đúng câu. Hai điểm Từ vựng và Ngữ pháp trong `criteria` áp dụng chung cho toàn Part khi đủ dữ liệu. Bài chỉ có một câu và kết quả cũ có thể thiếu `questionComments`.

Với `SPEAKING_TRANSCRIPT` bị `FAILED` do lỗi nhà cung cấp (`INVALID_PROVIDER_RESPONSE`, `QUOTA_LIMIT`, `PROVIDER_UNAVAILABLE`, `TEMPORARY_UNAVAILABLE`, `BUDGET_EXHAUSTED`, giống Writing), **Chấm lại bằng AI** gửi `retryFailedAt` trùng với `updatedAt` của lỗi. Backend dùng lại yêu cầu đã trừ lượt. Nếu còn `transcript_rows`, yêu cầu chuyển sang `RETRY_SCHEDULED` với thời điểm chạy ngay để giữ bản chép lời theo migration 36. Worker chỉ dùng lại văn bản trùng mã câu và phiên bản ghi âm. Tải lại trang hoặc gửi trùng không tạo thêm yêu cầu.

Khi job Writing còn hạn và có `status: FAILED` với `retryable: true`, nút **Chấm lại bằng AI** gửi lại `POST` kèm `retryFailedAt` bằng `updatedAt` của lỗi đang hiển thị. Backend đưa chính job đó về hàng đợi và giữ lượt đã dùng. Gửi trùng hoặc gửi từ trạng thái cũ trả về trạng thái hiện tại. Lỗi trần cũ `BUDGET_EXHAUSTED` có thể chấm lại trực tiếp. Lỗi dịch vụ hiện tại có hộp thoại dẫn đến Lịch sử để gửi giáo viên.

Với Speaking, `transcripts` gồm mã câu, nguồn Groq và trạng thái `FINAL` hoặc `UNAVAILABLE`. Khi chưa có bản ghi dùng để phiên âm, nguồn để trống. Job `SPEAKING_TRANSCRIPT` mới kèm `text` và `revision` cho câu phiên âm thành công. Chủ bài đọc được toàn văn khi đang chấm, chờ thử lại hoặc khi Gemini gặp lỗi. Job cũ có thể chỉ có nguồn phiên âm. Bản chép lời hết hạn cùng bài làm.

Với bài Speaking đã có nhận xét AI cũ và bản ghi còn hạn, `GET ?mode=SPEAKING_RETRANSCRIPTION` kiểm tra khả năng phiên âm lại và đọc trạng thái. `POST` với chế độ này tạo tối đa một job riêng trên mỗi lượt kỹ năng. Worker dùng Groq Whisper để bổ sung `transcripts`, giữ `result: null` và không ghi lượt chấm. Nhận xét, điểm và ngày chấm của job gốc giữ nguyên. Cần áp dụng [migration 37](csdl/37_ai_feedback_repeat_transcription.sql).

`GET /learner/skill-attempts/:id/recordings/:questionId/ai-evidence?revision=…` cấp link ngắn hạn cho chủ bài luyện còn hạn và đúng revision của dẫn chứng `AUDIO_RANGE`. Kết quả cũ thiếu revision vẫn đọc được mốc thời gian. UI đọc lại GET sau 2, 4 và 8 giây khi có lỗi mạng hoặc lỗi máy chủ tạm thời. Lỗi quyền, hết hạn và phản hồi sai định dạng kết thúc lần đọc.

## Lượt hỗ trợ và phân công chấm W/S

`GET /learner/grading/credits` trả `{ free, bonus }`, mỗi loại có `count` và `expiresAt`. Mốc của bonus là hạn sớm nhất trong các lượt còn dùng được. Mốc miễn phí là 00:00 thứ Hai kế tiếp theo giờ Việt Nam. Năm lượt miễn phí dùng chung hai kỹ năng và hai cách chấm. DB ghi lượt dùng trong cùng giao dịch tạo yêu cầu hoặc job. Dùng lượt có hạn sớm nhất, ưu tiên lượt miễn phí nếu bằng hạn.

Yêu cầu trả `id, attemptId, status, requestedAt, assignmentDeadline, cancelReason`. `GET` xem trạng thái và `GET` lịch sử W/S đều có mã yêu cầu để người học gửi lại rõ ràng sau khi bị hủy. Hai yêu cầu gửi đồng thời chỉ trừ một lượt cho một bài. Việc gửi lại yêu cầu đã hủy là thao tác chủ động của người học.

| Method và đường dẫn | Hành vi |
|---|---|
| GET /teacher/grading/overview | Tổng số bài đang giao, số bản nháp, số bài công bố tuần này, tối đa ba bài chờ, trạng thái nhận bài và tiêu chí Writing/Speaking. |
| GET /teacher/grading/requests?page=1 | Bài đang giao của chính Giáo viên. Có thể lọc theo `skill`, tên Người học `q` và sắp xếp `sort=oldest` hoặc `newest`. Trả `items`, `total`, `nextPage` và `loads`. Mỗi dòng có tên Người học và trạng thái bản nháp. |
| GET /teacher/grading/history?days=30 | Kết quả do chính Giáo viên công bố và số liệu tuần/tháng theo giờ Việt Nam. Có thể lọc theo `skill`, tên Người học `q` và dùng `from`/`to` dạng `YYYY-MM-DD` thay cho `days`. Khoảng tùy chọn tính cả hai ngày theo giờ Việt Nam. Trả `items` và `totals`. |
| GET /teacher/grading/requests/:id | Phiếu theo mã yêu cầu. Giáo viên được giao đọc bài, rubric và bản nháp. Với Speaking, `speakingReference` gồm bản chép lời và nhận xét trong phạm vi được giao, có thể kèm nhận xét mạch ý bằng văn bản. `aiFeedback` dùng để đối chiếu và điền điểm trên phiếu mới. Speaking chỉ lấy Từ vựng và Ngữ pháp từ cùng bản chép lời, không lấy điểm audio hay band tổng từ dữ liệu cũ. Writing giữ đủ tiêu chí theo Task. Phiếu đã lưu ưu tiên điểm giáo viên, kể cả ô chủ động để trống. Phiếu đã công bố chỉ đọc. Sau hạn, API trả phiếu và lược bỏ nội dung gốc cùng phần tham khảo AI. |
| GET /teacher/grading/requests/:id/recordings/:questionId/url | URL nghe Speaking theo quyền trên phiếu và phạm vi đã làm. Trả 410 khi hết hạn nội dung. |
| PUT /teacher/grading/requests/:id/draft | `{ scores, generalComment }`. Mỗi điểm chứa `criterionId`, `sectionId`, `score` và có thể có `comment`. Chấp nhận phiếu chưa đủ điểm. Nháp chỉ người được giao đọc được. |
| POST /teacher/grading/requests/:id/publish | Cùng nội dung với lưu nháp và yêu cầu đủ điểm đúng rubric. Lần đầu tính điểm, công bố phiếu và chuyển yêu cầu sang `COMPLETED` trong một giao dịch. Hạn lưu mới bằng lúc công bố cộng 30 ngày. Gửi lại trả phiếu đã công bố. Trả 409 nếu Quản lý đã hủy. |
| GET /learner/grading/results/:id | Kết quả của chính Người học theo `skill_attempt_id`. Trả trạng thái, rubric và phiếu đã công bố, kèm nội dung còn hạn. Sau khi dọn bài vẫn trả điểm, nhận xét và các mốc yêu cầu. |
| GET /admin/grading/requests?status=WAITING_ASSIGNMENT&page=1 | Danh sách chờ phân công, đang giao (`ASSIGNED`) hoặc đã hủy (`CANCELLED`). Kèm phạm vi Task/Part nếu biết, thời điểm giao/hủy, lý do hủy và hạn bonus khi có. |
| GET /admin/grading/teachers?page=1 | Quyền, trạng thái tiếp nhận, số bài đang giao và giới hạn theo từng kỹ năng. |
| GET /admin/grading/teachers/:id?page=1 | Quyền/tải của một Giáo viên và danh sách bài đang giao. |
| PUT /admin/grading/teachers/:id/permissions/:skill | `{ canGrade, isAccepting, maxPending }` với kỹ năng `WRITING` hoặc `SPEAKING`, giới hạn nguyên 0–50. Form cấp quyền mới dùng 10 nếu chưa có giới hạn. Giá trị 0 đã lưu vẫn được giữ. Dừng nhận và hạ giới hạn giữ bài đã giao. Thu hồi quyền khi còn bài chuyển `PENDING_REVOKE`. |
| POST /admin/grading/teachers/:id/requests/:requestId/cancel | `{ reason }`, bắt buộc 1–500 ký tự. Yêu cầu phải được giao đúng Giáo viên. Hủy ghi audit, khôi phục hạn lưu gốc, hoàn một bonus. Gửi lại thao tác hủy đã thành công trả 200 cùng kết quả. |

Worker phân công chạy lúc khởi động và mỗi 30 giây, bật mặc định qua `GRADING_WORKER_ENABLED`. Chọn yêu cầu hợp lệ cũ nhất có Giáo viên phù hợp. Trong một kỹ năng, ưu tiên tải thấp rồi đến lần giao cũ nhất, trong đó người chưa nhận bài đứng trước. Khi đến 72 giờ, chỉ yêu cầu còn chờ mới được tự hủy. Bonus hết hiệu lực lúc 00:00 thứ Hai sau Chủ nhật tuần kế tiếp theo giờ Việt Nam. Xóa Người học dùng quy tắc riêng trong xóa tài khoản và không hoàn bonus. Worker thông báo dựa vào trạng thái đã ghi để gửi sự kiện tiếp nhận, phân công, hủy/hoàn bonus và công bố. Khóa duy nhất theo người nhận và sự kiện chống thông báo trùng.

## Quản lý người dùng

Các API quản lý người dùng yêu cầu Bearer và hồ sơ `ADMIN` đang hoạt động. Các tuyến quản lý tài khoản, bộ đề, bài mẫu, từ vựng và tệp từ vựng đọc lại vai trò và trạng thái từ DB theo từng yêu cầu, kể cả khi hồ sơ của phiên khác còn trong bộ nhớ. Phản hồi dùng `Cache-Control: private, no-store`.

| Method và đường dẫn | Đầu vào | Thành công | Lỗi cần xử lý |
|---|---|---|---|
| GET /admin/users | `q` tìm tên/email, tối đa 150 ký tự. `role` là LEARNER/TEACHER/ADMIN. `status` là ACTIVE/LOCKED/DELETED. `page` mặc định 1, `pageSize` mặc định 20, tối đa 50. Bỏ bộ lọc để lấy mọi vai trò/trạng thái. | `{ items, total, page, pageSize, counts: { all, byRole, byStatus } }`. `total` theo bộ lọc; `counts` toàn bộ danh sách. Sắp xếp ngày tạo và ID mới nhất trước. Trang vượt giới hạn trả trang cuối. | 400 INVALID_USER_FILTER, 401, 403 |
| GET /admin/users/:id | UUID của `public.users.id` | Hồ sơ cùng `auth`, `avatar` và `learning` | 400 INVALID_USER_ID, 401, 403, 404 USER_NOT_FOUND |
| GET /admin/users/activity | `role` tùy chọn, `page` mặc định 1 | `{ items, nextPage }`, 20 sự kiện Email/Google mỗi trang, lọc theo vai trò hiện tại của tài khoản. | 400, 401, 403 |
| GET /admin/users/:id/history | `kind=login\|admin`, `page` mặc định 1 | `{ items, nextPage }`, 5 sự kiện mỗi trang. Nhật ký quản trị trả hành động, người thao tác, giá trị trước/sau, lý do và thời điểm. | 400, 401, 403, 404 |
| PATCH /admin/users/:id/role hoặc /status | `{ action, code? }` với `Origin` hợp lệ. Tùy hành động, `action` có `kind`, `previousRole`, `previousStatus`, `role` hoặc `status` mới và `reason` (1–500 ký tự). Thay đổi liên quan đến Quản lý cần mã TOTP 6 số của người thao tác. | `{ id, role, status, changed }`. Gửi lại cùng thay đổi đã thành công trả `changed:false`. | 400, 401, 403, 404, 409, 429, 503 |
| POST /admin/users/staff | `{ account, code? }` với `Origin` hợp lệ. Account có `fullName`, `email`, `role` (TEACHER/ADMIN). Giáo viên có thêm `writing`, `speaking` và `maxPending` (1–50, mặc định 10 khi bỏ qua). Tạo Quản lý cần mã TOTP 6 số. | 201 `{ id, role, status: "ACTIVE", email, temporaryPassword }`. Mật khẩu tạm chỉ có trong phản hồi tạo. | 400, 403, 409 STAFF_EMAIL_EXISTS, 429, 503 |
| DELETE /admin/users/:id | `{ action, code? }` với `kind=delete`, vai trò/trạng thái trước đó và lý do. Xóa Quản lý cần mã TOTP. | 200 khi hoàn tất hoặc 202 khi đã ẩn danh và còn dọn Auth/tệp. `cleanup` là COMPLETE hoặc PENDING. | 400, 403, 404, 409, 429, 503 |
| POST /admin/users/:id/deletion-retry | Tài khoản đã xóa. | 200 `{ cleanup }`. | 400, 403, 409 |

Mỗi hồ sơ có `id`, `name` (ưu tiên tên hiển thị), `email`, `role`, `status`, `createdAt` và `lastLoginAt` (mốc gần nhất mà ứng dụng đã ghi, có thể null). Chi tiết Auth có `state`. Khi `available`, Auth trả email hiện tại, `emailVerified`, `source` (EMAIL/GOOGLE/STAFF/INVITE hoặc null) và `lastSignInAt` (nullable). `missing` nghĩa là chưa có danh tính Auth tương ứng, `unavailable` nghĩa là tạm thời chưa đọc được Auth. Server dùng `SUPABASE_SERVICE_ROLE_KEY` để đọc và tạo tài khoản Auth. Avatar ứng dụng có `{ url, unavailable }`, URL ký có hạn 5 phút.

Lịch sử đăng nhập bắt đầu từ khi triển khai, dùng mã băm session để ghi một lần. Tạo tài khoản, đổi vai trò, khóa/mở và xóa ghi `audit_logs`. Quy tắc tự thao tác và bảo vệ Quản lý cuối cùng được kiểm tra trên server. Website chuyển mã TOTP của mỗi thao tác cần xác thực đến Supabase Auth. Các lỗi 403 gồm `AUTHENTICATOR_REQUIRED`, `AUTHENTICATOR_NOT_CONFIGURED` và `AUTHENTICATOR_FAILED`. 429 báo giới hạn thử mã.

Trạng thái `INVITED` dùng cho hồ sơ cũ. Liên kết mời cũ đã hết hiệu lực. Chi tiết trả `cleanupPending`. Thao tác ghi của Quản lý yêu cầu Bearer và `Origin` hợp lệ.

Khi tài khoản Người học chuyển sang `DELETED`, migration 27 xóa các phiếu do tài khoản đó gửi, gồm nội dung, phản hồi và lịch sử cập nhật, trong cùng giao dịch. Số đếm trên Dashboard và hàng đợi Quản lý phản ánh các phiếu còn lại.

`learning` chỉ có số liệu cho hồ sơ Người học. `completedAttempts` đếm mỗi lượt làm đã hoàn thành một lần, kể cả lượt có nhiều kỹ năng hay luyện một Task/Part. `availableBonusCredits` đếm toàn bộ bonus còn hiệu lực chưa dùng chung cho Writing và Speaking. `pendingGradingRequests` đếm yêu cầu còn chờ phân công hoặc đã giao, kể cả khi Giáo viên đã lưu nháp. Mỗi chỉ số trả `0` khi không có bản ghi phù hợp. Hồ sơ Giáo viên và Quản lý trả `learning: null`.

## Thống kê tổng quan Quản lý

`GET /admin/statistics?from=YYYY-MM-DD&to=YYYY-MM-DD` yêu cầu Bearer và vai trò ADMIN. Cả hai ngày đều được tính theo `Asia/Ho_Chi_Minh`. Ngày sai hoặc thứ tự đảo trả 400 INVALID_STATISTICS_RANGE. API chỉ đọc và không cache phản hồi riêng tư.

- `accountsNew` đếm hồ sơ được tạo, `usersSignedIn` đếm tài khoản khác nhau có nhật ký đăng nhập, `accountLocks` đếm sự kiện khóa trong khoảng. `loginHistoryFrom` là ngày sớm nhất đang có bản ghi thực tế hoặc null.
- `accountsTotal`, `accountsActive`, `accountsLocked` là số hồ sơ toàn hệ thống theo trạng thái hiện tại. Tổng bao gồm hồ sơ chờ kích hoạt và hồ sơ đã xóa được giữ để đối soát.
- `flashcardSessions` và `flashcardLearners` đếm phiên Flashcard đủ điều kiện và người dùng khác nhau trong khoảng. `dailyFlashcards` trả ngày và số phiên của tối đa 7 ngày cuối, gồm cả ngày có 0 phiên.
- `supportReports` đếm phiếu hỗ trợ được tạo trong khoảng ngày Việt Nam, gồm tất cả trạng thái. Phản hồi cũng trả `from`, `to` và thời điểm lấy số liệu `measuredAt`.

## Thông báo và phiếu hỗ trợ

Đường dẫn bên dưới dùng tiền tố `/api`. API đọc hồ sơ đang hoạt động từ DB và trả `Cache-Control: private, no-store`. Trang có tối đa 20 mục, sắp xếp mới nhất trước theo thời điểm và ID. Dùng `nextCursor` làm `after` để đọc trang tiếp theo. `nextCursor: null` báo hết danh sách.

| Phương thức và đường dẫn | Vai trò và hành vi |
|---|---|
| GET /notifications | Hộp thư của tài khoản trong phiên, nhận `unread=1` và `after` tùy chọn. Trả `{ items, nextCursor }`. Mỗi mục có `id, type, title, content, referenceType, referenceId, createdAt, readAt`. |
| GET /notifications/unread-count | Trả `{ unread }` của toàn hộp thư. |
| PATCH /notifications/:id/read | Chỉ người nhận. Trả `{ readAt }`, giữ nguyên mốc ở lần gửi lại. |
| POST /notifications/read-all | Đánh dấu tất cả mục chưa đọc của người nhận. Trả 204. |
| GET /support/reports | Người học/Giáo viên đọc phiếu của mình. Nhận `status` và `after` tùy chọn. |
| GET /support/reports/:id | Người học/Giáo viên đọc một phiếu của mình, dùng khi mở từ thông báo. |
| POST /support/reports | Người học/Giáo viên gửi `{ requestId, text }`, nội dung 1–3.000 ký tự. Trả 201 khi tạo, 200 nếu gửi lại cùng UUID và nội dung, 409 nếu UUID đã dùng cho nội dung khác. |
| GET /admin/support/reports | Quản lý đọc hàng đợi, nhận cùng bộ lọc. Trả thêm `counts` cho toàn bộ hàng đợi và tên/email chủ phiếu. |
| PATCH /admin/support/reports/:id | Quản lý cập nhật `{ status, reply, revision }`. Phản hồi trống được lưu thành null. Trả 409 nếu có thay đổi đồng thời và kết quả mong muốn chưa được lưu. |

Trạng thái phiếu gồm `PENDING`, `IN_PROGRESS` và `RESOLVED`. Phiếu trả `id, text, status, reply, revision, createdAt`. Cập nhật ghi lịch sử, audit và thông báo cùng giao dịch. Một lượt cập nhật có phản hồi mới hoặc đổi trạng thái gửi tối đa một thông báo cho chủ phiếu đang hoạt động. Hộp thư dùng tham chiếu `SUPPORT_REPORT` để mở chi tiết qua API vẫn kiểm tra chủ phiếu.

### Thông báo chung và mẫu nghiệp vụ

| Phương thức và đường dẫn | Hành vi |
|---|---|
| GET /admin/notifications/announcements | Quản lý đọc lịch sử 20 mục/trang, dùng `after`. Bao gồm trạng thái và số người nhận của đợt đã gửi. |
| POST /admin/notifications/announcements | Tạo nháp từ `{ requestId, title, content, audience }`. Cùng yêu cầu gửi lại dùng chung bản nháp. |
| PATCH /admin/notifications/announcements/:id | Sửa nháp từ `{ title, content, audience, revision }`. Có thể gửi lại đúng nội dung và revision của lần sửa vừa thành công để lấy lại phản hồi. Thay đổi cạnh tranh hoặc nháp đã lên lịch/gửi trả 409. |
| POST /admin/notifications/announcements/:id/send | `{ mode, revision, scheduledAt? }`. Chế độ `now` hoặc `scheduled`. Hẹn giờ nhận chuỗi ISO có múi giờ. Trả 200 khi đã gửi hoặc 202 khi đang chờ tác vụ. |
| GET /admin/notifications/settings | Danh sách mẫu, biến cho phép, trạng thái bắt buộc và giờ nhắc. |
| PATCH /admin/notifications/settings/:event | Sửa `{ title, content, enabled, leadHours, revision }`. Sự kiện bắt buộc luôn bật. Chỉ nhắc hết hạn được đặt `leadHours` từ 1 đến 168. |
| GET /notifications/:id/target | Trả kỹ năng, trạng thái, hạn lưu nếu còn và `destination`. Giáo viên mở theo mã yêu cầu, Người học mở theo `skill_attempt_id`. Kiểm tra quyền sở hữu thông báo và bài. Phiếu đã công bố mở được sau khi nội dung hết hạn. Nhắc hạn của bài chưa có kết quả trả 410 khi nội dung đã hết hạn. |

Nhóm nhận gồm `ALL`, `LEARNER`, `TEACHER`. Hệ thống chọn tài khoản hoạt động tại lúc gửi. Trạng thái chuyển `DRAFT → SCHEDULED → SENT`. Tác vụ duy nhất giữ khóa đợt gửi, tạo bản ghi hộp thư và cập nhật lịch sử trong cùng giao dịch. Số người nhận có thể là 0. Mốc hẹn lưu theo timestamp có múi giờ và hiển thị theo giờ Việt Nam.

Backend có tác vụ kiểm tra mỗi 30 giây khi đang chạy. Hạ tầng chạy lịch ngoài có thể gọi `npm run notifications:dispatch` sau khi build. Trên môi trường dùng tác vụ ngoài, đặt `NOTIFICATION_WORKER_ENABLED=false` nếu muốn tắt vòng kiểm tra trong tiến trình web. Tránh chạy lệnh tác vụ với kết nối sai môi trường.

## Audio bài mẫu công khai

`GET /samples` trả `audioClips` cho từng thẻ. Mỗi mục gồm `questionNumber` (số thứ tự câu trong bài) và `media` (tham chiếu tệp). Danh sách chỉ lấy từ bản Speaking đã công bố và giữ nguyên thứ tự câu. Bài thiếu audio hoặc bài Writing trả `[]`.

`GET /samples/:id/assets/url?path=...` kiểm tra bài còn công khai, tệp thuộc bản đã công bố và còn sẵn sàng, rồi trả liên kết tạm có hạn. Trình phát giữ liên kết trong bộ nhớ của phiên xem.

## Xem trước dữ liệu đến hạn

Từ thư mục `backend` sau khi build, chạy `npm run cleanup:preview`. Lệnh chỉ chấp nhận chế độ xem trước. Ba nhóm dùng cùng một giao dịch PostgreSQL `REPEATABLE READ, READ ONLY`. Kết quả JSON chỉ chứa số đếm và dung lượng theo metadata, không tải nội dung hay liên hệ kho tệp.

- `attempts.expired` và `abandoned` đếm bài W/S hết hạn và bài bỏ dở từ 48 giờ. `protectedAttempts` đếm bài đang giữ hoặc có yêu cầu chờ phân công, đã phân công. Các bài này được loại khỏi diện hết hạn và bỏ dở.
- `audioFiles`, `recordedBytes`, `textRows` và `aiJobs` thuộc hai nhóm đến hạn. `pendingFiles` đếm riêng tệp đã đánh dấu xóa còn đường dẫn ngoài hai nhóm này. Dung lượng thực của tệp chưa được kiểm chứng trên kho.
- `sampleMedia` và `vocabularyImages` đếm mọi ứng viên theo điều kiện của từng tác vụ trước giới hạn kích thước lô.

Khi dọn W/S, hệ thống giữ điểm AI, nhận xét, gợi ý và trích dẫn nguyên văn, đồng thời xóa dữ liệu nguồn của job trong giao dịch đánh dấu xóa nội dung. Tác vụ AI chỉ tự dọn theo thời hạn khi `ATTEMPT_CLEANUP_WORKER_ENABLED` được bật. Việc chặn đọc sau hạn, xử lý tài khoản hoặc nội dung đã xóa và lệnh dọn thủ công có hiệu lực độc lập với lịch.

## Job dọn media bài mẫu

`npm run samples:cleanup-media` xem trước. `npm run samples:cleanup-media -- --apply` dọn tối đa 100 mục mỗi lần. Media từ 7 ngày trở lên chỉ được dọn khi không còn tham chiếu trong bản nháp hoặc bản công bố. Mục đã chuyển `DELETING` được thử lại nếu kho lưu trữ lỗi. Cần SQL 11–12 và bucket riêng tư `STORAGE_BUCKET_SAMPLE_ASSETS`.

`SAMPLE_MEDIA_CLEANUP_WORKER_ENABLED=true` chạy job lúc backend khởi động và mỗi 24 giờ. Mặc định tắt để từng môi trường chọn worker hoặc chạy lệnh theo cron đã cấu hình. Chạy xem trước trên đúng DB thử trước khi bật chế độ dọn.

## Ảnh từ vựng

| Phương thức và đường dẫn | Hành vi |
|---|---|
| POST /api/admin/vocabulary/media/upload | Quản lý tải thân yêu cầu dạng JPG, PNG hoặc WebP, tối đa 1 MiB. Backend kiểm tra nội dung tệp rồi ghi R2. Trả 201 với `{ image, imagePreview }`. |
| POST /api/admin/vocabulary/media/image | Chọn `{ id }` từ lần tra ảnh. Wikipedia và Unsplash trả URL nguồn. Pixabay được chọn sẽ lưu vào R2, trả tham chiếu ổn định, URL xem trước và thông tin ghi công. |
| GET /api/admin/vocabulary/media/preview | Quản lý gửi `image` là mã tham chiếu để lấy URL xem trước mới. |
| GET /api/vocabulary/sets/images/:id | Trả 302 đến URL ký 60 giây nếu có bộ đang công bố dùng ảnh. Trả 404 khi không còn bộ đang công bố nào dùng ảnh. |
| POST /api/admin/vocabulary/media/cleanup | Quản lý dọn tối đa 25 ảnh đã lưu hơn 24 giờ không còn tham chiếu trong nháp hoặc bản công bố, kể cả bản đã ẩn. Trả `{ removed, pending }`. Tệp lỗi có thể dọn lại. |

Bản nháp lưu `vocab-image:<uuid>` cho ảnh từ và ảnh bìa trên R2. Danh sách quản lý và API đọc nháp trả thêm URL xem trước có hạn 5 phút. URL ký chỉ dùng để hiển thị. Ảnh bên ngoài qua HTTPS và bìa màu vẫn đọc được. Giữ ảnh công bố cũ cho tới khi công bố lại thay đổi từ nháp.

## Từ vựng mới

Trang chủ Người học và trang giới thiệu Khách dùng `GET /api/vocabulary/sets/recent`. API công khai trả tối đa ba từ mới nhất theo thời điểm tạo từ trong các bộ đang công bố. Mỗi phần tử trong `items` gồm `setId`, `setTitle` và `word` theo định dạng từ công khai hiện có.

`VOCABULARY_IMAGE_CLEANUP_WORKER_ENABLED=true` cho backend dọn ảnh lúc khởi động và mỗi giờ bằng cùng quy tắc với API. Cờ mặc định tắt. Worker thử lại tệp dọn lỗi ở lần chạy sau. Cần migration 22 và kết nối R2 của môi trường triển khai.

## Quản lý bộ đề (Exam Sets)

Mã A1–A16 và E1–E6 trùng chú thích trong `backend/src/modules/exams/exams.admin.routes.ts`. Các route `/admin/*` yêu cầu quyền ADMIN (`requireAuth`, `requireRole('ADMIN')`). Route công khai `/exam-sets/*` không yêu cầu xác thực. Mọi thao tác ghi trả về `ExamSetAdminDto` của cả bộ đề (trừ A10, A2, A7 của danh mục và nhóm E). Lỗi dạng `{ message, code }`; lỗi kiểm tra đầu vào là 400 `VALIDATION_ERROR` kèm danh sách chi tiết.

### Danh mục bộ đề (Categories)

| Mã | Method và đường dẫn | Người gọi và đầu vào | Thành công | Lỗi cần xử lý |
|---|---|---|---|---|
| A1 | GET /admin/exam-set-categories | Admin | 200, `{ items: CategoryDto[] }` sắp theo `order_no` | 401, 403 |
| A2 | POST /admin/exam-set-categories | Admin, body: `{ name }` (1–60 ký tự). Tên trùng (không phân biệt hoa thường) thì dùng lại danh mục đó | 201, `CategoryDto` | 400, 401, 403 |

### Bộ đề phía Quản trị (Admin Exam Sets)

| Mã | Method và đường dẫn | Người gọi và đầu vào | Thành công | Lỗi cần xử lý |
|---|---|---|---|---|
| A3 | GET /admin/exam-sets | Admin | 200, `{ items: ExamSetAdminDto[] }` | 401, 403 |
| A4 | POST /admin/exam-sets | Admin, body: `{ name, description?, categoryId? hoặc newCategoryName?, coverUrl? }` | 201, `ExamSetAdminDto` | 400, 401, 403, 409 EXAM_SET_NAME_EXISTS |
| A5 | GET /admin/exam-sets/:id | Admin | 200, `ExamSetAdminDto` kèm Test và ô kỹ năng | 401, 403, 404 EXAM_SET_NOT_FOUND |
| A6 | PATCH /admin/exam-sets/:id | Admin, body: `{ name?, description?, categoryId? hoặc newCategoryName?, coverUrl? }` | 200, `ExamSetAdminDto` | 400, 401, 403, 404, 409 EXAM_SET_NAME_EXISTS |
| A7 | PUT /admin/exam-sets/:id/cover | Admin, body nhị phân `image/jpeg`, `image/png`, `image/webp` (≤ 5 MB) | 200, `ExamSetAdminDto` với `coverUrl` | 400, 401, 403, 404, 413 COVER_TOO_LARGE, 415 COVER_TYPE, 503 STORAGE_UNAVAILABLE |
| A8 | POST /admin/exam-sets/:id/publish | Admin | 200, `ExamSetAdminDto` trạng thái PUBLISHED | 401, 403, 404, 409 EXAM_SET_EMPTY / EXAM_SET_NO_PUBLISHED_SKILL / INVALID_STATUS_TRANSITION |
| A9 | POST /admin/exam-sets/:id/hide | Admin | 200, `ExamSetAdminDto` trạng thái HIDDEN | 401, 403, 404, 409 INVALID_STATUS_TRANSITION |
| A10 | DELETE /admin/exam-sets/:id | Admin | 204 | 401, 403, 404, 409 EXAM_SET_NOT_DELETABLE |

### Quản lý Đề thi (Tests) trong bộ

| Mã | Method và đường dẫn | Người gọi và đầu vào | Thành công | Lỗi cần xử lý |
|---|---|---|---|---|
| A11 | POST /admin/exam-sets/:id/exams | Admin, body: `{ title? }` (mặc định `Test {số thứ tự}`) | 201, `ExamSetAdminDto` | 400, 401, 403, 404 EXAM_SET_NOT_FOUND |
| A12 | DELETE /admin/exams/:examId | Admin | 200, `ExamSetAdminDto` sau khi xóa và đánh lại `order_no` | 401, 403, 404 EXAM_NOT_FOUND, 409 EXAM_NOT_DELETABLE |

### Quản lý Kỹ năng (Exam Skills)

| Mã | Method và đường dẫn | Người gọi và đầu vào | Thành công | Lỗi cần xử lý |
|---|---|---|---|---|
| A13 | POST /admin/exams/:examId/skills | Admin, body: `{ skill, form? }` (`form` bắt buộc với READING/WRITING, rỗng với LISTENING/SPEAKING) | 201, `ExamSetAdminDto` sau khi tạo bản nháp | 400, 401, 403, 404 EXAM_NOT_FOUND, 409 SLOT_EXISTS |
| A14 | POST /admin/exam-skills/:skillId/hide | Admin | 200, `ExamSetAdminDto` (PUBLISHED sang HIDDEN) | 401, 403, 404 EXAM_SKILL_NOT_FOUND, 409 INVALID_STATUS_TRANSITION |
| A15 | POST /admin/exam-skills/:skillId/show | Admin | 200, `ExamSetAdminDto` (HIDDEN sang PUBLISHED) | 401, 403, 404, 409 INVALID_STATUS_TRANSITION |
| A16 | POST /admin/exam-skills/:skillId/publish | Admin. Writing/Speaking kiểm tra theo BR-EXAM-007 và gán quy tắc chấm `FULL_SKILL` mới nhất | 200, `ExamSetAdminDto` (bản cũ sang ARCHIVED) | 401, 403, 404, 409 INVALID_STATUS_TRANSITION, 422 SKILL_NOT_READY kèm danh sách lý do |

### Soạn đề thi 4 kỹ năng (Exam Editor)

Phục vụ `AdminWritingEditor`, `AdminSpeakingEditor`, `AdminReadingEditor`, `AdminListeningEditor` và thao tác xóa kỹ năng ở `AdminExamSet`. Hỗ trợ cả 4 kỹ năng: WRITING, SPEAKING, READING, LISTENING. Việc đăng dùng A16.

| Mã | Method và đường dẫn | Người gọi và đầu vào | Thành công | Lỗi cần xử lý |
|---|---|---|---|---|
| E1 | GET /admin/exam-skills/:skillId | Admin | 200, `EditorSkillDto` (kỹ năng, thời lượng, bộ đề, Test, ô kỹ năng, nội dung `writing`, `speaking`, `reading` hoặc `listening`; kỹ năng mới trả nội dung mặc định) | 401, 403, 404 EXAM_SKILL_NOT_FOUND |
| E2 | PUT /admin/exam-skills/:skillId/content | Admin, body: `{ baseUpdatedAt, writing }`, `{ baseUpdatedAt, speaking }`, `{ baseUpdatedAt, reading }` hoặc `{ baseUpdatedAt, listening }` (chỉ gửi 1 trong 4 nội dung; L/R hỗ trợ bản vá vi sai `LrPatch`); chỉ bản DRAFT | 200, `EditorSkillDto` sau khi lưu | 400, 401, 403, 404, 409 SKILL_NOT_DRAFT / SKILL_CHANGED (`baseUpdatedAt` đã cũ) |
| E3 | POST /admin/exam-skills/:skillId/draft | Admin, nguồn là bản PUBLISHED hoặc HIDDEN | 201 `EditorSkillDto` của bản sửa mới (`version_number` + 1); 200 nếu ô đã có bản nháp | 400, 401, 403, 404, 409 INVALID_STATUS_TRANSITION |
| E4 | – | Không có route riêng, dùng A16 | – | – |
| E5 | PUT /admin/exam-skills/:skillId/images | Admin, body nhị phân `image/jpeg`, `image/png`, `image/webp` (≤ 5 MB), bản DRAFT của Writing, Reading hoặc Listening | 201, `{ path, url }` trong bucket `exam-assets` | 400 SKILL_NOT_SUPPORTED, 401, 403, 404, 409 SKILL_NOT_DRAFT, 413 IMAGE_TOO_LARGE, 415 IMAGE_TYPE, 503 STORAGE_UNAVAILABLE |
| E6 | DELETE /admin/exam-skills/:skillId | Admin, chỉ bản DRAFT chưa có lượt làm | 200, `ExamSetAdminDto` (ô về trống, hoặc giữ bản đang hiển thị) | 401, 403, 404, 409 SKILL_NOT_DELETABLE |
| E7 | GET /admin/exam-skills/:skillId/history | Admin | 200, `SkillHistoryDto` gồm thông tin ô `slot`, danh sách `versions` (sắp xếp theo `versionNumber` giảm dần, có `basedOnVersion`, `isCurrent`, cờ thao tác) và dòng sự kiện `events` từ audit log | 401, 403, 404 EXAM_SKILL_NOT_FOUND |
| E8 | PUT /admin/exam-skills/:skillId/audio | Admin, body nhị phân `audio/mpeg`, `audio/wav`, `audio/m4a` (≤ 50 MB), chỉ Listening bản DRAFT | 201, `{ path, url, sizeBytes }` trong bucket `exam-assets` | 400 SKILL_NOT_SUPPORTED, 401, 403, 404, 409 SKILL_NOT_DRAFT, 413 AUDIO_TOO_LARGE, 415 AUDIO_TYPE, 503 STORAGE_UNAVAILABLE |
| E9 | POST /admin/exam-skills/:skillId/uploads/discard | Admin, body `{ paths: string[] }`, chỉ dọn tệp thuộc `exam-skills/:skillId/` | 200, `{ removedCount: number }` | 400 VALIDATION_ERROR, 401, 403, 404 |
| E10 | POST /admin/exam-skills/:skillId/sections/:orderNo/transcribe | Admin, body `{ audioPath: string }`, chỉ Listening bản DRAFT, giới hạn tần suất 20 lần/giờ/người quản lý | 202, `{ jobId: string }` | 400 SKILL_NOT_SUPPORTED, 401, 403, 404, 409 SKILL_NOT_DRAFT hoặc JOB_CHANGED, 429 RATE_LIMIT_EXCEEDED, 503 TRANSCRIBE_UNAVAILABLE |
| E11 | GET /admin/transcriptions/:jobId | Admin (đúng người tạo job) | 200, `{ status: 'processing' \| 'done' \| 'error', paragraphs?: [...], message?: string }` | 401, 403 FORBIDDEN, 404 JOB_NOT_FOUND |

E10 dùng lại tác vụ đang chạy hoặc đã xong trong một giờ nếu cùng quản lý, phiên bản kỹ năng, Section và đường dẫn âm thanh. E11 trả `Cache-Control: no-store`. Khi gặp lỗi mạng, 429 hoặc 5xx lúc đọc, trình duyệt thử đọc lại tối đa ba lần liên tiếp. Sau năm phút chờ, người quản lý có thể thử lại. [Migration 39](csdl/39_listening_transcription_jobs.sql) cho phép đọc lại kết quả khi backend khởi động lại. Khi chưa có bảng, trạng thái chỉ tồn tại trong tiến trình đang chạy.

### Hiệu năng và Middleware (Performance & Middleware)

- **Đo thời gian (Server-Timing)**: Mọi phản hồi API trả header `Server-Timing` dạng `total;dur=X, auth;dur=Y, db;dur=Z` cho phép trình duyệt và công cụ kiểm thử đo chính xác thời gian xử lý tổng thể, thời gian xác thực và thời gian truy vấn DB.
- **Nén dữ liệu (HTTP Compression)**: Middleware `compression` được kích hoạt trên toàn bộ máy chủ với ngưỡng nén 1024 bytes (1KB), giúp giảm kích thước gói tin JSON đề thi và transcript từ hàng trăm KB xuống dưới 20–30KB.
- **Bộ nhớ đệm phản hồi (Response Cache-Control)**: Route `GET /admin/exam-set-categories` (A1) trả kèm header `Cache-Control: private, max-age=60` nhằm giảm tải truy vấn lặp lại khi người quản lý thao tác danh mục bộ đề.
- **Xác thực JWT tại chỗ (Local JWKS)**: Token Bearer được xác thực cục bộ bằng public key từ Supabase JWKS kèm bộ nhớ đệm hồ sơ người dùng 60 giây (`Map<userId, {user, expires}>`), giảm chi phí xác thực mạng từ 250–950ms xuống < 1.5ms mỗi request.

### Bộ đề phía Học viên (Public Learner API)

| Mã | Method và đường dẫn | Người gọi và đầu vào | Thành công | Lỗi cần xử lý |
|---|---|---|---|---|
| P1 | GET /exam-sets/:id | Công khai | 200, `ExamSetPublicDto` chỉ gồm Test có kỹ năng PUBLISHED, kèm tối đa 5 bộ đề cùng danh mục | 404 EXAM_SET_NOT_FOUND (không tồn tại hoặc chưa PUBLISHED) |

`GET /exam-sets` cung cấp danh sách bộ đề công khai theo thời điểm đăng mới nhất. Mỗi phần tử `items` có `description` từ bộ đề để hiện trong thẻ trên trang chủ.

## Điều kiện trước khi công bố API học tập

Backend hiện chỉ mount health và Auth. Bảng này xác định quyền và điều kiện cho hợp đồng tiếp theo. Đường dẫn và payload nghiệp vụ cần được chốt khi triển khai.

| Thao tác dự kiến | Kiểm tra trên máy chủ | Cam kết khi ghi |
|---|---|---|
| Lấy đề, lưu và nộp bài | Chủ lượt làm, phiên bản và deadline. Loại đáp án, bằng chứng khỏi dữ liệu khi đang thi. | Nộp lại không sinh thêm điểm hoặc phiên học. BR-ATTEMPT-001/002. |
| Tải bài W/S | Chủ bài hoặc quan hệ phân công hợp lệ, nội dung còn hạn | Quyền tải tạm không vượt hạn. BR-CONTENT-002. |
| Gửi yêu cầu chấm | Người học sở hữu bài, lượt và trạng thái hợp lệ | Ghi yêu cầu, lượt và hạn trong một transaction. BR-REQUEST-001. |
| Công bố kết quả | Giáo viên được giao còn quyền và yêu cầu đang ASSIGNED | Một phiếu công bố, cập nhật hạn lưu cùng transaction. BR-REVIEW-001/002. |
| Nhập XLSX | Quản lý, đúng đề, kỹ năng, phiên bản nháp | Kiểm tra nội dung và tệp tham chiếu, lưu nguyên tử, chống trùng bằng `request_key`. BR-IMPORT-001. |

### Nhập XLSX đề thi từ Chi tiết bộ đề

- `POST /admin/exam-sets/:id/imports` nhận `{ skill, form?, testNo, fileName, expectedTest, content }`. `expectedTest` gồm `{ id, updatedAt }` của Test hiện có hoặc là `null` nếu tạo Test kế tiếp. Reading/Listening gửi `sections` và `upsertGroups` mới. Writing/Speaking gửi nội dung tương ứng của editor. Trình duyệt kiểm tra cấu trúc XLSX và báo lỗi theo ô trước khi gửi nội dung đã đọc.
- Backend khóa bộ đề rồi kiểm tra Test đích và các ảnh/audio được tham chiếu trong kho `exam-assets`. Tham chiếu phải cùng Test, kỹ năng và form, có tệp trong kho và đúng kiểu MIME mà editor hỗ trợ (ảnh JPEG, PNG, WebP hoặc âm thanh MP3, WAV, M4A). Lỗi `EXAM_IMPORT_ASSET_INVALID` trả 400 và chỉ rõ trường. Tạo Test, tạo bản nháp hoặc bản sửa, ghi nội dung và ghi biên nhận trong cùng một giao dịch. Nếu lỗi, toàn bộ thay đổi được hoàn tác. Bản đang công khai giữ nguyên.
- API sinh `requestKey` từ bộ đề, ID Test, kỹ năng, form và nội dung đã chuẩn hóa. Với tệp kèm theo, khóa còn bao gồm trường đích, tên tệp và SHA-256 của nội dung, độc lập với thứ tự chọn tệp. Biên nhận cũ theo số thứ tự chỉ được dùng lại nếu ID Test khớp. Khi ID trong `expectedTest` không còn ở số Test đã chọn, API trả `409 EXAM_IMPORT_TARGET_CHANGED`. Gửi lại cùng nội dung vào cùng đích trả `replayed: true` cùng mã lượt nhập và mã bản đã ghi, kể cả khi đổi tên tệp Excel. `undoToken` có giá trị khi lần nhập còn có thể hoàn tác.
- `POST /admin/exam-sets/:id/imports/:requestKey/undo` nhận `{ undoToken }` và trả bộ đề sau hoàn tác. Backend từ chối nếu bản nháp đã thay đổi hoặc đã công khai. Các tệp cũ được giữ để phục vụ hoàn tác. Sau khi giao dịch thành công, máy chủ chỉ thu hồi tệp mới trên biên nhận đã xác thực nếu không còn tham chiếu trong đề, tài nguyên nhập hoặc bản sao phục vụ hoàn tác. Nếu kho lỗi, máy chủ kiểm tra lại và thử thêm một lần. Lỗi thu hồi không làm mất nội dung đã khôi phục. Vẫn có thể tải tệp trong trình soạn đề.
- Nếu chọn kèm tệp, trình duyệt gửi cùng endpoint bằng `multipart/form-data`. Trường `payload` là chuỗi JSON của nội dung nhập, mỗi phần tệp có khóa dạng `section_3_audio:27` với số dòng của sheet `Huong_dan`. Trình duyệt ghép tên ở cột B với tên tệp đã chuẩn hóa Unicode NFC, phân biệt hoa thường. Từ chối tệp thừa, thiếu, trùng tên hoặc sai loại. Máy chủ kiểm tra đích, dung lượng và chữ ký định dạng trước khi tải lên. Khi giao dịch thất bại, máy chủ thử dọn các đường dẫn vừa tạo sau khi xác nhận chưa ghi biên nhận. Việc ghi Storage nằm ngoài giao dịch PostgreSQL.
- Mẫu [Writing](../frontend/public/templates/mau-de-writing.xlsx) nhận `task_1_image` cho Academic. [Reading](../frontend/public/templates/mau-de-reading.xlsx) nhận `passage_1_image` đến `passage_3_image`. [Listening](../frontend/public/templates/mau-de-listening.xlsx) nhận `section_1_audio` đến `section_4_audio`. Một tệp mỗi trường, ảnh tối đa 5 MiB, tổng phần đính kèm tối đa 50 MiB. Để trống thì xử lý như mẫu cũ. Speaking chỉ nhập Excel.

## Lượt Listening và Reading

Gắn dưới `/api/learner`, yêu cầu vai trò Người học. Phương thức ghi phải đúng `Origin`. Lượt và kết quả chỉ có chủ sở hữu đọc hoặc cập nhật được.

| Endpoint | Mô tả |
|---|---|
| `GET /exam-skills/:id/listening`, `GET /exam-skills/:id/reading` | Đọc đề đang công khai. Phản hồi không có đáp án, giải thích, bằng chứng hay transcript. |
| `POST /lr-attempts/start` | Nhận `{clientAttemptId, examSkillId, mode, sections, limitMinutes}`. Tạo `IN_PROGRESS`, trả 201. Gửi lại cùng mã và cùng phiên bản/chế độ trả 200 với lượt cũ. Máy chủ tính 30 phút cho Thi thật Listening và 60 phút cho Thi thật Reading. Practice Listening chọn một section không giới hạn. Practice Reading có thể chọn nhiều passage và dùng mức 10, 15 hoặc 20 phút nhân số passage, hoặc `null` khi không giới hạn. |
| `GET /lr-attempts/:id/session` | Trả phiên bản, chế độ, phạm vi, giờ máy chủ, mốc bắt đầu, hạn, trạng thái và câu đã lưu. Nếu lượt còn giờ, kèm nội dung làm bài đúng phiên bản kể cả phiên bản đó đã ẩn hoặc lưu trữ. |
| `PATCH /lr-attempts/:id/answers` | Body `{changes: {"số câu": {previous, value}}}`. Chuỗi rỗng xóa câu trả lời. Các câu khác nhau được ghép. Nếu hai tab sửa cùng một câu, phản hồi giữ giá trị đã lưu, kèm số câu trong `conflicts`. Gửi lại cùng giá trị là an toàn. Sau hạn, phản hồi trạng thái đã chốt và giữ câu đã lưu trước hạn. |
| `POST /lr-attempts/:id/complete` | Chốt bản đã lưu bằng cùng bộ chấm với tác vụ hết giờ. `{timedOut: true}` chỉ được chốt khi đã đến hạn, nếu còn thời gian trả 409 `ATTEMPT_TIME_REMAINING`. Gọi lại trả cùng lượt đã chốt. |
| `GET /lr-attempts/:id` | Kết quả của chủ lượt đã hoàn thành gồm số đúng, tổng, band nếu có, từng câu kèm đáp án. |
| `GET /in-progress` | Danh sách lượt L/R còn hoạt động, gồm mã lượt, phiên bản, form, chế độ, toàn bộ phần đã chọn, số đã trả lời và tổng số câu. Practice không giới hạn cũng xuất hiện. |
| `POST /lr-attempts` | Tương thích đọc lại mã kết quả cho lượt đã nộp qua API cũ. Nếu chưa có kết quả, trả 409 `ATTEMPT_SESSION_REQUIRED` để trình duyệt tải lại luồng mới. |

Tác vụ backend chốt lượt đến hạn mỗi 5 giây và chạy ngay khi backend khởi động. Nộp tay và tác vụ khóa cùng lượt trước khi ghi. Giao dịch hoàn thành ghi cả `attempts` và `skill_attempts`. Dashboard, lịch hoạt động và Chi tiết Người học đếm lượt đã hoàn thành theo `attempts.id`. Riêng phần so với mục tiêu trên Dashboard đếm mỗi lượt Thi thật đủ phạm vi một lần. Luồng sử dụng schema hiện có sau SQL 26.
