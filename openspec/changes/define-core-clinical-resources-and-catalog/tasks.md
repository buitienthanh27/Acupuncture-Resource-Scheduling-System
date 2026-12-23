# Tasks — define-core-clinical-resources-and-catalog

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

20/12/2026 · **50/50 tasks**. Đã kiểm bổ sung 2.14 trên giao diện, API và PostgreSQL 18.7 cách ly. [Tạo nhân viên và chuyển Nghỉ](../../../Docs/process/records.md#desk-employee-creation-20261220).

18/12/2026 · **49/49 tasks** đã kiểm tại máy, gồm R3.1 sau mốc 48/48. [Triển khai local theo phê duyệt](../../../Docs/process/records.md#oc01-approved-oc02-start-20261217). Đã lưu cùng OC-03 ở [mốc 62152a0](../../../Docs/process/records.md#oc02-oc03-checkpoint-20261217). Chưa push hoặc archive.

Mỗi task là lát cắt mục tiêu dưới khoảng2 giờ gồm verification nêu trong dòng; nếu lớn hơn tách trước khi thực hiện, không cộng thành cam kết tiến độ. Dependency/migration/authority xem design và DB manifest. Mỗi Use Case có unit tests qua fake port, DB-specific dùng PG18 thật. Chỉ đánh Done khi có actual evidence; fixture/AC còn ở kế hoạch là Not Run.

[Thiết kế UI qua Google Stitch](../../../Docs/design/stitch/README.md) · Trước từng phần giao diện, gửi prompt, phong cách và mẫu. Chờ chủ dự án gửi thiết kế tương ứng rồi rà UX trước khi code UI. Các việc độc lập giữ thứ tự theo phụ thuộc.

## 1. Domain và ports

- [x] 1.1 Bed lifecycle/drain/retire invariants + unit tests. CAT-01
- [x] 1.2 Machine/mobility/assignment effective ranges + unit tests. CAT-02
- [x] 1.3 Kiểm năng lực, duty, pending, trần cá nhân chưa duyệt/0/khác nhau và hạ trần dưới tải thực. CAT-03 CAT-06
- [x] 1.4 ProcedureVersion/phases/immutable identity + unit tests. CAT-04
- [x] 1.5 Package/policy version/single active/đệm vệ sinh theo phiên bản (khởi tạo 2 phút) invariants + unit tests. CAT-05
- [x] 1.6 DiagnosisCode draft/approve/retire/history invariants + unit tests. CAT-07
- [x] 1.7 Khai báo module repository scope và ResourceCommit/EmployeeDuty/DiagnosisCatalog/ResourceMetrics ports. CAT-01 CAT-02 CAT-03 CAT-05 CAT-06 CAT-07

- [x] 1.8 Dated OperatingWindow/calendar/cutoff/snapshot invariants và unit tests không kế thừa OPEN qua ngày. CAT-08
- [x] 1.9 Kiểm ma trận bốn kỹ năng, khoảng hiệu lực liền nhau, có khoảng trống và chỉ có quyền giám sát. CAT-03

## 2. Application

- [x] 2.1 ManageBed create/update/drain/retire use cases và unit tests với fake scope. CAT-01
- [x] 2.2 ManageMachine/assign/unassign use cases và unit tests giữ lịch sử/conflict. CAT-02
- [x] 2.3 ManageEmployee và duyệt trần theo người, kiểm quyền OWNER/ADMIN, khóa, version, audit và đánh giá lại PLANNED. CAT-03
- [x] 2.4 RequestEmployeeDutyChange use case với public responsibilities reader, pending chặn mới + unit tests. CAT-06
- [x] 2.5 PublishProcedureVersion use case và unit tests không đổi usage identity/history. CAT-04
- [x] 2.6 ManagePackage/UpdateDispatchPolicy use cases và unit tests draft/approve/version. CAT-04 CAT-05
- [x] 2.7 ManageDiagnosisCode use cases và unit tests role/retire/snapshot preservation. CAT-07

- [x] 2.8 ManageOperatingCalendar và OperatingWindowPort thuần DTO/opaque tx, unit tests future-only/version/audit. CAT-08
- [x] 2.9 Duyệt lịch sử năng lực và kiểm hai lần gia hạn cạnh tranh, kiểm đúng thẩm quyền. CAT-03
- [x] 2.10 Công bố gói và mã bệnh có phiên bản, ngừng dùng thông báo sau commit, không ghi trực tiếp sang clinical. CAT-04 CAT-07
- [x] 2.11 Đọc bản danh mục và nhân viên theo mốc lịch sử qua cổng công khai, tách khỏi lựa chọn hiện hành. Thử mã đã ngừng và mốc không đủ rõ. CAT-07 CAT-04 CAT-03
- [x] 2.12 Cung cấp trạng thái trực và lịch người chuyển máy. Thử nhân viên nghỉ khi có việc thật và lượt đã gán chưa tiếp xúc. CAT-02 CAT-06
- [x] 2.13 Công bố cấu hình có phiên bản và kiểm quyền, lỗi thời, thu hồi và chuyển bản. Thử thay ngưỡng hai chiều và thêm thủ thuật dùng máy không thuộc bộ mẫu. CAT-05 CAT-09
- [x] 2.14 CAT-03-S8, CAT-03-S9, CAT-06-S7. Kiểm form và API tạo nhân viên với lý do tùy chọn, kiểm người tạo, giờ và chống ghi lặp trên PostgreSQL. Từ chối chuyển Nghỉ thiếu lý do tại quầy và API.

## 3. Infrastructure

- [x] 3.1 Viết010_resources_catalog migration12 bảng theo manifest, hai assignment exclusions và single-active policy. CAT-01 CAT-02 CAT-05 CAT-07
- [x] 3.2 Viết catalog repository mappings/scope trên cùng opaque tx; PG integration. CAT-01 CAT-02 CAT-04
- [x] 3.3 Viết employee/duty/qualification repositories và audit event schemas; PG pending/optimistic tests. CAT-03 CAT-06
- [x] 3.4 Viết public resource/diagnosis/metrics readers qua interfaces, không SQL join clinical internals. CAT-03 CAT-05 CAT-07
- [x] 3.5 Seed synthetic 9 beds/desk/machines/Điện châm 5/20/2, Cứu 15, Xoa bóp 20/7 packages, clinical DRAFT/inactive và employee OFF_DUTY; approve bằng tài khoản Owner/Admin sau IAM020; không giả mã bệnh thật. CAT-01 CAT-04 CAT-05 CAT-06 CAT-07
- [x] 3.6 Kiểm hai máy cùngbed/mộtmáy haibed contention, cleanup0 rejected và retire history trên PG18 thật. CAT-01 CAT-02 CAT-05

- [x] 3.7 Bổ sung calendar/active snapshot/epoch fields vào010 singleton hiện có, seed PAUSED và schema mapping; PG migration test vẫn12 bảng catalog. CAT-08
- [x] 3.8 Nhận dataset_id khi tạo mới, trả qua cổng chỉ đọc, kiểm 010 với PgUnitOfWork thật, từ chối nhầm bộ dữ liệu và không thay ID khi đổi lịch hay khởi động lại. CAT-08
- [x] 3.9 Migration 010 kiểm khoảng kỹ năng bằng GiST, bảo toàn lịch sử khi đổi kỹ năng. FK người duyệt sau 020. CAT-03
- [x] 3.10 Kiểm duy nhất mã và phiên bản, một bản active, khóa khi duyệt đồng thời, rollback và snapshot cũ của gói và mã bệnh. CAT-04 CAT-07
- [x] 3.11 010 và cổng đọc cấu hình. Thử ghi đồng thời, giữ bản cũ, số buổi gợi ý, thao tác giảm nguồn lực và tăng phiên bản. CAT-01 CAT-04 CAT-09
- [x] 3.12 Migration 010 và cổng singleton lưu chặn Auto qua khởi động, tách phiên bản ngưỡng GB khỏi configVersion điều phối. Kiểm đổi ưu tiên trong ca có quyền và audit. CAT-09

## 4. Bootstrap và HTTP

- [x] 4.1 Wire repositories/ports/Use Cases ở container.ts, không nested tx/global repos. CAT-01 CAT-02 CAT-06
- [x] 4.2 Resources CRUD routers/schemas và auth/action API tests. CAT-01 CAT-02 CAT-03
- [x] 4.3 Duty PATCH200/202/409 và API tests pending/handoff/role/version. CAT-06
- [x] 4.4 Catalog CRUD/approve/soft-retire routers và tests OWNER/ADMIN approval. CAT-04 CAT-05 CAT-07

- [x] 4.5 Calendar GET/PATCH router và API tests operating-calendar:manage/expectedVersion/future-only. CAT-08
- [x] 4.6 Kiểm API duyệt kỹ năng, đọc lịch sử và xung đột phiên bản theo quyền. CAT-03 CAT-04 CAT-07

## 5. Frontend và kiểm chứng

- [x] 5.1 Resources beds/machines UI và RTL thêm giường/retire/swap-history. CAT-01 CAT-02
- [x] 5.2 EmployeeDutyStrip/Table ON/OFF/ON_BREAK/pending, tải/trần từng người và UI duyệt theo quyền và RTL sync/restart/conflict. CAT-03 CAT-06
- [x] 5.3 Procedure/package/policy editors và RTL draft/approve/cleanup guard và FIXED mặc định. CAT-04 CAT-05
- [x] 5.4 DiagnosisCodeEditor CRUD/retire/approval và RTL history/no auto rotation. CAT-07
- [x] 5.5 Self-review/run checks và cập nhật evidence, không đóng toàn change từ migration-only. CAT-01 CAT-02 CAT-03 CAT-04 CAT-05 CAT-06 CAT-07
- [x] 5.6 OperatingCalendarEditor UI và RTL future-window version/stale/permission, không sửa ngầm active snapshot. CAT-08
- [x] 5.7 PG contention calendar/version/active snapshot và audit không mất lịch sử; phối hợp cutoff port với OC-03. CAT-08
- [x] 5.8 Sau Stitch kiểm người có quyền sửa, xem ảnh hưởng, duyệt phiên bản và đổi quy mô ngay tại quầy, không thao tác SQL. CAT-09

[Bằng chứng 5.1 và 5.7](../../../Docs/process/evidence/oc02-resources-2026-12-17.md) · 5.7 kiểm hợp đồng cổng đọc sau khóa, giao dịch tiếp nhận thật còn thuộc OC-03. [Bằng chứng bổ sung 5.1–5.6 và 5.8, ảnh và các giới hạn liên gói](../../../Docs/process/evidence/oc02-office-2026-12-17.md).

## Bổ sung sau review tại quầy

- [x] R3.1 CAT-04 CAT-07 CAT-09 · Ma trận ba vai trò, thao tác danh mục tại dòng và áp dụng nguyên tử sau xác nhận.

[Bằng chứng R3.1 ngày 18/12/2026](../../../Docs/process/evidence/desk-three-roles-2026-12-18.md) · Kiểm thử cục bộ bằng dữ liệu giả. Chưa nghiệm thu tại phòng khám.
