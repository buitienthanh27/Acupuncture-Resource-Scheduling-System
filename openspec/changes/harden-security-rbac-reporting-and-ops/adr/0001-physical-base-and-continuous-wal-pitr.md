# ADR-0001: Physical base backup và continuous off-host WAL cho PITR

## Status

Proposed

Ngày ghi 01/12/2026, Asia/Ho_Chi_Minh. Chủ dự án yêu cầu sửa findings và review lại; đây là đề xuất kỹ thuật trong scope đó, chưa là chấp thuận ADR hoặc gate. Các quyết định stack Accepted vẫn giữ nguyên.

## Context and Problem Statement

Hai logical dumps mỗi ngày không bảo vệ RPO15m. HLD đã nêu WAL nhưng thiếu thiết kế/task/restore-to-time evidence; không thể replay WAL trên pg_dump.

## Considered Options

- Chỉ pg_dump hai lần/ngày: vận hành đơn giản, không đạt mục tiêu RPO15m.
- Physical base + continuous encrypted off-host WAL và isolated PITR: đáp ứng kiến trúc recovery, thêm archive/retention/key management.
- Managed PostgreSQL PITR: giảm tự vận hành nhưng thêm phụ thuộc hosting/chi phí, khác deployment portable đã chọn.

## Decision Outcome

Đề xuất giữ pg_dump độc lập, thêm physical base backup (pg_basebackup-compatible) và WAL archiving liên tục ra storage riêng; archive_timeout seed60s, monitor lag/gap, giữ chain30 ngày. Drill restore-to-T isolated, kiểm26 tables/data/audit/constraints/smoke và đo RPO/RTO trước tuyên bố đạt.

### Consequences

Good: recovery tới transaction đã biết và đo được RPO/RTO theo profile. Bad: storage/key/failed-archive monitoring phức tạp; thiếu segment/key làm recovery thất bại. Follow-up: OC-06 OPS-02 và failure drills, không deploy khi sửa planning.

Nguồn và phạm vi: [PostgreSQL PITR](https://www.postgresql.org/docs/18/continuous-archiving.html), [verification](../../../../Docs/requirements/verification-contracts.md).
