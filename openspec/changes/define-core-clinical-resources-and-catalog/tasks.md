# Tasks — define-core-clinical-resources-and-catalog

Revision 01/12/2026: **0/29 tasks implementation hoàn thành**. Owner: chủ dự án/Codex local theo scope; bản sửa chờ review, không tự apply/commit/push/archive.

Mỗi task là lát cắt mục tiêu dưới khoảng2 giờ gồm verification nêu trong dòng; nếu lớn hơn tách trước khi thực hiện, không cộng thành cam kết tiến độ. Dependency/migration/authority xem design và DB manifest. Mỗi Use Case có unit tests qua fake port, DB-specific dùng PG18 thật. Chỉ đánh Done khi có actual evidence; fixture/AC còn ở kế hoạch là Not Run.

## 1. Domain và ports

- [ ] 1.1 Bed lifecycle/drain/retire invariants + unit tests. CAT-01
- [ ] 1.2 Machine/mobility/assignment effective ranges + unit tests. CAT-02
- [ ] 1.3 Employee qualification/capability/duty/pending invariants + unit tests. CAT-03 CAT-06
- [ ] 1.4 ProcedureVersion/phases/immutable identity + unit tests. CAT-04
- [ ] 1.5 Package/policy version/single active/cleanup>=2 invariants + unit tests. CAT-05
- [ ] 1.6 DiagnosisCode draft/approve/retire/history invariants + unit tests. CAT-07
- [ ] 1.7 Khai báo module repository scope và ResourceCommit/EmployeeDuty/DiagnosisCatalog/ResourceMetrics ports. CAT-01 CAT-02 CAT-03 CAT-05 CAT-06 CAT-07

## 2. Application

- [ ] 2.1 ManageBed create/update/drain/retire use cases và unit tests với fake scope. CAT-01
- [ ] 2.2 ManageMachine/assign/unassign use cases và unit tests giữ lịch sử/conflict. CAT-02
- [ ] 2.3 ManageEmployee/qualification use cases và unit tests quyền clinical/capability. CAT-03
- [ ] 2.4 RequestEmployeeDutyChange use case với public responsibilities reader, pending chặn mới + unit tests. CAT-06
- [ ] 2.5 PublishProcedureVersion use case và unit tests không đổi usage identity/history. CAT-04
- [ ] 2.6 ManagePackage/UpdateDispatchPolicy use cases và unit tests draft/approve/version. CAT-04 CAT-05
- [ ] 2.7 ManageDiagnosisCode use cases và unit tests role/retire/snapshot preservation. CAT-07

## 3. Infrastructure

- [ ] 3.1 Viết010_resources_catalog migration12 bảng theo manifest, hai assignment exclusions và single-active policy. CAT-01 CAT-02 CAT-05 CAT-07
- [ ] 3.2 Viết catalog repository mappings/scope trên cùng opaque tx; PG integration. CAT-01 CAT-02 CAT-04
- [ ] 3.3 Viết employee/duty/qualification repositories và audit event schemas; PG pending/optimistic tests. CAT-03 CAT-06
- [ ] 3.4 Viết public resource/diagnosis/metrics readers qua interfaces, không SQL join clinical internals. CAT-03 CAT-05 CAT-07
- [ ] 3.5 Seed synthetic 9 beds/desk/machines/3 procedures/7 packages, clinical DRAFT/inactive và employee OFF_DUTY; approve bằng tài khoản Medical Lead sau IAM020; không giả mã bệnh thật. CAT-01 CAT-04 CAT-05 CAT-06 CAT-07
- [ ] 3.6 Kiểm hai máy cùngbed/mộtmáy haibed contention, cleanup0 rejected và retire history trên PG18 thật. CAT-01 CAT-02 CAT-05

## 4. Bootstrap và HTTP

- [ ] 4.1 Wire repositories/ports/Use Cases ở container.ts, không nested tx/global repos. CAT-01 CAT-02 CAT-06
- [ ] 4.2 Resources CRUD routers/schemas và auth/action API tests. CAT-01 CAT-02 CAT-03
- [ ] 4.3 Duty PATCH200/202/409 và API tests pending/handoff/role/version. CAT-06
- [ ] 4.4 Catalog CRUD/approve/soft-retire routers và tests MEDICAL_LEAD-only approval. CAT-04 CAT-05 CAT-07

## 5. Frontend và kiểm chứng

- [ ] 5.1 Resources beds/machines UI và RTL thêm giường/retire/swap-history. CAT-01 CAT-02
- [ ] 5.2 EmployeeDutyStrip/Table ON/OFF/ON_BREAK/pending UI và RTL sync/restart/conflict. CAT-03 CAT-06
- [ ] 5.3 Procedure/package/policy editors và RTL draft/approve/cleanup guard. CAT-04 CAT-05
- [ ] 5.4 DiagnosisCodeEditor CRUD/retire/approval và RTL history/no auto rotation. CAT-07
- [ ] 5.5 Self-review/run checks và cập nhật evidence, không đóng toàn change từ migration-only. CAT-01 CAT-02 CAT-03 CAT-04 CAT-05 CAT-06 CAT-07
