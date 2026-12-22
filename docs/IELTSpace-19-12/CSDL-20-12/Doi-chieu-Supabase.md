# Đối chiếu mục 3.3 với Supabase ngày 20/12/2026

Đã kiểm tra siêu dữ liệu PostgreSQL qua kết nối của dự án trong giao dịch chỉ đọc. Phạm vi là bảng thường trong lược đồ public. Không đọc dữ liệu cá nhân hoặc nội dung bài làm. Bản đối chiếu văn bản là mục 3.3 trong báo cáo lưu tại máy, gồm các Bảng 3.6 đến 3.13.

## Kết quả

| Nội dung | Kết quả |
|---|---|
| Tên bảng và cột | Khớp 58 bảng và 496 cột. |
| Khóa chính | Khớp 58 khóa chính, có 3 khóa chính ghép. |
| Khóa ngoại | Khớp 94 ràng buộc, trong đó 93 liên kết nội bộ và 1 liên kết tới auth.users. Hai khóa ngoại ghép được tính theo ràng buộc, không tính theo số cột. |
| Tính duy nhất | Có 41 ràng buộc UNIQUE. Khi kiểm tra số lượng liên kết, cần xem thêm các chỉ mục duy nhất có điều kiện. |
| Tài khoản | users.auth_user_id cho phép NULL và có ràng buộc duy nhất. Khóa chính của hồ sơ là users.id. |
| Nguồn sơ đồ | 13 trang draw.io. Các trang DB1–DB8 chứa toàn bộ cột, kiểu, khả năng nhận NULL và bảng tra khóa ngoại, kể cả liên kết sang nhóm khác. Tệp Mermaid có 14 khối gồm 5 hình, 8 nhóm và 1 sơ đồ toàn lược đồ. |

## Đánh giá hình

| Tiêu chí | Tối đa | Trước | Sau | Căn cứ |
|---|---:|---:|---:|---|
| Khớp với lược đồ | 4 | 3,6 | 3,9 | Đối chiếu từng tên cột và đích khóa ngoại đã vẽ. Hai bảng liên kết bằng hai khóa ngoại vẫn chỉ xuất hiện một lần trong hình. |
| Ký hiệu quan hệ | 2,5 | 1,5 | 2,4 | Ký hiệu chân quạ ở hai đầu, phân biệt 1, 0..1 và 0..N, có chú giải trong từng hình. |
| Chi tiết nghiệp vụ | 2 | 1,3 | 1,8 | Bổ sung bảng trung gian, chấm AI theo chế độ, liên kết hoàn lượt và điều kiện duy nhất. |
| Bố cục và khả năng đọc | 1,5 | 1,1 | 1,3 | Đường gấp khúc vuông góc, nền sáng, cùng phong cách tiêu đề với mẫu MilktyWay. Hình 3.73 chứa 18 bảng nên chữ nhỏ hơn các hình chi tiết. |
| **Tổng** | **10** | **7,5** | **9,4** | Tự đánh giá theo các tiêu chí trên, chưa có điểm của giảng viên. |

Đây là ERD quan hệ. Phần trình bày tham khảo mẫu sơ đồ lớp MilktyWay v3. Mỗi ô thể hiện một bảng và các cột được chọn. Các đầu nối thể hiện số bản ghi có thể liên kết. Màu sắc chỉ hỗ trợ phân nhóm trong từng hình. Các ràng buộc về trạng thái cần đọc cùng phần chữ.

| Hình | Điểm cần đọc |
|---|---|
| 3.73 | Đường từ đề đến bài làm, từ bài làm đến câu trả lời và các nguồn chấm. Hình tổng quan lược bớt liên kết phụ. |
| 3.74 | exam_sections có khóa đơn và khóa ghép cùng trỏ tới exam_skills. Cặp (exam_skill_id, section_skill) phải trùng (id, skill) của phiên bản được chọn. |
| 3.75 | Một lượt có thể có nhiều yêu cầu trong lịch sử. Chỉ mục one_active_request giới hạn một yêu cầu đang chờ hoặc đã giao. Chỉ mục one_completed_request giới hạn một yêu cầu hoàn thành. AI dùng khóa duy nhất (skill_attempt_id, mode). |
| 3.76 | Yêu cầu chấm giáo viên bắt buộc dùng lượt. Với AI, chế độ SPEAKING_RETRANSCRIPTION bắt buộc để trống used_credit_id. Giao dịch hoàn ở trạng thái COMPLETED phải có bonus_credit_id và refunded_at. Mỗi ràng buộc duy nhất áp dụng trong từng bảng. |
| 3.77 | Một bộ có nhiều mục từ thông qua vocabulary_set_items. Phiên ôn có thể không gắn với bộ cụ thể. Ghi chú và yêu thích lưu riêng theo từng người học. |

## Cách xem

Trong Word, chọn thẻ Review để duyệt 10 đoạn đề xuất. Mỗi đoạn gồm một phần xóa và một phần thêm. Năm hình đã được thay trực tiếp trong tệp Word. Bản PDF hiển thị kết quả nếu chấp nhận các đề xuất. Các số [8], [9], [10], [11] tham chiếu danh mục tài liệu của báo cáo gốc.

Trong draw.io, dùng các trang 3.73 đến 3.77 cho báo cáo, DB1 đến DB8 để tra cứu. Mermaid tự bố trí khi kết xuất nên vị trí các bảng có thể khác draw.io.

## Tra cứu 94 khóa ngoại

Số dòng cha được tính trên một dòng con. Số dòng con được tính trên một dòng cha. Khoảng giá trị được xét theo khả năng nhận NULL và tính duy nhất của khóa, chưa áp dụng các giới hạn riêng theo trạng thái.

| Bảng con | Cột tham chiếu | Đích | Số dòng cha | Số dòng con |
|---|---|---|---:|---:|
| users | auth_user_id | auth.users (id) | 0..1 | 0..1 |
| teacher_permissions | teacher_id | users (id) | 1 | 0..N |
| staff_invitations | user_id | users (id) | 1 | 0..1 |
| staff_invitations | invited_by | users (id) | 1 | 0..N |
| user_login_events | user_id | users (id) | 1 | 0..N |
| admin_action_codes | actor_id | users (id) | 1 | 0..N |
| account_deletion_jobs | user_id | users (id) | 1 | 0..1 |
| exam_set_categories | created_by | users (id) | 0..1 | 0..N |
| exam_sets | created_by | users (id) | 0..1 | 0..N |
| exam_sets | category_id | exam_set_categories (id) | 1 | 0..N |
| exams | created_by | users (id) | 0..1 | 0..N |
| exams | exam_set_id | exam_sets (id) | 1 | 0..N |
| exam_skills | band_scale_id | band_scales (id) | 0..1 | 0..N |
| exam_skills | grading_rule_id | grading_rules (id) | 0..1 | 0..N |
| exam_skills | exam_id | exams (id) | 1 | 0..N |
| exam_skills | created_by | users (id) | 0..1 | 0..N |
| exam_skills | band_scale_id, skill, form | band_scales (id, skill, form) | 0..1 | 0..N |
| exam_sections | exam_skill_id | exam_skills (id) | 1 | 0..N |
| exam_sections | exam_skill_id, section_skill | exam_skills (id, skill) | 1 | 0..N |
| question_groups | section_id | exam_sections (id) | 1 | 0..N |
| questions | question_group_id | question_groups (id) | 1 | 0..N |
| question_options | question_id | questions (id) | 1 | 0..N |
| question_answers | question_id | questions (id) | 1 | 0..1 |
| listening_transcription_jobs | actor_id | users (id) | 1 | 0..N |
| listening_transcription_jobs | skill_id | exam_skills (id) | 1 | 0..N |
| rubric_criteria | grading_rule_id | grading_rules (id) | 1 | 0..N |
| attempts | exam_id | exams (id) | 1 | 0..N |
| attempts | user_id | users (id) | 1 | 0..N |
| skill_attempts | question_group_id | question_groups (id) | 0..1 | 0..N |
| skill_attempts | section_id | exam_sections (id) | 0..1 | 0..N |
| skill_attempts | attempt_id | attempts (id) | 1 | 0..N |
| skill_attempts | band_scale_id | band_scales (id) | 0..1 | 0..N |
| skill_attempts | exam_skill_id | exam_skills (id) | 1 | 0..N |
| skill_attempts | grading_rule_id | grading_rules (id) | 0..1 | 0..N |
| attempt_section_states | skill_attempt_id | skill_attempts (id) | 1 | 0..N |
| attempt_section_states | section_id | exam_sections (id) | 1 | 0..N |
| attempt_answers | skill_attempt_id | skill_attempts (id) | 1 | 0..N |
| attempt_answers | question_id | questions (id) | 1 | 0..N |
| submission_contents | skill_attempt_id | skill_attempts (id) | 1 | 0..N |
| submission_contents | section_id | exam_sections (id) | 1 | 0..N |
| support_credits | user_id | users (id) | 1 | 0..N |
| grading_requests | cancelled_by | users (id) | 0..1 | 0..N |
| grading_requests | skill_attempt_id | skill_attempts (id) | 1 | 0..N |
| grading_requests | teacher_id | users (id) | 0..1 | 0..N |
| grading_requests | used_credit_id | support_credits (id) | 1 | 0..1 |
| grading_reviews | grading_rule_id | grading_rules (id) | 1 | 0..N |
| grading_reviews | grading_request_id | grading_requests (id) | 1 | 0..1 |
| grading_reviews | teacher_id | users (id) | 1 | 0..N |
| grading_scores | section_id | exam_sections (id) | 0..1 | 0..N |
| grading_scores | grading_review_id | grading_reviews (id) | 1 | 0..N |
| grading_scores | criterion_id | rubric_criteria (id) | 1 | 0..N |
| credit_refunds | grading_request_id | grading_requests (id) | 1 | 0..1 |
| credit_refunds | bonus_credit_id | support_credits (id) | 0..1 | 0..1 |
| ai_feedback_jobs | skill_attempt_id | skill_attempts (id) | 1 | 0..N |
| ai_feedback_jobs | exam_skill_id | exam_skills (id) | 1 | 0..N |
| ai_feedback_jobs | used_credit_id | support_credits (id) | 0..1 | 0..1 |
| ai_feedback_jobs | rubric_rule_id | grading_rules (id) | 0..1 | 0..N |
| vocabulary_set_drafts | updated_by | users (id) | 0..1 | 0..N |
| vocabulary_set_drafts | set_id | vocabulary_sets (id) | 1 | 0..1 |
| vocabulary_set_items | set_id | vocabulary_sets (id) | 1 | 0..N |
| vocabulary_set_items | vocabulary_id | vocabularies (id) | 1 | 0..N |
| favorite_vocabularies | vocabulary_id | vocabularies (id) | 1 | 0..N |
| favorite_vocabularies | user_id | users (id) | 1 | 0..N |
| vocabulary_notes | vocabulary_id | vocabularies (id) | 1 | 0..N |
| vocabulary_notes | user_id | users (id) | 1 | 0..N |
| flashcard_sessions | set_id | vocabulary_sets (id) | 0..1 | 0..N |
| flashcard_sessions | user_id | users (id) | 1 | 0..N |
| flashcard_session_items | session_id | flashcard_sessions (id) | 1 | 0..N |
| flashcard_session_items | vocabulary_id | vocabularies (id) | 1 | 0..N |
| study_goals | user_id | users (id) | 1 | 0..N |
| learner_checkins | user_id | users (id) | 1 | 0..N |
| learning_activities | user_id | users (id) | 1 | 0..N |
| learning_activities | flashcard_session_id | flashcard_sessions (id) | 0..1 | 0..1 |
| learning_activities | attempt_id | attempts (id) | 0..1 | 0..1 |
| sample_answers | exam_id | exams (id) | 0..1 | 0..N |
| sample_answers | section_id | exam_sections (id) | 0..1 | 0..N |
| sample_answers | created_by | users (id) | 0..1 | 0..N |
| sample_answer_drafts | updated_by | users (id) | 1 | 0..N |
| sample_answer_drafts | sample_id | sample_answers (id) | 1 | 0..1 |
| sample_media_assets | created_by | users (id) | 1 | 0..N |
| sample_media_assets | sample_id | sample_answers (id) | 1 | 0..N |
| sample_import_receipts | created_by | users (id) | 1 | 0..N |
| import_batches | exam_id | exams (id) | 0..1 | 0..N |
| import_batches | created_by | users (id) | 0..1 | 0..N |
| import_assets | batch_id | import_batches (id) | 1 | 0..N |
| import_errors | batch_id | import_batches (id) | 1 | 0..N |
| announcements | created_by | users (id) | 1 | 0..N |
| notifications | recipient_id | users (id) | 1 | 0..N |
| notification_settings | updated_by | users (id) | 1 | 0..N |
| support_reports | owner_id | users (id) | 1 | 0..N |
| support_report_updates | report_id | support_reports (id) | 1 | 0..N |
| support_report_updates | actor_id | users (id) | 1 | 0..N |
| audit_logs | actor_id | users (id) | 0..1 | 0..N |
| system_settings | updated_by | users (id) | 0..1 | 0..N |
