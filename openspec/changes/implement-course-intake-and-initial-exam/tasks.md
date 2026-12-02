# Tasks — implement-course-intake-and-initial-exam

Revision 01/12/2026: **0/29 tasks implementation hoàn thành**. Owner: chủ dự án/Codex local theo scope; bản sửa chờ review, không tự apply/commit/push/archive.

Mỗi task là lát cắt mục tiêu dưới khoảng2 giờ gồm verification nêu trong dòng; nếu lớn hơn tách trước khi thực hiện, không cộng thành cam kết tiến độ. Dependency/migration/authority xem design và DB manifest. Mỗi Use Case có unit tests qua fake port, DB-specific dùng PG18 thật. Chỉ đánh Done khi có actual evidence; fixture/AC còn ở kế hoạch là Not Run.

## 1. Domain và ports

- [ ] 1.1 Patient identity/duplicate checks và unit tests dữ liệu tối thiểu. INT-01
- [ ] 1.2 Course pending total NULL/active total/count invariants và unit tests. INT-02 INT-03
- [ ] 1.3 Visit/InitialExam/Order state transitions và unit tests Walk-in/exam/gate. INT-03 INT-04
- [ ] 1.4 PatientDiagnosis/effective history/review42 invariants và unit tests truthful confirmation. INT-06
- [ ] 1.5 MethodGuard usage DISTINCT execution/reset rules và unit tests count21/22. INT-05
- [ ] 1.6 MethodGuard alternate+7*24h boundary/no-reset course-version-employee và unit tests FIX-METHOD-01. INT-05
- [ ] 1.7 Khai báo ClinicalScope/UsageHistory/Diagnosis/Resource/Audit/Revision ports, no cross-owner SQL. INT-01 INT-03 INT-05 INT-06

## 2. Application

- [ ] 2.1 Create/Update/SearchPatient use cases + fake-port unit tests. INT-01
- [ ] 2.2 CSV dryRun/confirm use case + unit tests trùng/lỗi/rollback. INT-01
- [ ] 2.3 CheckInPatientVisit use case + unit tests courseNULL/external-verified/active-visit duplicate. INT-02 INT-03
- [ ] 2.4 ToggleIntakeGate/CancelWaitingVisit use cases + unit tests paused queue/không trừ buổi. INT-02 INT-04
- [ ] 2.5 StartInitialExam use case + unit tests desk/staff actual/calendar/duty. INT-03
- [ ] 2.6 CompleteInitialExam use case + unit tests clinical permission/package/total/eligibility. INT-03 INT-05 INT-06
- [ ] 2.7 Confirm/SupersedePatientDiagnosis use cases + unit tests source/reason/snapshot/review42. INT-06
- [ ] 2.8 GetMethodEligibility use case + unit tests reason/count/blockedUntil/patient scope. INT-05
- [ ] 2.9 Clinical usage guard hooks cho commit/start/historical correction + unit tests patient-lock contracts. INT-05

## 3. Infrastructure và migrations

- [ ] 3.1 Viết030_intake_diagnoses sáu bảng sau010/020, nullable pending total và FK/snapshots. INT-01 INT-02 INT-03 INT-06
- [ ] 3.2 Viết031_exam_reservations exam-only GiST phase, không placeholder session tables. INT-03
- [ ] 3.3 Pg patient/course/visit/order repositories + PG count/duplicate/history tests. INT-01 INT-02
- [ ] 3.4 Pg exam/actual desk+staff adapters + PG18 contention người khám kiêm điều trị. INT-03
- [ ] 3.5 Pg usage/diagnosis history readers và indexes, distinct execution/query/review tests. INT-05 INT-06
- [ ] 3.6 Kiểm upgrade path031-data ->040 không mất exam history; phối hợp OC-04 integration. INT-03

## 4. Bootstrap và presentation

- [ ] 4.1 Wire Use Cases/public ports ở container.ts, intake/exam schemas/routers. INT-01 INT-03 INT-04
- [ ] 4.2 Diagnosis/eligibility routers và tests role/PII/reason/source/version. INT-05 INT-06
- [ ] 4.3 API tests pending course -> exam complete -> queue, gate và retry/count once. INT-02 INT-03 INT-04

## 5. Frontend và kiểm chứng

- [ ] 5.1 Quick intake/search/CSV preview UI và RTL branches lầnđầu/táikhám. INT-01 INT-03
- [ ] 5.2 PatientDiagnosisHistory/clinical review form và RTL immutable snapshot/no auto code choice. INT-06
- [ ] 5.3 MethodEligibilityPanel count21/7day reason và RTL không client-side unlock. INT-05
- [ ] 5.4 Self-review/checks/evidence INT, runtime còn thiếu giữ Not Run. INT-01 INT-02 INT-03 INT-04 INT-05 INT-06
