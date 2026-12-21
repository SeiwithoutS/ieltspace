# IELTSpace – Mô hình cơ sở dữ liệu

Mỗi khối là một sơ đồ Mermaid độc lập. H73–H77 dùng cho mục 3.3. DB1–DB8 hiển thị các bảng và liên kết trong từng nhóm. Sơ đồ cuối có đầy đủ 94 khóa ngoại. Tên auth_users trong Mermaid đại diện cho auth.users. UK chỉ đánh dấu khóa duy nhất trên một cột.

## H73 – Đề thi, bài làm và chấm điểm

```mermaid
erDiagram
    direction TB
    exam_sets {
        uuid id PK
        text name 
    }
    exams {
        uuid id PK
        uuid exam_set_id FK
    }
    exam_skills {
        uuid id PK
        uuid exam_id FK
    }
    exam_sections {
        uuid id PK
        uuid exam_skill_id FK
    }
    question_groups {
        uuid id PK
        uuid section_id FK
    }
    questions {
        uuid id PK
        uuid question_group_id FK
    }
    users {
        uuid id PK
        text role 
    }
    attempts {
        uuid id PK
        uuid user_id FK
        uuid exam_id FK
    }
    skill_attempts {
        uuid id PK
        uuid attempt_id FK
        uuid exam_skill_id FK
    }
    submission_contents {
        uuid id PK
        uuid skill_attempt_id FK
        uuid section_id FK
    }
    ai_feedback_jobs {
        uuid id PK
        uuid skill_attempt_id FK
    }
    attempt_answers {
        uuid id PK
        uuid skill_attempt_id FK
        uuid question_id FK
    }
    support_credits {
        uuid id PK
        uuid user_id FK
    }
    grading_requests {
        uuid id PK
        uuid used_credit_id FK,UK
        uuid skill_attempt_id FK
    }
    grading_reviews {
        uuid id PK
        uuid grading_request_id FK,UK
    }
    grading_scores {
        uuid id PK
        uuid grading_review_id FK
        uuid criterion_id FK
    }
    rubric_criteria {
        uuid id PK
        uuid grading_rule_id FK
    }
    grading_rules {
        uuid id PK
        text skill 
    }
    exam_sets ||..o{ exams : "exam_set_id"
    exams ||..o{ exam_skills : "exam_id"
    exam_skills ||..o{ exam_sections : "exam_skill_id"
    exam_sections ||..o{ question_groups : "section_id"
    question_groups ||..o{ questions : "question_group_id"
    users ||..o{ support_credits : "user_id"
    users ||..o{ attempts : "user_id"
    exams ||..o{ attempts : "exam_id"
    attempts ||..o{ skill_attempts : "attempt_id"
    exam_skills ||..o{ skill_attempts : "exam_skill_id"
    skill_attempts ||..o{ submission_contents : "skill_attempt_id"
    exam_sections ||..o{ submission_contents : "section_id"
    questions ||..o{ attempt_answers : "question_id"
    support_credits ||..o| grading_requests : "used_credit_id"
    grading_requests ||..o| grading_reviews : "grading_request_id"
    grading_reviews ||..o{ grading_scores : "grading_review_id"
    rubric_criteria ||..o{ grading_scores : "criterion_id"
    grading_rules ||..o{ rubric_criteria : "grading_rule_id"
    skill_attempts ||..o{ grading_requests : "skill_attempt_id"
    skill_attempts ||..o{ ai_feedback_jobs : "skill_attempt_id"
    skill_attempts ||..o{ attempt_answers : "skill_attempt_id"
```

## H74 – Phiên bản kỹ năng

```mermaid
erDiagram
    direction TB
    exam_skills {
        uuid id PK
        uuid exam_id FK
        text skill FK
        integer version_number 
        text status 
    }
    exams {
        uuid id PK
        uuid exam_set_id FK
        text title 
    }
    exam_sections {
        uuid id PK
        uuid exam_skill_id FK
        text section_skill FK
        integer order_no 
        text section_type 
    }
    listening_transcription_jobs {
        uuid id PK
        uuid skill_id FK
        integer section_no 
        text audio_path 
        text status 
    }
    skill_attempts {
        uuid id PK
        uuid exam_skill_id FK
        uuid attempt_id FK
        text mode 
        text status 
    }
    ai_feedback_jobs {
        uuid id PK
        uuid exam_skill_id FK
        uuid skill_attempt_id FK
        text mode 
        text status 
    }
    exams ||..o{ exam_skills : "exam_id"
    exam_skills ||..o{ exam_sections : "exam_skill_id"
    exam_skills ||..o{ exam_sections : "exam_skill_id, section_skill"
    exam_skills ||..o{ listening_transcription_jobs : "skill_id"
    exam_skills ||..o{ skill_attempts : "exam_skill_id"
    exam_skills ||..o{ ai_feedback_jobs : "exam_skill_id"
```

## H75 – Lượt làm theo kỹ năng

```mermaid
erDiagram
    direction TB
    attempt_section_states {
        uuid id PK
        uuid skill_attempt_id FK
        uuid section_id FK
        text status 
        timestamptz started_at 
        timestamptz completed_at 
    }
    skill_attempts {
        uuid id PK
        uuid attempt_id FK
        uuid exam_skill_id FK
        uuid section_id FK
        text status 
        numeric band_score  "numeric(2,1)"
    }
    attempt_answers {
        uuid id PK
        uuid skill_attempt_id FK
        uuid question_id FK
        jsonb answer_data 
        numeric earned_score 
        integer correct_count 
    }
    submission_contents {
        uuid id PK
        uuid skill_attempt_id FK
        uuid section_id FK
        text question_key 
        text text_content 
        text audio_path 
    }
    grading_requests {
        uuid id PK
        uuid skill_attempt_id FK
        uuid used_credit_id FK,UK
        text status 
        timestamptz requested_at 
        uuid teacher_id FK
    }
    ai_feedback_jobs {
        uuid id PK
        uuid skill_attempt_id FK
        uuid exam_skill_id FK
        uuid used_credit_id FK,UK
        text mode 
        text status 
    }
    skill_attempts ||..o{ attempt_section_states : "skill_attempt_id"
    skill_attempts ||..o{ attempt_answers : "skill_attempt_id"
    skill_attempts ||..o{ grading_requests : "skill_attempt_id"
    skill_attempts ||..o{ submission_contents : "skill_attempt_id"
    skill_attempts ||..o{ ai_feedback_jobs : "skill_attempt_id"
```

## H76 – Lượt hỗ trợ và hoàn lượt

```mermaid
erDiagram
    direction TB
    ai_feedback_jobs {
        uuid id PK
        uuid used_credit_id FK,UK
        text mode 
    }
    support_credits {
        uuid id PK
        uuid user_id FK
        text credit_type 
    }
    grading_requests {
        uuid id PK
        uuid used_credit_id FK,UK
        uuid skill_attempt_id FK
    }
    credit_refunds {
        uuid id PK
        uuid bonus_credit_id FK,UK
        uuid grading_request_id FK,UK
    }
    grading_reviews {
        uuid id PK
        uuid grading_request_id FK,UK
        uuid teacher_id FK
    }
    support_credits |o..o| ai_feedback_jobs : "used_credit_id"
    support_credits ||..o| grading_requests : "used_credit_id"
    support_credits |o..o| credit_refunds : "bonus_credit_id"
    grading_requests ||..o| grading_reviews : "grading_request_id"
    grading_requests ||..o| credit_refunds : "grading_request_id"
```

## H77 – Bộ từ và lịch sử ôn tập

```mermaid
erDiagram
    direction TB
    vocabulary_sets {
        uuid id PK
        text name 
        text status 
    }
    vocabulary_set_items {
        uuid id PK
        uuid set_id FK
        uuid vocabulary_id FK
    }
    vocabularies {
        uuid id PK
        text word 
        text status 
    }
    flashcard_sessions {
        uuid id PK
        uuid set_id FK
        uuid user_id FK
        text status 
    }
    flashcard_session_items {
        uuid id PK
        uuid session_id FK
        uuid vocabulary_id FK
        text self_rating 
    }
    vocabulary_notes {
        uuid id PK
        uuid vocabulary_id FK
        uuid user_id FK
    }
    favorite_vocabularies {
        uuid id PK
        uuid vocabulary_id FK
        uuid user_id FK
    }
    vocabulary_sets ||..o{ vocabulary_set_items : "set_id"
    vocabularies ||..o{ vocabulary_set_items : "vocabulary_id"
    vocabulary_sets |o..o{ flashcard_sessions : "set_id"
    flashcard_sessions ||..o{ flashcard_session_items : "session_id"
    vocabularies ||..o{ vocabulary_notes : "vocabulary_id"
    vocabularies ||..o{ flashcard_session_items : "vocabulary_id"
    vocabularies ||..o{ favorite_vocabularies : "vocabulary_id"
```

## DB1 – Tài khoản và phân quyền

```mermaid
erDiagram
    direction TB
    users {
        uuid id PK
        uuid auth_user_id FK,UK
        text full_name 
        text display_name 
        text email 
        text avatar_url 
        text role 
        text status 
        timestamptz created_at 
        timestamptz updated_at 
        timestamptz deleted_at 
        boolean must_change_password 
    }
    teacher_permissions {
        uuid id PK
        uuid teacher_id FK
        text skill 
        integer max_pending 
        boolean is_accepting 
        text status 
        timestamptz last_assigned_at 
        timestamptz updated_at 
    }
    staff_invitations {
        uuid user_id PK,FK
        uuid invited_by FK
        text token_digest UK
        timestamptz expires_at 
        timestamptz sent_at 
        boolean writing 
        boolean speaking 
        integer max_pending 
    }
    user_login_events {
        uuid id PK
        uuid user_id FK
        text method 
        text session_digest UK
        timestamptz created_at 
    }
    admin_action_codes {
        uuid id PK
        uuid actor_id FK
        text code_digest 
        timestamptz created_at 
        timestamptz expires_at 
        smallint failed_attempts 
        timestamptz consumed_at 
    }
    account_deletion_jobs {
        uuid user_id PK,FK
        uuid auth_user_id 
        text avatar_reference 
        text[] recordings 
        uuid lease_id 
        timestamptz lease_until 
        timestamptz completed_at 
    }
    users ||..o{ teacher_permissions : "teacher_id"
    users ||--o| staff_invitations : "user_id"
    users ||..o{ staff_invitations : "invited_by"
    users ||..o{ user_login_events : "user_id"
    users ||..o{ admin_action_codes : "actor_id"
    users ||--o| account_deletion_jobs : "user_id"
```

## DB2 – Bộ đề và câu hỏi

```mermaid
erDiagram
    direction TB
    exam_set_categories {
        uuid id PK
        text code UK
        text name 
        integer order_no 
        uuid created_by FK
        timestamptz created_at 
        timestamptz updated_at 
    }
    exam_sets {
        uuid id PK
        text name 
        text description 
        text cover_url 
        text status 
        uuid created_by FK
        timestamptz created_at 
        timestamptz updated_at 
        timestamptz published_at 
        uuid category_id FK
    }
    exams {
        uuid id PK
        uuid exam_set_id FK
        text title 
        text description 
        uuid created_by FK
        timestamptz created_at 
        timestamptz updated_at 
        integer order_no 
    }
    exam_skills {
        uuid id PK
        text skill FK
        integer duration_minutes 
        uuid band_scale_id FK
        uuid grading_rule_id FK
        uuid exam_id FK
        text form FK
        integer version_number 
        text status 
        uuid created_by FK
        timestamptz created_at 
        timestamptz published_at 
        timestamptz updated_at 
    }
    exam_sections {
        uuid id PK
        uuid exam_skill_id FK
        text title 
        text section_type 
        text instruction 
        jsonb content 
        jsonb transcript 
        text audio_path 
        text image_path 
        integer order_no 
        jsonb config 
        text section_skill FK
    }
    question_groups {
        uuid id PK
        uuid section_id FK
        text title 
        text question_type 
        text instruction 
        jsonb content 
        text audio_path 
        text image_path 
        integer order_no 
        jsonb config 
        integer question_from 
        integer question_to 
    }
    questions {
        uuid id PK
        uuid question_group_id FK
        jsonb content 
        text question_type 
        integer answer_count 
        numeric max_score 
        jsonb explanation 
        integer order_no 
        integer number_from 
        integer number_to 
    }
    question_options {
        uuid id PK
        uuid question_id FK
        text label 
        text content 
        integer order_no 
    }
    question_answers {
        uuid id PK
        uuid question_id FK,UK
        jsonb accepted_answers 
        jsonb matching_rule 
        jsonb evidence 
    }
    listening_transcription_jobs {
        uuid id PK
        uuid actor_id FK
        uuid skill_id FK
        integer section_no 
        text audio_path 
        text status 
        jsonb paragraphs 
        timestamptz created_at 
    }
    exam_set_categories ||..o{ exam_sets : "category_id"
    exam_sets ||..o{ exams : "exam_set_id"
    exams ||..o{ exam_skills : "exam_id"
    exam_skills ||..o{ exam_sections : "exam_skill_id"
    exam_skills ||..o{ exam_sections : "exam_skill_id, section_skill"
    exam_sections ||..o{ question_groups : "section_id"
    question_groups ||..o{ questions : "question_group_id"
    questions ||..o{ question_options : "question_id"
    questions ||..o| question_answers : "question_id"
    exam_skills ||..o{ listening_transcription_jobs : "skill_id"
```

## DB3 – Thang điểm và tiêu chí

```mermaid
erDiagram
    direction TB
    band_scales {
        uuid id PK
        text name 
        text skill 
        integer version 
        jsonb conversion_rules 
        text form 
    }
    grading_rules {
        uuid id PK
        text name 
        text skill 
        text assessment_scope 
        integer version 
        jsonb aggregation_rules 
        jsonb rounding_rules 
    }
    rubric_criteria {
        uuid id PK
        uuid grading_rule_id FK
        text name 
        text description 
        numeric weight 
        numeric min_score 
        numeric max_score 
        numeric score_step 
        integer order_no 
    }
    grading_rules ||..o{ rubric_criteria : "grading_rule_id"
```

## DB4 – Lượt làm và bài nộp

```mermaid
erDiagram
    direction TB
    attempts {
        uuid id PK
        uuid user_id FK
        text attempt_type 
        jsonb selected_scope 
        text status 
        timestamptz started_at 
        timestamptz completed_at 
        uuid exam_id FK
        uuid client_attempt_id 
    }
    skill_attempts {
        uuid id PK
        uuid attempt_id FK
        uuid exam_skill_id FK
        uuid section_id FK
        uuid question_group_id FK
        text status 
        timestamptz started_at 
        timestamptz deadline_at 
        timestamptz completed_at 
        integer duration_seconds 
        integer correct_count 
        integer total_questions 
        numeric accuracy  "numeric(5,2)"
        numeric band_score  "numeric(2,1)"
        uuid band_scale_id FK
        uuid grading_rule_id FK
        timestamptz initial_expires_at 
        timestamptz content_expires_at 
        text content_status 
        timestamptz content_deleted_at 
        text mode 
        integer time_limit_minutes 
    }
    attempt_section_states {
        uuid id PK
        uuid skill_attempt_id FK
        uuid section_id FK
        text status 
        timestamptz started_at 
        timestamptz completed_at 
        timestamptz listening_started_at 
        timestamptz recording_started_at 
        timestamptz recording_locked_at 
    }
    attempt_answers {
        uuid id PK
        uuid skill_attempt_id FK
        uuid question_id FK
        jsonb answer_data 
        numeric earned_score 
        integer correct_count 
        timestamptz updated_at 
    }
    submission_contents {
        uuid id PK
        uuid skill_attempt_id FK
        uuid section_id FK
        text text_content 
        text audio_path 
        text file_type 
        bigint file_size 
        numeric audio_duration 
        text recording_status 
        timestamptz updated_at 
        text question_key 
    }
    attempts ||..o{ skill_attempts : "attempt_id"
    skill_attempts ||..o{ attempt_section_states : "skill_attempt_id"
    skill_attempts ||..o{ attempt_answers : "skill_attempt_id"
    skill_attempts ||..o{ submission_contents : "skill_attempt_id"
```

## DB5 – Lượt hỗ trợ và chấm bài

```mermaid
erDiagram
    direction TB
    support_credits {
        uuid id PK
        uuid user_id FK
        text credit_type 
        date week_start 
        timestamptz valid_from 
        timestamptz expires_at 
        timestamptz used_at 
        timestamptz created_at 
        smallint weekly_slot 
    }
    grading_requests {
        uuid id PK
        uuid skill_attempt_id FK
        uuid used_credit_id FK,UK
        text status 
        timestamptz requested_at 
        timestamptz assignment_deadline 
        uuid teacher_id FK
        timestamptz assigned_at 
        text cancel_reason 
        text cancel_note 
        timestamptz cancelled_at 
        uuid cancelled_by FK
    }
    grading_reviews {
        uuid id PK
        uuid grading_request_id FK,UK
        uuid teacher_id FK
        uuid grading_rule_id FK
        text status 
        numeric overall_score  "numeric(2,1)"
        text general_comment 
        timestamptz updated_at 
        timestamptz published_at 
    }
    grading_scores {
        uuid id PK
        uuid grading_review_id FK
        uuid criterion_id FK
        text assessment_scope 
        uuid section_id FK
        numeric score  "numeric(2,1)"
        text comment 
    }
    credit_refunds {
        uuid id PK
        uuid grading_request_id FK,UK
        uuid bonus_credit_id FK,UK
        text status 
        timestamptz created_at 
        timestamptz refunded_at 
        text error_message 
    }
    ai_feedback_jobs {
        uuid id PK
        uuid skill_attempt_id FK
        uuid exam_skill_id FK
        uuid rubric_rule_id FK
        text mode 
        integer[] sections 
        text status 
        jsonb details 
        integer revision 
        timestamptz created_at 
        timestamptz updated_at 
        timestamptz lease_until 
        integer run_count 
        uuid used_credit_id FK,UK
        jsonb previous_transcript 
        jsonb transcript_rows 
        jsonb retained_band 
    }
    ai_feedback_gemini_cooldowns {
        text project PK
        text model PK
        timestamptz retry_at 
    }
    ai_feedback_gemini_budget {
        boolean singleton PK
        integer reserved_requests 
        integer reserved_tokens 
        integer reserved_audio_seconds 
        bigint reported_tokens 
    }
    support_credits ||..o| grading_requests : "used_credit_id"
    grading_requests ||..o| grading_reviews : "grading_request_id"
    grading_reviews ||..o{ grading_scores : "grading_review_id"
    grading_requests ||..o| credit_refunds : "grading_request_id"
    support_credits |o..o| credit_refunds : "bonus_credit_id"
    support_credits |o..o| ai_feedback_jobs : "used_credit_id"
```

## DB6 – Từ vựng và tiến độ

```mermaid
erDiagram
    direction TB
    vocabulary_sets {
        uuid id PK
        text name 
        text description 
        text status 
        timestamptz created_at 
        timestamptz updated_at 
    }
    vocabulary_set_drafts {
        uuid set_id PK,FK
        integer revision 
        jsonb content 
        uuid updated_by FK
        timestamptz updated_at 
    }
    vocabularies {
        uuid id PK
        text word 
        text phonetic 
        jsonb definitions 
        text audio_url 
        jsonb sources 
        timestamptz fetched_at 
        text status 
        timestamptz created_at 
        timestamptz updated_at 
    }
    vocabulary_set_items {
        uuid id PK
        uuid set_id FK
        uuid vocabulary_id FK
        integer order_no 
    }
    vocabulary_image_assets {
        uuid id PK
        text bucket 
        text object_key 
        text mime_type 
        integer size_bytes 
        text source 
        text state 
        timestamptz created_at 
    }
    favorite_vocabularies {
        uuid id PK
        uuid user_id FK
        uuid vocabulary_id FK
        timestamptz created_at 
    }
    vocabulary_notes {
        uuid id PK
        uuid user_id FK
        uuid vocabulary_id FK
        text content 
        timestamptz updated_at 
    }
    flashcard_sessions {
        uuid id PK
        uuid user_id FK
        text source_type 
        uuid set_id FK
        integer total_cards 
        integer minimum_cards 
        integer reviewed_count 
        text status 
        boolean is_qualified 
        timestamptz started_at 
        timestamptz completed_at 
        text title 
        text finish_reason 
        integer elapsed_seconds 
    }
    flashcard_session_items {
        uuid id PK
        uuid session_id FK
        uuid vocabulary_id FK
        integer order_no 
        boolean is_reviewed 
        text self_rating 
        timestamptz reviewed_at 
    }
    study_goals {
        uuid id PK
        uuid user_id FK
        numeric overall_target  "numeric(2,1)"
        numeric listening_target  "numeric(2,1)"
        numeric reading_target  "numeric(2,1)"
        numeric writing_target  "numeric(2,1)"
        numeric speaking_target  "numeric(2,1)"
        integer daily_session_target 
        timestamptz effective_from 
    }
    learner_checkins {
        uuid user_id PK,FK
        timestamptz checked_in_at 
        date checkin_date PK
    }
    learning_activities {
        uuid id PK
        uuid user_id FK
        text activity_type 
        uuid attempt_id FK,UK
        uuid flashcard_session_id FK,UK
        timestamptz completed_at 
        date activity_date 
    }
    vocabulary_sets ||--o| vocabulary_set_drafts : "set_id"
    vocabulary_sets ||..o{ vocabulary_set_items : "set_id"
    vocabularies ||..o{ vocabulary_set_items : "vocabulary_id"
    vocabularies ||..o{ favorite_vocabularies : "vocabulary_id"
    vocabularies ||..o{ vocabulary_notes : "vocabulary_id"
    vocabulary_sets |o..o{ flashcard_sessions : "set_id"
    flashcard_sessions ||..o{ flashcard_session_items : "session_id"
    vocabularies ||..o{ flashcard_session_items : "vocabulary_id"
    flashcard_sessions |o..o| learning_activities : "flashcard_session_id"
```

## DB7 – Bài mẫu và nhập liệu

```mermaid
erDiagram
    direction TB
    sample_answers {
        uuid id PK
        text title 
        text skill 
        text sample_type 
        text topic 
        text prompt 
        text content 
        uuid exam_id FK
        uuid section_id FK
        text status 
        uuid created_by FK
        timestamptz created_at 
        timestamptz updated_at 
        jsonb published_payload 
        integer published_revision 
        timestamptz published_at 
    }
    sample_answer_drafts {
        uuid sample_id PK,FK
        integer revision 
        jsonb payload 
        uuid updated_by FK
        timestamptz updated_at 
    }
    sample_media_assets {
        uuid id PK
        uuid sample_id FK
        text kind 
        text bucket 
        text path 
        text original_name 
        text mime_type 
        integer size_bytes 
        text state 
        uuid created_by FK
        timestamptz created_at 
    }
    sample_import_receipts {
        uuid request_key PK
        uuid created_by FK
        text payload_hash 
        text file_name 
        jsonb result 
        timestamptz created_at 
    }
    import_batches {
        uuid id PK
        uuid request_key UK
        text import_type 
        text file_name 
        text temporary_path 
        text status 
        integer total_records 
        integer valid_records 
        integer error_records 
        uuid created_by FK
        timestamptz created_at 
        timestamptz completed_at 
        uuid exam_id FK
        text skill 
        text form 
        jsonb exam_receipt 
    }
    import_assets {
        uuid id PK
        uuid batch_id FK
        text file_name 
        text storage_path 
        text file_type 
        bigint file_size 
        text status 
    }
    import_errors {
        uuid id PK
        uuid batch_id FK
        text sheet_name 
        integer row_number 
        text field_name 
        text severity 
        text message 
    }
    sample_answers ||--o| sample_answer_drafts : "sample_id"
    sample_answers ||..o{ sample_media_assets : "sample_id"
    import_batches ||..o{ import_assets : "batch_id"
    import_batches ||..o{ import_errors : "batch_id"
```

## DB8 – Thông báo, hỗ trợ và vận hành

```mermaid
erDiagram
    direction TB
    announcements {
        uuid id PK
        uuid created_by FK
        uuid request_id 
        text title 
        text content 
        text audience 
        text status 
        integer revision 
        timestamptz scheduled_at 
        timestamptz sent_at 
        integer recipient_count 
        timestamptz created_at 
    }
    notifications {
        uuid id PK
        uuid recipient_id FK
        text event_key 
        text type 
        text title 
        text content 
        text reference_type 
        uuid reference_id 
        timestamptz created_at 
        timestamptz read_at 
    }
    notification_settings {
        text event_type PK
        text title_template 
        text body_template 
        boolean enabled 
        integer lead_hours 
        integer revision 
        uuid updated_by FK
        timestamptz updated_at 
    }
    support_reports {
        uuid id PK
        uuid owner_id FK
        uuid request_id 
        text content 
        text status 
        text reply 
        integer revision 
        timestamptz created_at 
        timestamptz updated_at 
    }
    support_report_updates {
        uuid report_id PK,FK
        integer revision PK
        uuid actor_id FK
        text previous_status 
        text status 
        text reply 
        timestamptz created_at 
    }
    audit_logs {
        uuid id PK
        uuid actor_id FK
        text actor_type 
        text action 
        text entity_type 
        uuid entity_id 
        jsonb change_data 
        text reason 
        timestamptz created_at 
    }
    system_settings {
        text key PK
        jsonb value 
        text description 
        timestamptz updated_at 
        uuid updated_by FK
    }
    support_reports ||--o{ support_report_updates : "report_id"
```

## Toàn bộ lược đồ và liên kết với Auth

```mermaid
erDiagram
    direction TB
    users {
        uuid id PK
        uuid auth_user_id FK,UK
        text full_name 
        text display_name 
        text email 
        text avatar_url 
        text role 
        text status 
        timestamptz created_at 
        timestamptz updated_at 
        timestamptz deleted_at 
        boolean must_change_password 
    }
    teacher_permissions {
        uuid id PK
        uuid teacher_id FK
        text skill 
        integer max_pending 
        boolean is_accepting 
        text status 
        timestamptz last_assigned_at 
        timestamptz updated_at 
    }
    staff_invitations {
        uuid user_id PK,FK
        uuid invited_by FK
        text token_digest UK
        timestamptz expires_at 
        timestamptz sent_at 
        boolean writing 
        boolean speaking 
        integer max_pending 
    }
    user_login_events {
        uuid id PK
        uuid user_id FK
        text method 
        text session_digest UK
        timestamptz created_at 
    }
    admin_action_codes {
        uuid id PK
        uuid actor_id FK
        text code_digest 
        timestamptz created_at 
        timestamptz expires_at 
        smallint failed_attempts 
        timestamptz consumed_at 
    }
    account_deletion_jobs {
        uuid user_id PK,FK
        uuid auth_user_id 
        text avatar_reference 
        text[] recordings 
        uuid lease_id 
        timestamptz lease_until 
        timestamptz completed_at 
    }
    exam_set_categories {
        uuid id PK
        text code UK
        text name 
        integer order_no 
        uuid created_by FK
        timestamptz created_at 
        timestamptz updated_at 
    }
    exam_sets {
        uuid id PK
        text name 
        text description 
        text cover_url 
        text status 
        uuid created_by FK
        timestamptz created_at 
        timestamptz updated_at 
        timestamptz published_at 
        uuid category_id FK
    }
    exams {
        uuid id PK
        uuid exam_set_id FK
        text title 
        text description 
        uuid created_by FK
        timestamptz created_at 
        timestamptz updated_at 
        integer order_no 
    }
    exam_skills {
        uuid id PK
        text skill FK
        integer duration_minutes 
        uuid band_scale_id FK
        uuid grading_rule_id FK
        uuid exam_id FK
        text form FK
        integer version_number 
        text status 
        uuid created_by FK
        timestamptz created_at 
        timestamptz published_at 
        timestamptz updated_at 
    }
    exam_sections {
        uuid id PK
        uuid exam_skill_id FK
        text title 
        text section_type 
        text instruction 
        jsonb content 
        jsonb transcript 
        text audio_path 
        text image_path 
        integer order_no 
        jsonb config 
        text section_skill FK
    }
    question_groups {
        uuid id PK
        uuid section_id FK
        text title 
        text question_type 
        text instruction 
        jsonb content 
        text audio_path 
        text image_path 
        integer order_no 
        jsonb config 
        integer question_from 
        integer question_to 
    }
    questions {
        uuid id PK
        uuid question_group_id FK
        jsonb content 
        text question_type 
        integer answer_count 
        numeric max_score 
        jsonb explanation 
        integer order_no 
        integer number_from 
        integer number_to 
    }
    question_options {
        uuid id PK
        uuid question_id FK
        text label 
        text content 
        integer order_no 
    }
    question_answers {
        uuid id PK
        uuid question_id FK,UK
        jsonb accepted_answers 
        jsonb matching_rule 
        jsonb evidence 
    }
    listening_transcription_jobs {
        uuid id PK
        uuid actor_id FK
        uuid skill_id FK
        integer section_no 
        text audio_path 
        text status 
        jsonb paragraphs 
        timestamptz created_at 
    }
    band_scales {
        uuid id PK
        text name 
        text skill 
        integer version 
        jsonb conversion_rules 
        text form 
    }
    grading_rules {
        uuid id PK
        text name 
        text skill 
        text assessment_scope 
        integer version 
        jsonb aggregation_rules 
        jsonb rounding_rules 
    }
    rubric_criteria {
        uuid id PK
        uuid grading_rule_id FK
        text name 
        text description 
        numeric weight 
        numeric min_score 
        numeric max_score 
        numeric score_step 
        integer order_no 
    }
    attempts {
        uuid id PK
        uuid user_id FK
        text attempt_type 
        jsonb selected_scope 
        text status 
        timestamptz started_at 
        timestamptz completed_at 
        uuid exam_id FK
        uuid client_attempt_id 
    }
    skill_attempts {
        uuid id PK
        uuid attempt_id FK
        uuid exam_skill_id FK
        uuid section_id FK
        uuid question_group_id FK
        text status 
        timestamptz started_at 
        timestamptz deadline_at 
        timestamptz completed_at 
        integer duration_seconds 
        integer correct_count 
        integer total_questions 
        numeric accuracy  "numeric(5,2)"
        numeric band_score  "numeric(2,1)"
        uuid band_scale_id FK
        uuid grading_rule_id FK
        timestamptz initial_expires_at 
        timestamptz content_expires_at 
        text content_status 
        timestamptz content_deleted_at 
        text mode 
        integer time_limit_minutes 
    }
    attempt_section_states {
        uuid id PK
        uuid skill_attempt_id FK
        uuid section_id FK
        text status 
        timestamptz started_at 
        timestamptz completed_at 
        timestamptz listening_started_at 
        timestamptz recording_started_at 
        timestamptz recording_locked_at 
    }
    attempt_answers {
        uuid id PK
        uuid skill_attempt_id FK
        uuid question_id FK
        jsonb answer_data 
        numeric earned_score 
        integer correct_count 
        timestamptz updated_at 
    }
    submission_contents {
        uuid id PK
        uuid skill_attempt_id FK
        uuid section_id FK
        text text_content 
        text audio_path 
        text file_type 
        bigint file_size 
        numeric audio_duration 
        text recording_status 
        timestamptz updated_at 
        text question_key 
    }
    support_credits {
        uuid id PK
        uuid user_id FK
        text credit_type 
        date week_start 
        timestamptz valid_from 
        timestamptz expires_at 
        timestamptz used_at 
        timestamptz created_at 
        smallint weekly_slot 
    }
    grading_requests {
        uuid id PK
        uuid skill_attempt_id FK
        uuid used_credit_id FK,UK
        text status 
        timestamptz requested_at 
        timestamptz assignment_deadline 
        uuid teacher_id FK
        timestamptz assigned_at 
        text cancel_reason 
        text cancel_note 
        timestamptz cancelled_at 
        uuid cancelled_by FK
    }
    grading_reviews {
        uuid id PK
        uuid grading_request_id FK,UK
        uuid teacher_id FK
        uuid grading_rule_id FK
        text status 
        numeric overall_score  "numeric(2,1)"
        text general_comment 
        timestamptz updated_at 
        timestamptz published_at 
    }
    grading_scores {
        uuid id PK
        uuid grading_review_id FK
        uuid criterion_id FK
        text assessment_scope 
        uuid section_id FK
        numeric score  "numeric(2,1)"
        text comment 
    }
    credit_refunds {
        uuid id PK
        uuid grading_request_id FK,UK
        uuid bonus_credit_id FK,UK
        text status 
        timestamptz created_at 
        timestamptz refunded_at 
        text error_message 
    }
    ai_feedback_jobs {
        uuid id PK
        uuid skill_attempt_id FK
        uuid exam_skill_id FK
        uuid rubric_rule_id FK
        text mode 
        integer[] sections 
        text status 
        jsonb details 
        integer revision 
        timestamptz created_at 
        timestamptz updated_at 
        timestamptz lease_until 
        integer run_count 
        uuid used_credit_id FK,UK
        jsonb previous_transcript 
        jsonb transcript_rows 
        jsonb retained_band 
    }
    ai_feedback_gemini_cooldowns {
        text project PK
        text model PK
        timestamptz retry_at 
    }
    ai_feedback_gemini_budget {
        boolean singleton PK
        integer reserved_requests 
        integer reserved_tokens 
        integer reserved_audio_seconds 
        bigint reported_tokens 
    }
    vocabulary_sets {
        uuid id PK
        text name 
        text description 
        text status 
        timestamptz created_at 
        timestamptz updated_at 
    }
    vocabulary_set_drafts {
        uuid set_id PK,FK
        integer revision 
        jsonb content 
        uuid updated_by FK
        timestamptz updated_at 
    }
    vocabularies {
        uuid id PK
        text word 
        text phonetic 
        jsonb definitions 
        text audio_url 
        jsonb sources 
        timestamptz fetched_at 
        text status 
        timestamptz created_at 
        timestamptz updated_at 
    }
    vocabulary_set_items {
        uuid id PK
        uuid set_id FK
        uuid vocabulary_id FK
        integer order_no 
    }
    vocabulary_image_assets {
        uuid id PK
        text bucket 
        text object_key 
        text mime_type 
        integer size_bytes 
        text source 
        text state 
        timestamptz created_at 
    }
    favorite_vocabularies {
        uuid id PK
        uuid user_id FK
        uuid vocabulary_id FK
        timestamptz created_at 
    }
    vocabulary_notes {
        uuid id PK
        uuid user_id FK
        uuid vocabulary_id FK
        text content 
        timestamptz updated_at 
    }
    flashcard_sessions {
        uuid id PK
        uuid user_id FK
        text source_type 
        uuid set_id FK
        integer total_cards 
        integer minimum_cards 
        integer reviewed_count 
        text status 
        boolean is_qualified 
        timestamptz started_at 
        timestamptz completed_at 
        text title 
        text finish_reason 
        integer elapsed_seconds 
    }
    flashcard_session_items {
        uuid id PK
        uuid session_id FK
        uuid vocabulary_id FK
        integer order_no 
        boolean is_reviewed 
        text self_rating 
        timestamptz reviewed_at 
    }
    study_goals {
        uuid id PK
        uuid user_id FK
        numeric overall_target  "numeric(2,1)"
        numeric listening_target  "numeric(2,1)"
        numeric reading_target  "numeric(2,1)"
        numeric writing_target  "numeric(2,1)"
        numeric speaking_target  "numeric(2,1)"
        integer daily_session_target 
        timestamptz effective_from 
    }
    learner_checkins {
        uuid user_id PK,FK
        timestamptz checked_in_at 
        date checkin_date PK
    }
    learning_activities {
        uuid id PK
        uuid user_id FK
        text activity_type 
        uuid attempt_id FK,UK
        uuid flashcard_session_id FK,UK
        timestamptz completed_at 
        date activity_date 
    }
    sample_answers {
        uuid id PK
        text title 
        text skill 
        text sample_type 
        text topic 
        text prompt 
        text content 
        uuid exam_id FK
        uuid section_id FK
        text status 
        uuid created_by FK
        timestamptz created_at 
        timestamptz updated_at 
        jsonb published_payload 
        integer published_revision 
        timestamptz published_at 
    }
    sample_answer_drafts {
        uuid sample_id PK,FK
        integer revision 
        jsonb payload 
        uuid updated_by FK
        timestamptz updated_at 
    }
    sample_media_assets {
        uuid id PK
        uuid sample_id FK
        text kind 
        text bucket 
        text path 
        text original_name 
        text mime_type 
        integer size_bytes 
        text state 
        uuid created_by FK
        timestamptz created_at 
    }
    sample_import_receipts {
        uuid request_key PK
        uuid created_by FK
        text payload_hash 
        text file_name 
        jsonb result 
        timestamptz created_at 
    }
    import_batches {
        uuid id PK
        uuid request_key UK
        text import_type 
        text file_name 
        text temporary_path 
        text status 
        integer total_records 
        integer valid_records 
        integer error_records 
        uuid created_by FK
        timestamptz created_at 
        timestamptz completed_at 
        uuid exam_id FK
        text skill 
        text form 
        jsonb exam_receipt 
    }
    import_assets {
        uuid id PK
        uuid batch_id FK
        text file_name 
        text storage_path 
        text file_type 
        bigint file_size 
        text status 
    }
    import_errors {
        uuid id PK
        uuid batch_id FK
        text sheet_name 
        integer row_number 
        text field_name 
        text severity 
        text message 
    }
    announcements {
        uuid id PK
        uuid created_by FK
        uuid request_id 
        text title 
        text content 
        text audience 
        text status 
        integer revision 
        timestamptz scheduled_at 
        timestamptz sent_at 
        integer recipient_count 
        timestamptz created_at 
    }
    notifications {
        uuid id PK
        uuid recipient_id FK
        text event_key 
        text type 
        text title 
        text content 
        text reference_type 
        uuid reference_id 
        timestamptz created_at 
        timestamptz read_at 
    }
    notification_settings {
        text event_type PK
        text title_template 
        text body_template 
        boolean enabled 
        integer lead_hours 
        integer revision 
        uuid updated_by FK
        timestamptz updated_at 
    }
    support_reports {
        uuid id PK
        uuid owner_id FK
        uuid request_id 
        text content 
        text status 
        text reply 
        integer revision 
        timestamptz created_at 
        timestamptz updated_at 
    }
    support_report_updates {
        uuid report_id PK,FK
        integer revision PK
        uuid actor_id FK
        text previous_status 
        text status 
        text reply 
        timestamptz created_at 
    }
    audit_logs {
        uuid id PK
        uuid actor_id FK
        text actor_type 
        text action 
        text entity_type 
        uuid entity_id 
        jsonb change_data 
        text reason 
        timestamptz created_at 
    }
    system_settings {
        text key PK
        jsonb value 
        text description 
        timestamptz updated_at 
        uuid updated_by FK
    }
    auth_users {
        uuid id PK
    }
    auth_users |o..o| users : "auth_user_id"
    users ||..o{ teacher_permissions : "teacher_id"
    users ||--o| staff_invitations : "user_id"
    users ||..o{ staff_invitations : "invited_by"
    users ||..o{ user_login_events : "user_id"
    users ||..o{ admin_action_codes : "actor_id"
    users ||--o| account_deletion_jobs : "user_id"
    users |o..o{ exam_set_categories : "created_by"
    users |o..o{ exam_sets : "created_by"
    exam_set_categories ||..o{ exam_sets : "category_id"
    users |o..o{ exams : "created_by"
    exam_sets ||..o{ exams : "exam_set_id"
    band_scales |o..o{ exam_skills : "band_scale_id"
    grading_rules |o..o{ exam_skills : "grading_rule_id"
    exams ||..o{ exam_skills : "exam_id"
    users |o..o{ exam_skills : "created_by"
    band_scales |o..o{ exam_skills : "band_scale_id, skill, form"
    exam_skills ||..o{ exam_sections : "exam_skill_id"
    exam_skills ||..o{ exam_sections : "exam_skill_id, section_skill"
    exam_sections ||..o{ question_groups : "section_id"
    question_groups ||..o{ questions : "question_group_id"
    questions ||..o{ question_options : "question_id"
    questions ||..o| question_answers : "question_id"
    users ||..o{ listening_transcription_jobs : "actor_id"
    exam_skills ||..o{ listening_transcription_jobs : "skill_id"
    grading_rules ||..o{ rubric_criteria : "grading_rule_id"
    exams ||..o{ attempts : "exam_id"
    users ||..o{ attempts : "user_id"
    question_groups |o..o{ skill_attempts : "question_group_id"
    exam_sections |o..o{ skill_attempts : "section_id"
    attempts ||..o{ skill_attempts : "attempt_id"
    band_scales |o..o{ skill_attempts : "band_scale_id"
    exam_skills ||..o{ skill_attempts : "exam_skill_id"
    grading_rules |o..o{ skill_attempts : "grading_rule_id"
    skill_attempts ||..o{ attempt_section_states : "skill_attempt_id"
    exam_sections ||..o{ attempt_section_states : "section_id"
    skill_attempts ||..o{ attempt_answers : "skill_attempt_id"
    questions ||..o{ attempt_answers : "question_id"
    skill_attempts ||..o{ submission_contents : "skill_attempt_id"
    exam_sections ||..o{ submission_contents : "section_id"
    users ||..o{ support_credits : "user_id"
    users |o..o{ grading_requests : "cancelled_by"
    skill_attempts ||..o{ grading_requests : "skill_attempt_id"
    users |o..o{ grading_requests : "teacher_id"
    support_credits ||..o| grading_requests : "used_credit_id"
    grading_rules ||..o{ grading_reviews : "grading_rule_id"
    grading_requests ||..o| grading_reviews : "grading_request_id"
    users ||..o{ grading_reviews : "teacher_id"
    exam_sections |o..o{ grading_scores : "section_id"
    grading_reviews ||..o{ grading_scores : "grading_review_id"
    rubric_criteria ||..o{ grading_scores : "criterion_id"
    grading_requests ||..o| credit_refunds : "grading_request_id"
    support_credits |o..o| credit_refunds : "bonus_credit_id"
    skill_attempts ||..o{ ai_feedback_jobs : "skill_attempt_id"
    exam_skills ||..o{ ai_feedback_jobs : "exam_skill_id"
    support_credits |o..o| ai_feedback_jobs : "used_credit_id"
    grading_rules |o..o{ ai_feedback_jobs : "rubric_rule_id"
    users |o..o{ vocabulary_set_drafts : "updated_by"
    vocabulary_sets ||--o| vocabulary_set_drafts : "set_id"
    vocabulary_sets ||..o{ vocabulary_set_items : "set_id"
    vocabularies ||..o{ vocabulary_set_items : "vocabulary_id"
    vocabularies ||..o{ favorite_vocabularies : "vocabulary_id"
    users ||..o{ favorite_vocabularies : "user_id"
    vocabularies ||..o{ vocabulary_notes : "vocabulary_id"
    users ||..o{ vocabulary_notes : "user_id"
    vocabulary_sets |o..o{ flashcard_sessions : "set_id"
    users ||..o{ flashcard_sessions : "user_id"
    flashcard_sessions ||..o{ flashcard_session_items : "session_id"
    vocabularies ||..o{ flashcard_session_items : "vocabulary_id"
    users ||..o{ study_goals : "user_id"
    users ||--o{ learner_checkins : "user_id"
    users ||..o{ learning_activities : "user_id"
    flashcard_sessions |o..o| learning_activities : "flashcard_session_id"
    attempts |o..o| learning_activities : "attempt_id"
    exams |o..o{ sample_answers : "exam_id"
    exam_sections |o..o{ sample_answers : "section_id"
    users |o..o{ sample_answers : "created_by"
    users ||..o{ sample_answer_drafts : "updated_by"
    sample_answers ||--o| sample_answer_drafts : "sample_id"
    users ||..o{ sample_media_assets : "created_by"
    sample_answers ||..o{ sample_media_assets : "sample_id"
    users ||..o{ sample_import_receipts : "created_by"
    exams |o..o{ import_batches : "exam_id"
    users |o..o{ import_batches : "created_by"
    import_batches ||..o{ import_assets : "batch_id"
    import_batches ||..o{ import_errors : "batch_id"
    users ||..o{ announcements : "created_by"
    users ||..o{ notifications : "recipient_id"
    users ||..o{ notification_settings : "updated_by"
    users ||..o{ support_reports : "owner_id"
    support_reports ||--o{ support_report_updates : "report_id"
    users ||..o{ support_report_updates : "actor_id"
    users |o..o{ audit_logs : "actor_id"
    users |o..o{ system_settings : "updated_by"
```
