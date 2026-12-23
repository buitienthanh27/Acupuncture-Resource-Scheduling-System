# OC-07 · Danh sách bảng, cột và khóa trên PostgreSQL 18

**23/12/2026 · Cấu trúc đã đo trong schema thử.** Xem [đánh giá luồng dữ liệu và kết quả thử](oc07-data-flow-2026-12-23.md). PostgreSQL 18.7, sau 010–062 trên nền 001, không đọc dữ liệu của phòng khám. Danh sách này lấy từ pg_class, pg_attribute và pg_constraint. Nhóm để dễ tra cứu, không đổi chủ sở hữu bảng trong kiến trúc.

33 bảng, 436 cột, 33 khóa chính, 90 khóa ngoại, 29 ràng buộc duy nhất, 6 ràng buộc loại trừ. Dấu `?` sau tên cột biểu thị cột cho phép NULL theo thuộc tính cột. Một số trạng thái yêu cầu có giá trị qua CHECK hoặc kiểm tra nghiệp vụ. Thuộc tính trong JSON và ID đa hình không được tính như khóa ngoại. Chỉ mục duy nhất có điều kiện và trigger được kiểm kê riêng trong báo cáo.

## Nguồn lực và cấu hình

### beds

`id`, `code`, `display_name`, `station_kind`, `room_zone`, `sort_order`, `admin_status`, `operational_status`, `last_cleaned_at?`, `version`, `retired_at?`, `created_at`, `updated_at`

- `PRIMARY KEY (id)`
- `UNIQUE (code)`

### machines

`current_bed_id?`, `storage_zone?`, `id`, `code`, `display_name`, `device_type`, `mobility_mode`, `admin_status`, `version`, `retired_at?`, `created_at`, `updated_at`

- `PRIMARY KEY (id)`
- `UNIQUE (code)`
- `FOREIGN KEY (current_bed_id) REFERENCES beds(id)`

### station_device_assignments

`id`, `bed_id`, `machine_id`, `effective_range`, `assignment_reason`, `assigned_by_user_id?`, `unassigned_by_user_id?`, `created_at`

- `PRIMARY KEY (id)`
- `FOREIGN KEY (assigned_by_user_id) REFERENCES users(id)`
- `FOREIGN KEY (bed_id) REFERENCES beds(id)`
- `FOREIGN KEY (machine_id) REFERENCES machines(id)`
- `FOREIGN KEY (unassigned_by_user_id) REFERENCES users(id)`
- `EXCLUDE USING gist (bed_id WITH =, effective_range WITH &&)`
- `EXCLUDE USING gist (machine_id WITH =, effective_range WITH &&)`

### employees

`inactive_at?`, `id`, `code`, `full_name`, `job_title`, `can_examine`, `can_treat_on_bed`, `max_concurrent_monitored_beds?`, `monitor_limit_approved_by?`, `monitor_limit_approved_at?`, `duty_status`, `pending_duty_status?`, `duty_updated_at`, `employment_status`, `version`, `created_at`, `updated_at`, `accepts_exam`, `accepts_treatment`

- `PRIMARY KEY (id)`
- `UNIQUE (code)`
- `FOREIGN KEY (monitor_limit_approved_by) REFERENCES users(id)`

### employee_work_windows

`employee_id`, `window_key`, `starts_at`, `ends_at`

- `PRIMARY KEY (employee_id, window_key)`
- `FOREIGN KEY (employee_id) REFERENCES employees(id)`
- `EXCLUDE USING gist (employee_id WITH =, tstzrange(starts_at, ends_at, '[)'::text) WITH &&)`

### employee_qualifications

`employee_id`, `procedure_id`, `can_perform_direct`, `can_perform_setup`, `can_monitor`, `can_perform_closeout`, `approved_by_user_id`, `approved_at`, `valid_from`, `valid_to?`

- `PRIMARY KEY (employee_id, procedure_id, valid_from)`
- `FOREIGN KEY (approved_by_user_id) REFERENCES users(id)`
- `FOREIGN KEY (employee_id) REFERENCES employees(id)`
- `FOREIGN KEY (procedure_id) REFERENCES procedures(id)`
- `EXCLUDE USING gist (employee_id WITH =, procedure_id WITH =, tstzrange(valid_from, valid_to, '[)'::text) WITH &&)`

### procedures

`id`, `code`, `display_name`, `active_version_id?`, `status`, `created_at`

- `PRIMARY KEY (id)`
- `UNIQUE (code)`
- `FOREIGN KEY (id, active_version_id) REFERENCES procedure_versions(procedure_id, id)`

### procedure_versions

`display_name`, `row_version`, `ended_at?`, `id`, `procedure_id`, `version_no`, `required_device_type?`, `steps_definition`, `total_minutes`, `approved_by_user_id?`, `approved_at?`, `status`

- `PRIMARY KEY (id)`
- `UNIQUE (procedure_id, id)`
- `UNIQUE (procedure_id, version_no)`
- `FOREIGN KEY (approved_by_user_id) REFERENCES users(id)`
- `FOREIGN KEY (procedure_id) REFERENCES procedures(id)`

### service_packages

`ended_at?`, `id`, `code`, `display_name`, `default_sessions?`, `default_sequence_mode`, `concurrent_pairs`, `status`, `approved_by_user_id?`, `approved_at?`, `version`, `row_version`, `sort_order`, `created_at`

- `PRIMARY KEY (id)`
- `UNIQUE (code, version)`
- `FOREIGN KEY (approved_by_user_id) REFERENCES users(id)`

### service_package_items

`package_id`, `procedure_id`, `default_order`

- `PRIMARY KEY (package_id, default_order)`
- `FOREIGN KEY (package_id) REFERENCES service_packages(id)`
- `FOREIGN KEY (procedure_id) REFERENCES procedures(id)`

### scheduling_policies

`retired_at?`, `row_version`, `ended_at?`, `id`, `version_no`, `initial_exam_minutes`, `bed_inter_procedure_minutes`, `bed_cleanup_turnover_minutes`, `staff_transition_minutes`, `portable_machine_move_minutes`, `concurrent_pairs`, `default_sequence_mode`, `search_budget_ms`, `online_horizon_minutes`, `max_candidate_evaluations`, `max_procedure_uses`, `procedure_return_days`, `diagnosis_review_after_sessions`, `is_active`, `approved_by_user_id?`, `approved_at?`, `created_at`

- `PRIMARY KEY (id)`
- `UNIQUE (version_no)`
- `FOREIGN KEY (approved_by_user_id) REFERENCES users(id)`

### diagnosis_codes

`ended_at?`, `id`, `code`, `display_name`, `status`, `approved_by_user_id?`, `approved_at?`, `version`, `row_version`, `retired_at?`, `created_at`

- `PRIMARY KEY (id)`
- `UNIQUE (code, version)`
- `FOREIGN KEY (approved_by_user_id) REFERENCES users(id)`

### clinic_operational_state

`calendar_version`, `id`, `dataset_id`, `intake_gate_status`, `dispatch_mode`, `tie_break_mode`, `wait_alert_bypasses`, `wait_alert_minutes`, `overdue_reminder_minutes`, `sequence_mode_override?`, `operating_calendar`, `active_window_key?`, `active_window_snapshot?`, `recovery_epoch`, `recovery_review_required`, `auto_resume_required`, `backup_min_free_gb?`, `backup_config_version`, `restored_as_of?`, `recovery_reviewed_at?`, `recovery_reviewed_by_user_id?`, `board_revision`, `config_version`, `updated_by_user_id?`, `updated_at`, `qr_enabled`, `record_drafts_enabled`, `history_import_enabled`, `simulation_enabled`, `service_values_enabled`, `allocation_enabled`

- `PRIMARY KEY (id)`
- `FOREIGN KEY (recovery_reviewed_by_user_id) REFERENCES users(id)`
- `FOREIGN KEY (updated_by_user_id) REFERENCES users(id)`

### service_prices

`id`, `kind`, `procedure_id?`, `machine_id?`, `version`, `effective`, `amount_vnd`, `created_by`, `created_at`, `correction_reason?`

- `PRIMARY KEY (id)`
- `UNIQUE NULLS NOT DISTINCT (kind, procedure_id, machine_id, version)`
- `FOREIGN KEY (created_by) REFERENCES users(id)`
- `FOREIGN KEY (machine_id) REFERENCES machines(id)`
- `FOREIGN KEY (procedure_id) REFERENCES procedures(id)`
- `EXCLUDE USING gist (kind WITH =, COALESCE(procedure_id, machine_id, '00000000-0000-0000-0000-000000000000'::uuid) WITH =, effective WITH &&)`

## Tài khoản, quyền và truy vết

### users

`id`, `username`, `password_hash`, `must_change_password`, `temporary_password_expires_at?`, `owner_recovery_code_hash?`, `owner_recovery_epoch?`, `display_name`, `employee_id?`, `is_active`, `failed_login_count`, `locked_until?`, `token_version`, `created_at`, `updated_at`

- `PRIMARY KEY (id)`
- `UNIQUE (employee_id)`
- `UNIQUE (username)`
- `FOREIGN KEY (employee_id) REFERENCES employees(id)`

### user_roles

`user_id`, `role_code`, `granted_at`, `granted_by_user_id?`

- `PRIMARY KEY (user_id, role_code)`
- `FOREIGN KEY (granted_by_user_id) REFERENCES users(id)`
- `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`

### user_positions

`user_id`, `position`, `employee_id?`, `medical_staff`, `permissions`, `granted_by`, `granted_at`

- `PRIMARY KEY (user_id, "position")`
- `FOREIGN KEY (employee_id) REFERENCES employees(id)`
- `FOREIGN KEY (granted_by) REFERENCES users(id)`
- `FOREIGN KEY (user_id) REFERENCES users(id)`

### user_sessions

`recovery_epoch`, `id`, `user_id`, `token_sha256`, `ip_address?`, `user_agent?`, `last_seen_at`, `expires_at`, `revoked_at?`, `created_at`, `workstation_id?`, `active_position?`, `permission_version?`

- `PRIMARY KEY (id)`
- `UNIQUE (token_sha256)`
- `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`
- `FOREIGN KEY (workstation_id) REFERENCES workstations(id)`

### workstations

`id`, `fingerprint`, `recovery_epoch`, `approved_by`, `approved_at`, `expires_at`, `revoked_by?`, `revoked_at?`

- `PRIMARY KEY (id)`
- `UNIQUE (fingerprint)`
- `FOREIGN KEY (approved_by) REFERENCES users(id)`
- `FOREIGN KEY (revoked_by) REFERENCES users(id)`

### idempotency_keys

`recovery_epoch`, `key`, `actor_user_id`, `endpoint`, `request_sha256`, `status_code`, `response_body`, `created_at`, `expires_at`

- `PRIMARY KEY (recovery_epoch, actor_user_id, key)`
- `FOREIGN KEY (actor_user_id) REFERENCES users(id)`

### audit_logs

`request_id?`, `id`, `occurred_at`, `actor_user_id?`, `actor_kind`, `actor_roles`, `action_code`, `entity_type`, `entity_id`, `reason?`, `before_state?`, `after_state?`, `ip_address?`

- `PRIMARY KEY (id)`
- `UNIQUE (request_id)`
- `FOREIGN KEY (actor_user_id) REFERENCES users(id)`

## Bệnh nhân và hồ sơ

### patients

`id`, `internal_code`, `external_ref_code?`, `history_review_required`, `display_name`, `birth_year?`, `gender?`, `phone_normalized?`, `notes_operational?`, `status`, `version`, `created_at`, `updated_at`

- `PRIMARY KEY (id)`
- `UNIQUE (external_ref_code)`
- `UNIQUE (internal_code)`

### patient_diagnoses

`id`, `patient_id`, `diagnosis_code_id`, `confirmed_by_employee_id`, `confirmed_by_user_id`, `verified_at`, `historical_evidence?`, `effective_from`, `effective_to?`, `reason`, `source_ref?`, `supersedes_id?`, `version`, `created_at`

- `PRIMARY KEY (id)`
- `UNIQUE (patient_id, id)`
- `FOREIGN KEY (confirmed_by_employee_id) REFERENCES employees(id)`
- `FOREIGN KEY (confirmed_by_user_id) REFERENCES users(id)`
- `FOREIGN KEY (diagnosis_code_id) REFERENCES diagnosis_codes(id)`
- `FOREIGN KEY (patient_id) REFERENCES patients(id)`
- `FOREIGN KEY (patient_id, supersedes_id) REFERENCES patient_diagnoses(patient_id, id)`

### treatment_courses

`id`, `patient_id`, `course_no`, `default_package_id?`, `total_sessions?`, `completed_sessions`, `initial_exam_done`, `last_primary_employee_id?`, `status`, `started_at`, `completed_at?`, `completed_by_user_id?`, `version`, `closure_decision?`, `record_completed_at?`, `record_completed_by?`, `discharge_recorded_at?`, `discharge_recorded_by?`

- `PRIMARY KEY (id)`
- `UNIQUE (patient_id, course_no)`
- `UNIQUE (patient_id, id)`
- `FOREIGN KEY (completed_by_user_id) REFERENCES users(id)`
- `FOREIGN KEY (default_package_id) REFERENCES service_packages(id)`
- `FOREIGN KEY (discharge_recorded_by) REFERENCES users(id)`
- `FOREIGN KEY (last_primary_employee_id) REFERENCES employees(id)`
- `FOREIGN KEY (patient_id) REFERENCES patients(id)`
- `FOREIGN KEY (record_completed_by) REFERENCES users(id)`

### visits

`id`, `patient_id`, `course_id`, `deferred_from_visit_id?`, `session_number_target`, `requires_initial_exam`, `external_verified_order?`, `external_order_evidence?`, `patient_diagnosis_id?`, `diagnosis_snapshot?`, `diagnosis_review?`, `course_overrun_ack?`, `intake_window_snapshot?`, `arrived_at`, `queued_for_bed_at?`, `bypass_count`, `wait_review_at?`, `wait_reason?`, `wait_requested_by?`, `status`, `is_retroactive_backfill`, `history_source_key?`, `history_fingerprint?`, `cancel_or_stop_reason?`, `counted_in_course?`, `course_counted_at?`, `checked_in_by_user_id`, `version`, `updated_at`, `bp_measured_at?`, `bp_recorded_at?`, `bp_actor_id?`, `bp_employee_id?`, `bp_systolic?`, `bp_diastolic?`

- `PRIMARY KEY (id)`
- `UNIQUE (deferred_from_visit_id)`
- `UNIQUE (id, course_id)`
- `UNIQUE (patient_id, id)`
- `FOREIGN KEY (bp_actor_id) REFERENCES users(id)`
- `FOREIGN KEY (bp_employee_id) REFERENCES employees(id)`
- `FOREIGN KEY (checked_in_by_user_id) REFERENCES users(id)`
- `FOREIGN KEY (course_id) REFERENCES treatment_courses(id)`
- `FOREIGN KEY (patient_id) REFERENCES patients(id)`
- `FOREIGN KEY (patient_id, course_id) REFERENCES treatment_courses(patient_id, id)`
- `FOREIGN KEY (patient_id, deferred_from_visit_id) REFERENCES visits(patient_id, id)`
- `FOREIGN KEY (patient_id, patient_diagnosis_id) REFERENCES patient_diagnoses(patient_id, id)`
- `FOREIGN KEY (wait_requested_by) REFERENCES users(id)`

### visit_work_assignments

`id`, `visit_id`, `position`, `recipient_id`, `assigned_by`, `assigned_at`, `version`, `status`, `ended_at?`

- `PRIMARY KEY (id)`
- `FOREIGN KEY (assigned_by) REFERENCES users(id)`
- `FOREIGN KEY (recipient_id) REFERENCES users(id)`
- `FOREIGN KEY (visit_id) REFERENCES visits(id)`

### course_record_queries

`id`, `course_id`, `visit_id`, `requested_by`, `requested_at`, `reason`, `signer_id`, `reply?`, `replied_at?`

- `PRIMARY KEY (id)`
- `FOREIGN KEY (requested_by) REFERENCES users(id)`
- `FOREIGN KEY (signer_id) REFERENCES users(id)`
- `FOREIGN KEY (visit_id, course_id) REFERENCES visits(id, course_id)`

### patient_day_limits

`patient_id`, `treatment_day`, `total`, `visit_id`, `actor_id`, `doctor_id`, `reason`, `confirmed_at`

- `PRIMARY KEY (patient_id, treatment_day, total)`
- `UNIQUE (visit_id)`
- `FOREIGN KEY (actor_id) REFERENCES users(id)`
- `FOREIGN KEY (doctor_id) REFERENCES employees(id)`
- `FOREIGN KEY (patient_id, visit_id) REFERENCES visits(patient_id, id)`

## Khám, chỉ định và thực hiện

### initial_examinations

`id`, `visit_id`, `course_id`, `exam_desk_id?`, `examiner_employee_id?`, `planned_range?`, `actual_started_at?`, `actual_completed_at?`, `status`, `confirmed_by_user_id?`, `result_snapshot?`, `version`

- `PRIMARY KEY (id)`
- `UNIQUE (visit_id)`
- `FOREIGN KEY (confirmed_by_user_id) REFERENCES users(id)`
- `FOREIGN KEY (exam_desk_id) REFERENCES beds(id)`
- `FOREIGN KEY (examiner_employee_id) REFERENCES employees(id)`
- `FOREIGN KEY (visit_id, course_id) REFERENCES visits(id, course_id)`

### treatment_orders

`id`, `visit_id`, `service_package_id?`, `package_snapshot?`, `sequence_mode`, `concurrent_pairs`, `reorder_permission?`, `ordered_items`, `version`, `clinical_review`, `confirmed_by_user_id`, `amended_at?`, `created_at`

- `PRIMARY KEY (id)`
- `UNIQUE (visit_id)`
- `UNIQUE (visit_id, id)`
- `FOREIGN KEY (confirmed_by_user_id) REFERENCES users(id)`
- `FOREIGN KEY (service_package_id) REFERENCES service_packages(id)`
- `FOREIGN KEY (visit_id) REFERENCES visits(id)`

### treatment_sessions

`id`, `visit_id`, `order_id`, `bed_id?`, `primary_employee_id`, `policy_id?`, `dispatch_source`, `dispatch_explanation`, `planned_start_at?`, `planned_treatment_end_at?`, `planned_bed_release_at?`, `actual_started_at?`, `actual_treatment_end_at?`, `cleanup_confirmed_at?`, `cleanup_confirmed_by?`, `treatment_outcome?`, `status`, `version`, `created_at`, `updated_at`

- `PRIMARY KEY (id)`
- `FOREIGN KEY (bed_id) REFERENCES beds(id)`
- `FOREIGN KEY (cleanup_confirmed_by) REFERENCES users(id)`
- `FOREIGN KEY (order_id) REFERENCES treatment_orders(id)`
- `FOREIGN KEY (policy_id) REFERENCES scheduling_policies(id)`
- `FOREIGN KEY (primary_employee_id) REFERENCES employees(id)`
- `FOREIGN KEY (visit_id) REFERENCES visits(id)`
- `FOREIGN KEY (visit_id, order_id) REFERENCES treatment_orders(visit_id, id)`

### treatment_session_steps

`id`, `session_id`, `procedure_version_id`, `procedure_id`, `method_snapshot`, `procedure_execution_id`, `order_item_id`, `sequence_no`, `step_kind`, `historical_participants?`, `assigned_employee_id?`, `monitor_employee_id?`, `machine_id?`, `planned_range?`, `actual_started_at?`, `actual_ended_at?`, `confirmed_by_user_id?`, `status`, `effective_segments`

- `PRIMARY KEY (id)`
- `UNIQUE (session_id, id)`
- `UNIQUE (session_id, sequence_no)`
- `FOREIGN KEY (assigned_employee_id) REFERENCES employees(id)`
- `FOREIGN KEY (confirmed_by_user_id) REFERENCES users(id)`
- `FOREIGN KEY (machine_id) REFERENCES machines(id)`
- `FOREIGN KEY (monitor_employee_id) REFERENCES employees(id)`
- `FOREIGN KEY (procedure_id, procedure_version_id) REFERENCES procedure_versions(procedure_id, id)`
- `FOREIGN KEY (session_id) REFERENCES treatment_sessions(id) ON DELETE CASCADE`

### resource_reservations

`id`, `resource_kind`, `resource_id`, `reservation_phase`, `initial_exam_id?`, `occupied_range`, `work_ended_at?`, `status`, `created_at`, `session_id?`, `session_step_id?`, `portable_move_id?`, `bed_contact_at?`, `unused_verified_by?`, `unused_verified_at?`, `bed_vacated_at?`, `cleanup_started_at?`, `cleanup_min_minutes?`, `cleanup_employee_id?`, `cleanup_confirmed_at?`, `cleanup_confirmed_by?`, `cleanup_pauses`

- `PRIMARY KEY (id)`
- `FOREIGN KEY (cleanup_confirmed_by) REFERENCES users(id)`
- `FOREIGN KEY (cleanup_employee_id) REFERENCES employees(id)`
- `FOREIGN KEY (initial_exam_id) REFERENCES initial_examinations(id)`
- `FOREIGN KEY (session_id) REFERENCES treatment_sessions(id)`
- `FOREIGN KEY (session_id, session_step_id) REFERENCES treatment_session_steps(session_id, id)`
- `FOREIGN KEY (unused_verified_by) REFERENCES users(id)`
- `EXCLUDE USING gist (resource_kind WITH =, resource_id WITH =, reservation_phase WITH =, occupied_range WITH &&) WHERE (status::text = 'ACTIVE'::text)`
