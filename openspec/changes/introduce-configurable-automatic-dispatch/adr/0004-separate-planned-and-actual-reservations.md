# ADR-0004: Tách planned reservations và actual occupancy

## Status

Accepted

Lịch sử đề xuất: ngày ghi01/12/2026, Asia/Ho_Chi_Minh. Chủ dự án yêu cầu sửa findings và review lại; đây là đề xuất kỹ thuật trong scope đó, chưa là chấp thuận ADR hoặc gate. Các quyết định stack Accepted vẫn giữ nguyên.

Cập nhật03/12/2026: chủ dự án chấp thuận lựa chọn 15A tại [ARCH-REVIEW-Q12-Q27-20261203](../../../../Docs/process/records.md#arch-review-q12-q27-20261203). Trạng thái Proposed/giới hạn chấp thuận trong các đoạn lịch sử trên mô tả thời điểm trước quyết định này. Chấp thuận nguyên tắc kiến trúc không chứng minh runtime hoặc mở G3/G4.

## Context and Problem Statement

Khoảng hữu hạn theo planned end có thể hết dù chưa closeout/cleanup. Kéo dài nó sẽ xung đột với future claim đã chốt; DB không biết người bệnh đã rời giường chỉ từ clock.

## Considered Options

- Một phase finite và kéo dài sau quá giờ: ít field nhưng overrun có thể collide future claim.
- PLANNED finite + ACTUAL holds mở, exclusion mỗi phase và start gate: giữ forecast nhưng quyền thực thi rõ.
- Chỉ giữ actual và bỏ future reservation: ít reconciliation hơn, giảm khả năng lập lịch nhiều pha/closeout.

## Decision Outcome

Đề xuất hai phase trong cùng resource_reservations, không bảng mới; GiST loại overlap trong mỗi phase. Online commit READY-only và actual BED hold ngay lúc RESERVED. Start lấy actual holds, clock không nhả. Overrun replan phần chưa bắt đầu, giữ lịch sử/actual segments.

### Consequences

Good: actual occupancy không cần gia hạn vào range đã giữ kế hoạch, bảo vệ closeout/cleanup và giữ forecast. Bad: planned hợp lệ không bảo đảm được start, cần UX resync/replan và actual gate tại mọi đường ghi. Follow-up: kiểm concurrency, stale/future plan, portable/direct buffers và exam031->040 upgrade.

Nguồn và phạm vi: [DB3](../../../../Docs/architecture/02-database-lld.md#3-reservation-khóa-và-lịch-sử), [DSP-07](../specs/configurable-automatic-dispatch/spec.md).
