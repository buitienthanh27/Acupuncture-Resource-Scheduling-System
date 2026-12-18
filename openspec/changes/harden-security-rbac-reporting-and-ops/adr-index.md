# ADR Review Index

| Field | Value |
| --- | --- |
| Change | harden-security-rbac-reporting-and-ops |
| Review result | Decisions Recorded |
| Reason | 107A ghi nhận ADR-0014. 62A và 65A bổ sung ADR-0008/0012. Triển khai Windows trên một máy thay VPS, có bộ cài và dữ liệu riêng. Chưa thực thi. |
| Recorded on | 17/12/2026, Asia/Bangkok |

| ADR | Status | Decision |
| --- | --- | --- |
| [ADR-0001](adr/0001-physical-base-and-continuous-wal-pitr.md) | Accepted | Câu19A: physical base/off-host WAL/PITR, không suy RPO từ logical dumps; drill Not Run |
| [ADR-0002](adr/0002-cloud-primary-and-paper-fallback.md) | Superseded | ADR-0012 thay VPS và quy tắc mất Internet. Giữ đối chiếu và nhập bù khi máy không dùng được. |
| [ADR-0003](adr/0003-planned-maintenance-window.md) | Accepted | Cho phép bảo trì có kế hoạch/thông báo khoảng 5–10 phút ngoài giờ |
| [ADR-0004](adr/0004-concurrent-login-sessions.md) | Accepted | Một tài khoản có các phiên độc lập, giới hạn trên cùng máy theo ADR-0012, từng phiên được quản lý/thu hồi riêng; timeout theo ADR-0007 |
| [ADR-0005](adr/0005-preserve-patient-history-without-age-expiry.md) | Accepted | Dữ liệu khách hàng trong MVP không tự xóa theo ngày tháng; backup là chính sách riêng tại ADR-0006 |
| [ADR-0006](adr/0006-retain-all-created-backups.md) | Accepted | Câu 8bB: giữ mọi bản backup đã tạo, không tự xóa theo tuổi |
| [ADR-0007](adr/0007-server-enforced-login-expiry.md) | Accepted | Câu 7A: absolute10h/idle30m do server kiểm, không kéo dài bởi tín hiệu nền |
| [ADR-0008](adr/0008-admin-issued-temporary-credentials.md) | Accepted | Câu 11A: Owner/Admin cấp/reset mật khẩu tạm cho tài khoản ngoài Owner theo 53A, bắt đổi và hạn chế quyền trước khi đổi |
| [ADR-0009](adr/0009-independent-monitoring-and-email-alerts.md) | Superseded | ADR-0013 thay kênh cảnh báo cho Windows, giữ các mốc 28–31 |
| [ADR-0010](adr/0010-review-state-before-resuming-after-restore.md) | Accepted | Câu20A/27A: đối chiếu thực tế/history trước nhận/phân bổ mới, RTO tới safe readiness |
| [ADR-0011](adr/0011-owner-only-backup-key-custody.md) | Accepted | Chỉ Owner giữ khóa giải mã tách khỏi máy theo câu 32B. Kiểm chứng qua diễn tập theo câu 33B |
| [ADR-0012](adr/0012-windows-standalone.md) | Accepted | Một máy Windows 11 x64, PostgreSQL 18 chạy dưới dạng Windows Service, dùng được khi mất Internet. Thay ADR-0002. Câu 43–46 và 49–51 bổ sung cách bàn giao. |
| [ADR-0013](adr/0013-local-backups-s3-and-alerts.md) | Accepted | Windows Task Scheduler gọi sao lưu 00:00 trên ổ máy, tối thiểu hai phiên bản và một đích Cloudinary thuộc phòng khám. Kỹ thuật phục hồi, Owner mở khóa. Cảnh báo tại máy, email tùy chọn. |
| [ADR-0014](adr/0014-daily-export-reconciliation.md) | Accepted | 107A. Nhắc lại theo từng ngày sau đính chính đến khi lưu đủ bản mới nhất. |

Accepted ghi lựa chọn kiến trúc đúng phạm vi, không tự Approved toàn bộ G3/G4 hoặc chứng minh runtime.
