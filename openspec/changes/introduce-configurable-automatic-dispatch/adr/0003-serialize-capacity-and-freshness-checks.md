# ADR-0003: Khóa patient và employee cho các bất biến tổng hợp

## Status

Proposed

Ngày ghi 01/12/2026, Asia/Ho_Chi_Minh. Chủ dự án yêu cầu sửa findings và review lại; đây là đề xuất kỹ thuật trong scope đó, chưa là chấp thuận ADR hoặc gate. Các quyết định stack Accepted vẫn giữ nguyên.

## Context and Problem Statement

GiST chỉ ngăn interval exclusivity theo resource, không chặn hai request khác giường cùng vượt monitor cap hoặc cùng patient vượt usage limit. Snapshot trước tx còn có thể stale về duty/qualification/policy.

## Considered Options

- Read-count-write không khóa chung: đơn giản nhưng có race.
- Row locks patient/employee + fresh snapshot trong tx: resource-scoped contention, cần protocol mọi writer.
- SERIALIZABLE toàn bộ writer + retry: bảo vệ predicate mạnh, phát sinh abort/retry cần kiểm thử thêm.

## Decision Outcome

Đề xuất READ COMMITTED và protocol khóa ổn định patient/course/visit/session/employee/bed/machine rồi config singleton cuối. Writer duty/qualification/monitor/method cùng khóa hàng gốc; revalidate trước commit/start, capacity bằng sweep-line; semantic config CAS khác board revision.

### Consequences

Good: bảo vệ monitor/usage và availability-before-continuity dưới contention mà không giữ direct staff suốt machine run. Bad: lock ordering/retry phức tạp, phải rollback khi tập affected mở rộng. Follow-up: 50x synchronized PG18 tests gồm khác bed/setup lệch giờ, stale duty và patient usage race.

Nguồn và phạm vi: [Backend2.2](../../../../Docs/architecture/03-backend-lld.md#22-protocol-khóa-và-freshness), [DSP](../specs/configurable-automatic-dispatch/spec.md).
