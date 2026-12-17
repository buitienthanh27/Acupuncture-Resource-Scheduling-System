# ADR-0004 · Lưu riêng từng phiên bản gói và mã bệnh

## Status

Accepted

Chủ dự án xác nhận tại [lượt 67–74](../../../../Docs/process/records.md#arch-review-q67-q74-20261216) ngày 16/12/2026. Quyết định 70A áp dụng cho thiết kế. Kiểm chứng thực thi vẫn Not Run.

## Context and Problem Statement

Cần soạn bản mới khi bản đã duyệt vẫn phục vụ bệnh nhân. Lưu một số phiên bản trên bản ghi bị ghi đè không khôi phục được nội dung cũ.

## Considered Options

- 70A. Mỗi phiên bản là bản ghi bất biến sau duyệt.
- 70B. Chỉ giữ bản hiện hành cùng audit và snapshot trên lượt.

## Decision Outcome

Chọn 70A. Thiết kế dùng mã ổn định trong từng danh mục, mỗi phiên bản có UUID riêng. Chỉ một bản ACTIVE mỗi mã. Không tái sử dụng mã cho ý nghĩa khác. Các mục gói gắn bản cụ thể. Công bố thay bản trong một giao dịch, giữ mọi liên kết cũ.

### Consequences

Không cần thêm bảng. Phải phân biệt phiên bản nội dung, phiên bản chỉnh sửa đồng thời và định danh logic. Kiểm phiên bản chồng, rollback và bộ đếm qua CAT-04/07, INT-05/06.
