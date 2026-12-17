# Thiết kế Foundation Express/React/PostgreSQL18 (OC-01)

Revision 16/12/2026, review từng phần. Các lựa chọn12–27 có nguồn tại records và ADR index; chấp thuận từng quyết định không tự Approved toàn bộ G3/G4. Chi tiết implementation vẫn là blueprint, runtime Not Run.

## Context

Owner shared/bootstrap, yêu cầu FND-01..13. Xem [proposal](proposal.md), [baseline](../../../Docs/requirements/mvp-scope-baseline-v1.md) và [verification](../../../Docs/requirements/verification-contracts.md). Tham chiếu E:/travel-agent ở inward dependencies/Use Case/mapper/ports; không copy mock auth làm production security.

## Goals / Non-Goals

- Pin Electron, toolchain và lockfile, config Zod, Pino redaction, Express5 host và React19/Vite8 shell.
- Có cả liveness và readiness SELECT1 timeout, OpenAPI development-only.
- Compose phát triển PG18/extensions và integration probe thật, không test-only probe trong production host.
- Giữ khung ba module và kiểm cả alias, type và re-export. Triển khai PgUnitOfWork thật với pg, SQL tham số hóa và opaque TransactionContext. Chỉ định nghĩa cổng ReadSnapshotRunner cho OC-04. Không tạo bảng nghiệp vụ.
- [60A–65A](../../../Docs/process/records.md#arch-review-q60-q66-20261216) bổ sung hợp đồng startup riêng, thời gian thử lại và kiểm chứng kỹ thuật Electron trên Windows. OC-02 cấp dữ liệu định danh, OC-06 tích hợp bàn giao Owner, bộ cài và phục hồi.

Không triển khai code/database hoặc giả runtime evidence trong lần sửa planning; giữ một backend, React SPA và PostgreSQL18, không microservices/broker.

## Decisions

### Ownership và layer

| Thành phần | Layer | Trách nhiệm |
| --- | --- | --- |
| Settings/logging | config/common | Env validation và redaction |
| TimeRange, DomainError, TransactionContext, UnitOfWork | shared/domain | Thuần TS, không global repos |
| Pool, PgUnitOfWork, readiness và probe | shared/infrastructure + tests | Một PoolClient mỗi giao dịch, probe riêng cho kiểm thử |
| Hợp đồng startup | shared/presentation + bootstrap | GET /api/v1/system/startup kiểm phiên mở, đọc trạng thái từ các cổng đã lắp |
| Electron Main | src/desktop | Kiểm chứng vòng đời, đích HTTPS và nguồn cửa sổ |
| healthRouter, error middleware, Zod | shared/presentation | /health/live, /health/ready, /openapi/v1.json |
| createAppContainer/app/startup | bootstrap | new Pool/adapters, routers, graceful shutdown |
| Health shell | frontend | Dùng chung thời hạn thử lại và hỗ trợ hủy, chưa báo MVP ready |

### Giao dịch, API và UI

001_extensions, 0 bảng nghiệp vụ. /health/ready 200/503, SELECT1 timeout3s; loopback/CORS allowlist. OC-06 đóng gói bản Windows 11 x64, dữ liệu và diễn tập phục hồi theo [thiết kế một máy](../../../Docs/architecture/05-windows-standalone.md). Runtime khách không phụ thuộc Docker. Giữ khả năng nạp cấu hình cục bộ, phân biệt liveness, readiness và trạng thái phục hồi.

C4 nhẹ và dynamic flows dùng chung [HLD](../../../Docs/architecture/01-system-hld.md#2-c4-nhẹ-và-các-luồng); [Backend](../../../Docs/architecture/03-backend-lld.md) định nghĩa tx/lock order/permissions/HTTP/SSE; [Frontend](../../../Docs/architecture/04-frontend-lld.md) mô tả UI theo cùng permission. Không vẽ module thành deployable service hoặc lộ PG/HTTP vào core.

ADR-0001 Superseded, ADR-0002/0003 Accepted; ADR-0004 Accepted theo 13A/16A và bổ sung 64A. ADR-0005 Accepted theo 60A. Không tự Approved toàn bộ G3/G4.

### Bổ sung theo phỏng vấn03/12/2026

Câu13A/16A chấp thuận module-scoped transaction/public read ports. ReadSnapshotRunner dùng opaque context nhất quán, core thuần TS; health readiness sau OPS-05 gồm recovery gate, không chỉ SELECT1. Worker/clock/recovery adapters được wire tường minh ở Bootstrap. Xem [contract giờ nhận/dự báo](../../../Docs/requirements/shift-intake-and-capacity-forecast.md) và [quyết định12–27](../../../Docs/process/records.md#arch-review-q12-q27-20261203).

### Khởi động và giao dịch · 16/12/2026

- [ADR-0005](adr/0005-startup-status.md) quy định startup riêng với ngân sách thử lại dùng chung. Express đọc trạng thái qua cổng được lắp tại bootstrap. Health kiểm dịch vụ, trạng thái ứng dụng chỉ cho phiên mở hợp lệ. Mọi lệnh vẫn phải kiểm quyền và trạng thái tại lúc ghi.
- Theo 64A, shared/infrastructure triển khai [ADR-0004](adr/0004-module-scoped-transaction-ports.md) ngay tại OC-01. Trì hoãn đến OC-02 sẽ để repository đầu tiên thiếu giao dịch. Dùng kiểm thử PostgreSQL 18 với dữ liệu tạm trong CSDL thử. Không tạo bảng của 010 hoặc 020.
- Theo 65A, kiểm chứng sớm thay vì đợi đến khi đóng gói. Electron Main sở hữu một tiến trình Express con, kiểm đúng đích HTTPS, chứng thư và nguồn cửa sổ. Bản React đi cùng dùng đường dẫn tương đối cùng nguồn. CORS của Vite chỉ phục vụ phát triển. Kiểm trên nội dung kỹ thuật tối thiểu, không thiết kế màn hình nghiệp vụ. Hợp đồng chi tiết tại [Windows](../../../Docs/architecture/05-windows-standalone.md#khởi-động-và-nhận-diện-dữ-liệu).
- OC-01 thử năm trạng thái bằng đầu vào kiểm thử tách biệt và thử mất PostgreSQL thật. Khi chưa có 010/020, chế độ phát triển chỉ chứng minh nền kỹ thuật. Không cấp quyền tạo Owner hay coi cờ thử là điều kiện vận hành khách. Kiểm lại với CAT-08, SEC-06, OPS-05/07 khi module tương ứng hiện diện.

### Quyết định ngày 16/12/2026 · Lượt 67–74

Theo [ADR-0006](adr/0006-pg-explicit-sql.md), các adapter dùng pg và mapper thuần, không đưa thêm ORM. Tách quyền chạy migration khỏi quyền thực thi nghiệp vụ. Dùng cùng client của PgUnitOfWork cho mọi cổng trong một lần ghi. Kiểm kiểu hàng, đặc biệt giá trị NULL, BIGINT và mốc thời gian. Không ghép chuỗi từ dữ liệu người dùng vào câu SQL.

[Quyết định 17/12/2026](../../../Docs/process/records.md#arch-review-q103-q108-20261217). **Khởi động an toàn.** FND-13 phân biệt đăng xuất, dừng bất thường và phục hồi. Electron giữ dấu lần chạy chưa kết thúc trong vùng cài đặt có quyền ghi riêng. Xác minh đúng bộ dữ liệu trước khi đặt cờ chờ xác nhận ở 010 qua cổng catalog. Chỉ khởi chạy bộ Auto khi đã phân loại, đọc cờ và đủ điều kiện. OC-01 kiểm thứ tự gọi với cổng thay thế, tích hợp cờ thật khi có OC-02/04.

## Risks / Trade-offs

Boundary config có thể chỉ đẹp trên giấy: negative import fixtures phải thực sự fail; driver test-only không thay readiness adapter. Runtime/browser checks chưa chạy.

## Migration Plan

Không phụ thuộc change nghiệp vụ; trước apply cần planning checkpoint đúng revision trên main và môi trường local. Không tự commit/cài toàn máy.

DB manifest là thứ tự thực thi, không chạy các SQL snippet nhóm theo owner từ đầu đến cuối. Kiểm PG18 thật theo AC, giữ baseline data/history khi upgrade. Chưa có Production để thực hiện migration/rollback; release recovery phải kiểm tra riêng theo rủi ro.

## Open Questions

Các quyết định thuộc phạm vi gói đã được đối chiếu với [review tổng thể](../../../Docs/architecture/06-precode-review.md). Còn xác minh phụ thuộc, phiên bản công cụ và kiểm thử thật theo [tasks](tasks.md) khi được giao. [Chủ dự án duyệt kiến trúc và triển khai riêng OC-01 ngày 17/12/2026](../../../Docs/process/records.md#arch-approval-oc01-20261217).
