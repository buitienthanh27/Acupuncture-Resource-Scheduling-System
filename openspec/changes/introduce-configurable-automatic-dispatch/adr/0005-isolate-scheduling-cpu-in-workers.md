# ADR-0005: Chạy tính toán điều phối qua worker có giới hạn

## Status

Accepted

Ngày ghi03/12/2026, Asia/Bangkok; lựa chọn17A của chủ dự án tại [records](../../../../Docs/process/records.md#arch-review-q12-q27-20261203).

## Context and Problem Statement

Tìm thứ tự thủ thuật và mô phỏng nhiều kịch bản có thể chiếm CPU, làm HTTP/SSE mất phản hồi. Core vẫn phải thuần TypeScript và kết quả evaluate không thay thế locked commit.

## Considered Options

- Chạy tìm kiếm dài trên event loop Express: ít wiring nhưng ảnh hưởng toàn bộ người dùng.
- Worker threads qua Application port, snapshot bất biến và ngân sách/cancel: cô lập CPU, thêm serialization và lifecycle.
- Service scheduler riêng: thêm mạng/deployment, ngoài modular-monolith MVP.

## Decision Outcome

Chọn worker qua port. Application lấy snapshot qua public readers rồi đóng read transaction; Infrastructure quản lý bounded worker pool/queue, cancel/watchdog và backpressure. Domain nhận DTO/clock input rõ ràng, không import worker_threads/pg/HTTP. Worker không giữ connection hoặc ghi reservation; kết quả qua validator, commit kiểm lại trong transaction riêng. Áp dụng online evaluate, simulation và forecast cuối ca. Số worker, timeout và hiệu năng phải đo theo profile, không coi seed250ms/10k candidates là benchmark đã đạt.

### Consequences

- Good: Có thể hủy/từ chối quá tải và bảo vệ API/SSE khỏi CPU search.
- Bad: Thêm sao chép snapshot, pool lifecycle và xử lý lỗi worker; bounded search không tự chứng minh tối ưu.
- Follow-up: SIM-04, DSP-11, adapter/HTTP/SSE responsiveness tests; tất cả runtime Not Run.
