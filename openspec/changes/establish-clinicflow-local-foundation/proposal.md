# Foundation Express/React/PostgreSQL18 (OC-01)

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

18/12/2026 · Đã triển khai nền OC-01. Nhóm 7 kiểm lại bố cục backend và hồi quy trên nền `62152a0`. Xem [specs](specs/), [thiết kế](design.md), [ADR](adr-index.md) và [tiến độ](tasks.md).

[Checkpoint 02/12/2026](../../../Docs/process/records.md#doc-checkpoint-20261202) ghi mốc chốt tài liệu. [Duyệt kiến trúc ngày 17/12](../../../Docs/process/records.md#arch-approval-oc01-20261217) và [quyết định B](../../../Docs/process/records.md#backend-layer-first-20261217) là căn cứ hiện hành. Quyền thực hiện theo từng gói.

## Why

Foundation Express/React/PostgreSQL18 (OC-01) cần nhất quán với [baseline hiện hành](../../../Docs/requirements/mvp-scope-baseline-v1.md), [verification contracts](../../../Docs/requirements/verification-contracts.md) và [records](../../../Docs/process/records.md). Tài liệu đầy đủ không tự chứng minh Ready/Done/runtime.

## What Changes

- Ngày 17/12/2026, chủ dự án chốt [phương án B](adr/0007-layer-first-backend.md). Điều chỉnh vị trí mã, điểm lắp ráp, quy tắc phụ thuộc và đường dẫn SQL trên nền đã triển khai. Giữ nguyên hành vi, hợp đồng HTTP và giao dịch. Kiểm hồi quy trước OC-04.

- [Review 17/12/2026](../../../Docs/process/records.md#arch-review-q103-q108-20261217). Kiểm thứ tự khởi động và bàn giao trạng thái dừng bất thường trước khi OC-04 được phép tự gán. OC-01 chỉ cung cấp hợp đồng và kiểm thử tích hợp tối thiểu. Cài đặt tại máy thuộc OC-06.

- 73A. Giữ pg, Repository Pattern, PgUnitOfWork và migration SQL. Kiểm câu lệnh tham số hóa và ánh xạ kết quả trong Infrastructure.

- Pin Electron, toolchain và lockfile, config Zod, Pino redaction, Express5 host và React19/Vite8 shell.
- Có cả liveness và readiness SELECT1 timeout, OpenAPI development-only.
- Compose phát triển PG18/extensions và integration probe thật, không test-only probe trong production host.
- Giữ khung ba module và kiểm cả alias, type và re-export. Triển khai PgUnitOfWork thật với pg, SQL tham số hóa và opaque TransactionContext. Chỉ định nghĩa cổng ReadSnapshotRunner cho OC-04. Không tạo bảng nghiệp vụ.
- [60A–65A](../../../Docs/process/records.md#arch-review-q60-q66-20261216) bổ sung hợp đồng startup riêng, thời gian thử lại và kiểm chứng kỹ thuật Electron trên Windows. OC-02 cấp dữ liệu định danh, OC-06 tích hợp bàn giao Owner, bộ cài và phục hồi.

## Capabilities

### New Capabilities

- local-runtime-foundation: runtime, health, startup, Compose cho phát triển, ranh giới module, giao dịch PostgreSQL và kiểm chứng Electron tối thiểu.

### Modified Capabilities

Giữ nguyên năm đặc tả quy trình đã đồng bộ. Quy tắc về bố cục và kiểm phụ thuộc dùng chung được quản lý ở [FND-11](../establish-clinicflow-local-foundation/specs/local-runtime-foundation/spec.md).

## Impact

Owner: nền tảng và bootstrap; giữ 3 chủ sở hữu nghiệp vụ trong [5 tầng tập trung](../../../Docs/architecture/03-backend-lld.md#1-cấu-trúc-và-dependency), 26 bảng vật lý cuối cùng. Không phụ thuộc change nghiệp vụ; trước apply cần planning checkpoint đúng revision trên main và môi trường local. Không tự commit/cài toàn máy.

[HLD](../../../Docs/architecture/01-system-hld.md), [DB manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), [Backend](../../../Docs/architecture/03-backend-lld.md), [Frontend](../../../Docs/architecture/04-frontend-lld.md) là nguồn chi tiết; không mở microservices hoặc deployment. Lần chuyển tầng chỉ thay cách tổ chức và kiểm chứng mã hiện có.

## Bổ sung phạm vi ngày03/12/2026

Câu13A/16A chấp thuận module-scoped transaction/public read ports. ReadSnapshotRunner dùng opaque context nhất quán, core thuần TS; health readiness sau OPS-05 gồm recovery gate, không chỉ SELECT1. Worker/clock/recovery adapters được wire tường minh ở Bootstrap. Nguồn: [quyết định12–27](../../../Docs/process/records.md#arch-review-q12-q27-20261203) và [SHIFT-CAPACITY-001](../../../Docs/requirements/shift-intake-and-capacity-forecast.md). Đối chiếu [tiến độ từng đầu việc](tasks.md). Việc đồng bộ tài liệu không tự mở quyền triển khai, commit, push hoặc phát hành.
