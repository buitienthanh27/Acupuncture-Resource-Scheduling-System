# ADR-0014 · Theo dõi ngày cần xuất lại sau đính chính

## Status

Accepted

Phạm vi [106A và 107A](../../../../Docs/process/records.md#arch-review-q103-q108-20261217) ngày 17/12/2026. Thiết kế lưu bằng audit và cách xác minh ghi tệp cần kiểm chứng khi triển khai.

## Context and Problem Statement

Đính chính giờ có thể chuyển lần thực hiện cuối cùng từ ngày D sang D+1. Người sửa và người xuất có thể khác nhau. Tệp cũ có thể ghi ra đĩa sau một lần sửa mới. HTTP thành công chưa chứng minh người dùng đã lưu trọn tệp.

## Considered Options

- Chỉ thông báo lúc sửa. Mất nhắc khi đổi người hoặc mở lại.
- Ghi bền theo ngày và xác nhận đúng bản sau khi lưu. Cần phân biệt phiên, phạm vi và phiên bản.
- Lưu mọi tệp trong CSDL. Tăng lượng dữ liệu định danh phải bảo vệ và vẫn cần biết tệp nào đã lưu thành công.

## Decision Outcome

Chọn phương án thứ hai. SEC-07 ghi sự kiện theo từng ngày bị ảnh hưởng trong cùng giao dịch với EXE-11. Dùng dữ liệu hiệu lực theo Asia/Ho_Chi_Minh, gộp trùng ngày. Nếu báo cáo đã phát hành bị tác động, nhắc cả hai ngày kể cả ngày rỗng. Không phát sinh lịch bắt buộc xuất mọi ngày.

RPT-04 dùng mã bản xuất gắn với ngày, người, phiên, epoch, phạm vi, revision và mốc sửa gần nhất trong snapshot. Electron Main chỉ xác nhận sau khi chính nó lưu xong tệp từ backend tin cậy. Máy chủ đối chiếu quyền hiện tại và mốc sửa của ngày dưới khóa. Chỉ ghi nhận gỡ nhắc khi bản đầy đủ còn đúng. Đọc lại từ sự kiện audit bất biến, không cần giữ tệp, đường dẫn hay tên bệnh nhân trong log. Không thay cột Excel RPT-02.

## Consequences

Thử lưu đồng thời với đính chính, hủy, mất điện trước xác nhận, xác nhận lặp, phục hồi và đổi tài khoản. Thiếu xác nhận giữ nhắc để xuất lại an toàn. Mỗi ngày được giải quyết độc lập. Đo chi phí đọc chỉ mục audit trước khi cân nhắc cấu trúc riêng. Xem [RPT-04 và SEC-07](../specs/security-rbac-reporting-and-ops/spec.md). Thực thi Not Run.
