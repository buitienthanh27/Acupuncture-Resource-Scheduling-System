# ADR-0011 — Chỉ Owner giữ khóa giải mã bản sao lưu ngoài VPS

## Status

Accepted

Ngày ghi 16/12/2026, Asia/Bangkok. Chủ dự án chọn 32B tại [hồ sơ phỏng vấn](../../../../Docs/process/records.md#arch-review-q28-q33-20261216).

## Context and Problem Statement

Khi cần khôi phục, người tiếp nhận cảnh báo phải biết ai có thể cung cấp khóa giải mã. Thời gian chờ khóa có thể ảnh hưởng mục tiêu vận hành an toàn trong 30 phút tính từ lúc bắt đầu khôi phục.

## Considered Options

- Owner và một người dự phòng cùng có khả năng cung cấp khóa khi một người vắng mặt. Phương án này tăng số người giữ khóa.
- Chỉ Owner giữ khóa ngoài VPS. Phương án này giới hạn người giữ khóa và phụ thuộc vào khả năng tham gia của Owner khi cần phục hồi.

## Decision Outcome

Chủ dự án chọn phương án thứ hai. Admin vận hành và người dự phòng nhận cảnh báo theo OPS-03/06. Việc nhận cảnh báo không cấp quyền giữ khóa. Tài liệu và bằng chứng diễn tập chỉ ghi tham chiếu cần thiết để xác định đúng khóa.

### Consequences

- Nếu Owner chưa cung cấp được khóa, ghi thời gian chờ thực tế. Khi thiếu khóa cần thiết, kết quả khôi phục là thất bại.
- Theo câu 33B, diễn tập trong môi trường tách biệt hằng quý và sau thay đổi lớn về cấu trúc CSDL hoặc sao lưu. Kiểm khả năng giải mã, đối chiếu và đo đến khi có thể vận hành an toàn theo [ADR-0010](0010-review-state-before-resuming-after-restore.md).
- Chưa chọn công cụ lưu khóa và chưa diễn tập thực tế.
