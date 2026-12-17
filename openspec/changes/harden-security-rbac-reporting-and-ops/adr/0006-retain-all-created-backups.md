# ADR-0006: Giữ mọi bản backup đã tạo không tự hết hạn

## Status

Accepted

Ngày ghi 02/12/2026, Asia/Bangkok. Chủ dự án chọn “8. B” trong lượt làm rõ 8b: giữ mọi bản backup vĩnh viễn, chấp nhận dung lượng lưu tăng theo thời gian. Nguồn tại [ARCH-REVIEW-Q07-Q11-20261202](../../../../Docs/process/records.md#arch-review-q07-q11-20261202).

## Context and Problem Statement

Hồ sơ khách hàng đã được chốt không tự xóa theo tuổi dữ liệu. Cần chốt riêng thời hạn giữ các bản backup, thay vì ngầm áp dụng đề xuất PITR30 ngày/bản tháng12 tháng.

## Considered Options

- A: Giữ các mốc phục hồi 30 ngày và bản tháng 12 tháng.
- B: Giữ tất cả bản backup đã tạo mà không tự xóa theo tuổi.

## Decision Outcome

Chọn B. Không áp dụng age-based cleanup/lifecycle tự xóa các backup đã tạo. Với phương án physical backup/WAL đang đề xuất, giữ các base backup, WAL/timeline cần thiết, logical dumps, manifest/checksum, tham chiếu khóa và thông tin phiên bản/cấu hình để có cơ sở phục hồi; không giữ một file rời rồi coi là backup đầy đủ.

Chính sách áp dụng bản sao/archive, không cấm PostgreSQL quản lý hoặc recycle WAL làm việc ở pg_wal sau khi archive được xác nhận; không áp dụng cho cache/phiên đăng nhập hết hạn.

Đây là chính sách lưu, không xác nhận cơ chế PITR trong ADR-0001 hoặc chứng minh mọi bản lịch sử đã phục hồi được. Phải bảo toàn khả năng giải mã, công cụ tương thích, theo dõi dung lượng/chi phí và diễn tập; không cam kết dung lượng vật lý vô hạn. RTO30 phút tiếp tục được đo trên profile khôi phục đã định, không suy thành cam kết phục hồi mọi bản nhiều năm trước trong 30 phút.

### Consequences

- Good: Giữ các bản sao lịch sử theo yêu cầu đã xác nhận, không tự mất bản cũ vì lịch cleanup mặc định.
- Bad: Storage/metadata/key management tăng theo thời gian; cần quản lý tương thích và tăng tài nguyên.
- Follow-up: Tắt age-delete ở tác vụ/bucket lifecycle, kiểm inventory và restore drill; cơ chế triển khai/nhà cung cấp còn phải review.

Nguồn kỹ thuật cho quan hệ base backup/WAL: [PostgreSQL 18 PITR](https://www.postgresql.org/docs/18/continuous-archiving.html). Nguồn quyết định retention là lựa chọn của chủ dự án.
