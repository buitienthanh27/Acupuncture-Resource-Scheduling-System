# ADR Review Index

| Field | Value |
| --- | --- |
| Change | establish-clinicflow-local-foundation |
| Review result | Decisions Recorded |
| Reason | 73A chốt pg và SQL tham số hóa. Giữ lịch sử stack/3-module; ADR-0004 đã chốt, bổ sung 64A và ADR-0005 theo 60A/61A; G3/G4 và runtime chưa được thông qua |
| Recorded on | 16/12/2026, Asia/Bangkok |

| ADR | Status | Decision |
| --- | --- | --- |
| [ADR-0001](adr/0001-adopt-nodejs-nestjs.md) | Superseded | Node/Nest lịch sử; Express thay phần framework |
| [ADR-0002](adr/0002-clean-architecture-modular-layout.md) | Accepted | 5 tầng/3 module, giữ lịch sử ngày chốt |
| [ADR-0003](adr/0003-adopt-express-over-nestjs.md) | Accepted | Express/strict TS/Zod/React-Vite |
| [ADR-0004](adr/0004-module-scoped-transaction-ports.md) | Accepted | Opaque transaction context, scope theo owner |
| [ADR-0005](adr/0005-startup-status.md) | Accepted | 60A · Phân biệt trạng thái khởi động với kiểm tra dịch vụ |
| [ADR-0006](adr/0006-pg-explicit-sql.md) | Accepted | 73A · Dùng pg, SQL tham số hóa và mapper tường minh |

Số bảng hiện hành26 ở DB manifest; số17 trong ADR cũ là lịch sử trước hai yêu cầu/bản sửa mới, không dùng làm restore manifest. Chưa có source/task implementation Done.
