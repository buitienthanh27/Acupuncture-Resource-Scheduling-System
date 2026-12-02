# ADR Review Index

| Field | Value |
| --- | --- |
| Change | establish-clinicflow-local-foundation |
| Review result | Decisions Recorded |
| Reason | Giữ lịch sử stack/3-module Accepted, bổ sung đề xuất module-scoped transaction ports RV-06; Proposed không tự thành Accepted |
| Recorded on | 01/12/2026, Asia/Ho_Chi_Minh |

| ADR | Status | Decision |
| --- | --- | --- |
| [ADR-0001](adr/0001-adopt-nodejs-nestjs.md) | Superseded | Node/Nest lịch sử; Express thay phần framework |
| [ADR-0002](adr/0002-clean-architecture-modular-layout.md) | Accepted | 5 tầng/3 module, giữ lịch sử ngày chốt |
| [ADR-0003](adr/0003-adopt-express-over-nestjs.md) | Accepted | Express/strict TS/Zod/React-Vite |
| [ADR-0004](adr/0004-module-scoped-transaction-ports.md) | Proposed | Opaque transaction context, scope theo owner |

Số bảng hiện hành26 ở DB manifest; số17 trong ADR cũ là lịch sử trước hai yêu cầu/bản sửa mới, không dùng làm restore manifest. Chưa có source/task implementation Done.
