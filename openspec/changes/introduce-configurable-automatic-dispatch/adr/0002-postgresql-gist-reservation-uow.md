# ADR-0002: Chống đặt trùng tài nguyên bằng PgUnitOfWork và PostgreSQL GiST Exclusion Constraint

## Status

Accepted

## Context

Khi phòng khám bật `AUTO_ASSIGN` đồng thời với thao tác chỉnh lịch trên Bàn điều phối (hoặc khi nhiều máy tính cùng thao tác), việc chỉ kiểm tra trùng lịch trong bộ nhớ ứng dụng (read-then-write) vẫn để lọt race condition dẫn đến gán 2 người bệnh vào cùng 1 giường, 1 máy điện châm hoặc 1 nhân viên trực tiếp trong cùng khoảng thời gian (`REQ-Q08` / `D-BOUND-01` / `RR-03`).

## Considered Options

- **Phương án 1 (Chọn):** Hợp nhất `Intake + Scheduling + Execution` vào module `clinical-operations`, bọc toàn bộ thao tác ghi trong một giao dịch ACID (`PgUnitOfWork`) và tạo bảng `resource_reservations` với ràng buộc `EXCLUDE USING gist (resource_kind WITH =, resource_id WITH =, occupied_range WITH &&) WHERE (status = 'ACTIVE')` sử dụng extension `btree_gist` của PostgreSQL 18, kết hợp cột `version` và bảng `idempotency_keys`.
- **Phương án 2:** Dùng khóa phân tán trên Redis (`Redlock`).
- **Phương án 3:** Khóa toàn bộ bảng (`LOCK TABLE ... IN EXCLUSIVE MODE`) mỗi lần xếp lịch.

## Decision

Chọn **Phương án 1** (`DEC-TECH-002`): tận dụng trực tiếp sức mạnh kiểm tra chồng lấn khoảng thời gian nửa mở `[start, end)` (`tstzrange`) của PostgreSQL 18 ngay trong cùng giao dịch ACID, không cần thêm hạ tầng Redis và không gây nghẽn toàn cục các tài nguyên không liên quan.

## Consequences

- Positive: Đảm bảo toán học và vật lý `0%` khả năng double-booking cho `BED`, `MACHINE`, `EXAM_DESK` và `STAFF_DIRECT` ngay cả dưới tải 50 requests đồng thời.
- Negative: Migration đầu tiên bắt buộc bật `CREATE EXTENSION IF NOT EXISTS btree_gist;` và tầng `infrastructure` cần ánh xạ mã lỗi SQL `23P01` (`exclusion_violation`) sang `ResourceConflictError` (`409 Conflict`).
- Follow-up: Bổ sung bài kiểm thử tích hợp bắn 50 HTTP requests song song trên PostgreSQL 18 thật trong `tests/integration/`.
