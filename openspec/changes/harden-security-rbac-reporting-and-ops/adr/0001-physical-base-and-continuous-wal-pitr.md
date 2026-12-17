# ADR-0001: Physical base backup và continuous off-host WAL cho PITR

## Status

Accepted

Lịch sử đề xuất: ngày ghi01/12/2026, Asia/Ho_Chi_Minh. Chủ dự án yêu cầu sửa findings và review lại; đây là đề xuất kỹ thuật trong scope đó, chưa là chấp thuận ADR hoặc gate. Các quyết định stack Accepted vẫn giữ nguyên.

Cập nhật 02/12/2026: chủ dự án chọn mục tiêu RPO<=15 phút và RTO<=30 phút từ bắt đầu khôi phục ở câu 4A/5A; sau đó chọn giữ mọi backup tại [ADR-0006](0006-retain-all-created-backups.md). Cơ chế physical base/WAL/PITR trong ADR này vẫn Proposed; không suy việc chốt mục tiêu/retention thành Accepted phương án hoặc đã đạt runtime. Đề xuất retention30 ngày/12 tháng trước đó không được chọn.

Cập nhật03/12/2026: chủ dự án chấp thuận lựa chọn 19A tại [ARCH-REVIEW-Q12-Q27-20261203](../../../../Docs/process/records.md#arch-review-q12-q27-20261203). Trạng thái Proposed/giới hạn chấp thuận trong các đoạn lịch sử trên mô tả thời điểm trước quyết định này. Chấp thuận nguyên tắc kiến trúc không chứng minh runtime hoặc mở G3/G4.

## Context and Problem Statement

Hai logical dumps mỗi ngày không bảo vệ RPO15m. HLD đã nêu WAL nhưng thiếu thiết kế/task/restore-to-time evidence; không thể replay WAL trên pg_dump.

## Considered Options

- Chỉ pg_dump hai lần/ngày: vận hành đơn giản, không đạt mục tiêu RPO15m.
- Physical base + continuous encrypted off-host WAL và isolated PITR: đáp ứng kiến trúc recovery, thêm archive/retention/key management.
- Managed PostgreSQL PITR: giảm tự vận hành nhưng thêm phụ thuộc hosting/chi phí, khác deployment portable đã chọn.

## Decision Outcome

Chọn giữ pg_dump độc lập, thêm physical base backup (pg_basebackup-compatible) và WAL archiving liên tục ra storage riêng; archive_timeout seed60s và monitor lag/gap. Retention theo ADR-0006: giữ mọi backup đã tạo và WAL/timeline/manifest cần thiết, không age-delete sau30 ngày/12 tháng. Drill restore-to-T isolated, kiểm26 tables/data/audit/constraints/smoke và đo RPO/RTO theo profile trước tuyên bố đạt.

### Consequences

Good: recovery tới transaction đã biết và đo được RPO/RTO theo profile. Bad: storage/key/failed-archive monitoring phức tạp; thiếu segment/key làm recovery thất bại. Follow-up: OC-06 OPS-02 và failure drills, không deploy khi sửa planning.

Nguồn và phạm vi: [PostgreSQL PITR](https://www.postgresql.org/docs/18/continuous-archiving.html), [verification](../../../../Docs/requirements/verification-contracts.md).
