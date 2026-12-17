# ADR-0010: Đối chiếu sau phục hồi trước khi nhận và phân bổ mới

## Status

Accepted

Ngày ghi03/12/2026, Asia/Bangkok; chủ dự án chọn20A và27A tại [records](../../../../Docs/process/records.md#arch-review-q12-q27-20261203). Cổng đối chiếu và định nghĩa RTO được chốt; recovery epoch/marker/API là blueprint kỹ thuật để review.

## Context and Problem Statement

Backup có thể ghi giường READY khi thực tế có người nằm, thiếu thủ thuật vừa thực hiện hoặc chứa phiên đăng nhập/quyền cũ. Phục hồi DB thành công chưa chứng minh có thể vận hành an toàn; RTO phải gồm đối chiếu.

## Considered Options

- Mở lại theo OPEN/READY trong backup sau app smoke: nhanh nhưng tin nhầm trạng thái cũ.
- Chặn nhận/phân bổ/start mới tới khi đối chiếu nguồn lực và lịch sử: cần người thực hiện, phù hợp quyết định20A/27A.
- Dừng luôn công việc đang điều trị ngoài thực tế: không an toàn, không phải mục tiêu phục hồi.

## Decision Outcome

Chọn cổng đối chiếu. Runbook đặt marker phục hồi ngoài DB được restore; bootstrap đóng nhận, thu hồi phiên đã restore và bật recovery_review_required. Người có quyền đối chiếu giường/máy/nhân viên và khoảng lịch sử có thể thiếu; patient chưa rõ history bị chặn điều trị mới tới xác nhận thật. Không giả hoàn tất, tạo count hoặc READY để mở gate. Cho phép luồng đối chiếu/ghi nhận hoàn tất an toàn theo quyền; không tự dừng người đang điều trị.

Blueprint dùng recovery_epoch mới và epoch+revision trong snapshot/SSE/commands/idempotency để vô hiệu hóa intent/cache trước PITR khi revision có thể lùi. Restart thường không đổi epoch hoặc revoke mọi phiên. Marker bền vững ngoài DB ngăn restore cờfalse cũ bỏ qua đối chiếu; các field nằm trong26 bảng hiện có. RTO đo từ bắt đầu khôi phục trong external ledger tới đối chiếu xong và có thể vận hành an toàn, không dừng ở DB ping/process alive; thời gian phát hiện/chờ phản hồi được báo riêng.

### Consequences

- Good: Không coi backup là trạng thái vật lý hiện tại; kiểm soát lịch sử chưa rõ và stale commands sau PITR.
- Bad: RTO30m gồm công việc con người, cần diễn tập thực tế; thiếu nguồn đối chiếu có thể kéo dài thời gian chưa sẵn sàng.
- Follow-up: OPS-05, NFR-07/17, restricted recovery UI/epoch rollback tests và drill; chưa thực hiện hoặc chứng minh RTO đạt.

### Đối chiếu [ngày 17/12/2026](../../../../Docs/process/records.md#arch-review-q103-q108-20261217)

OPS-05 cần thử phục hồi quyền cũ và báo cáo còn chờ xuất lại. Đối chiếu tài khoản với Owner trước khi mở quyền, dùng đúng người được xác minh cho hành động an toàn. Hủy hiệu lực xác nhận lưu của phiên trước. Không sử dụng khóa giải mã làm mật khẩu.
