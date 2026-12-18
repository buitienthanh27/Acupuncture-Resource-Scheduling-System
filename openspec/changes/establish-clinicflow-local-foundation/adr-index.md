# ADR Review Index

| Field | Value |
| --- | --- |
| Change | establish-clinicflow-local-foundation |
| Review result | Decisions Recorded |
| Reason | [Chủ dự án duyệt bố cục B](../../../Docs/process/records.md#backend-layer-first-20261217). Giữ ba module logic và hợp đồng giao dịch. |
| Recorded on | 17/12/2026, Asia/Bangkok |

| ADR | Status | Decision |
| --- | --- | --- |
| [ADR-0001](adr/0001-adopt-nodejs-nestjs.md) | Superseded | Node/Nest lịch sử; Express thay phần framework |
| [ADR-0002](adr/0002-clean-architecture-modular-layout.md) | Accepted | 5 tầng và ba module logic, ADR-0007 quy định bố cục hiện hành |
| [ADR-0003](adr/0003-adopt-express-over-nestjs.md) | Accepted | Express/strict TS/Zod/React-Vite |
| [ADR-0004](adr/0004-module-scoped-transaction-ports.md) | Accepted | Opaque transaction context, scope theo owner |
| [ADR-0005](adr/0005-startup-status.md) | Accepted | 60A · Phân biệt trạng thái khởi động với kiểm tra dịch vụ |
| [ADR-0006](adr/0006-pg-explicit-sql.md) | Accepted | 73A · Dùng pg, SQL tham số hóa và mapper tường minh |
| [ADR-0007](adr/0007-layer-first-backend.md) | Accepted | Năm tầng tập trung, kiểm chủ sở hữu theo nhóm chức năng |

Số bảng hiện hành26 ở DB manifest; số17 trong ADR cũ là lịch sử trước hai yêu cầu/bản sửa mới, không dùng làm restore manifest. Tiến độ hiện hành xem [tasks](tasks.md).
