# ADR-0003 · Đối chiếu bằng chứng lịch sử theo bệnh nhân ngay khi nhập

## Status

Accepted

Chủ dự án chốt nguyên tắc tại [lượt 75–82](../../../../Docs/process/records.md#arch-review-q75-q82-20261216). Chi tiết lưu trữ là thiết kế đề xuất trong [Database LLD](../../../../Docs/architecture/02-database-lld.md), chưa thực thi.

## Context and Problem Statement

Mã bệnh đã ngừng và người xác nhận cũ có thể không còn trong danh sách hiện hành. Dữ liệu bổ sung còn có thể làm thay đổi điều kiện của một lượt đang chờ.

## Considered Options

- Đưa mọi trường hợp này sang một lượt xử lý khác rồi yêu cầu nhập lại.
- Đối chiếu ngay trong nhóm nhập, giữ chứng cứ nguồn tách khỏi quyền xác nhận và thao tác ghi.

## Decision Outcome

Chọn 82A. Lưu tham chiếu và danh tính nguồn có căn cứ riêng với người xác minh chuyên môn hiện tại và tài khoản duyệt ghi. Không tái kích hoạt mã hoặc tạo người xác nhận giả. Xem trước chỉ đọc. Ràng buộc xác nhận với bệnh nhân, nội dung và phiên bản đã đối chiếu. Xác nhận ghi theo từng bệnh nhân, có kiểm lại dưới khóa. Nhóm mơ hồ giữ lỗi. Không yêu cầu nhập khi không có dữ liệu cũ.

### Consequences

Phải phân biệt ngày hiệu lực lịch sử với ngày đối chiếu. Kiểm lại giới hạn 21/7 và quyết định theo từng lượt sau 42 khi dữ kiện thay đổi. Không phủ nhận việc đã diễn ra vì điều kiện hiện hành. Kiểm CAT-07, INT-05/06/10, SEC-02 và OPS-01 sau 040.
