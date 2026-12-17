# ADR-0005 · Phân biệt trạng thái khởi động với kiểm tra dịch vụ

## Status

Accepted

Chủ dự án xác nhận tại [lượt 60–66](../../../../Docs/process/records.md#arch-review-q60-q66-20261216) ngày 16/12/2026. Quyết định 60A áp dụng cho thiết kế. Kiểm chứng thực thi vẫn Not Run.

## Context and Problem Statement

Express có thể còn sống khi PostgreSQL chưa sẵn sàng. Khi phục hồi, người có quyền vẫn phải vào đối chiếu dù readiness trả 503.

## Considered Options

- 60A. Dùng API khởi động riêng, giới hạn cho phiên ứng dụng.
- 60B. Trả lý do và hướng xử lý trong health công khai.

## Decision Outcome

Chọn 60A. GET /api/v1/system/startup cho biết STARTING, SETUP_REQUIRED, READY, RECOVERY_REQUIRED hoặc BLOCKED. Giữ nguyên hai đường dẫn health công khai. Nếu Express chưa trả lời, Electron nhận biết lỗi tiến trình. Khi chờ PostgreSQL, mỗi lần kiểm tối đa 3 giây, tự thử trong tổng cộng 30 giây rồi thử lại thủ công theo 61A.

### Consequences

Tách chẩn đoán nội bộ khỏi health công khai. Cần kiểm cùng nguồn trạng thái và tránh hai bộ đếm thử lại. FND-12 kiểm hợp đồng, SEC-06 và OPS-05/07/08 kiểm liên kết với dữ liệu thật.
