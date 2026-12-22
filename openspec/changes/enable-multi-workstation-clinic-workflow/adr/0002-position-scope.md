# ADR-0002 · Giới hạn quyền theo vị trí đang làm và việc được giao

## Status

Proposed

OC-07 · 20/12/2026 · [Yêu cầu thay đổi](../../../../Docs/process/records.md#cr-oc07-20261220) · [Thiết kế](../design.md)

## Context and Problem Statement

POS-01, POS-03 và POS-04 yêu cầu bác sĩ và kỹ thuật viên tự xác nhận. Nhân viên có thể kiêm nhiệm. Một số quyền đang áp dụng cho toàn bộ tập vai trò cũ. Gắn người dùng với máy không chứng minh người đó được giao lượt.

## Considered Options

- Duy trì quyền hợp của mọi vai trò được cấp trên cùng phiên và lọc theo phân công.
- Chỉ áp dụng một vị trí đang chọn trên phiên, kiểm riêng hành động và đối tượng tại máy chủ.

## Decision Outcome

Đề xuất phương án thứ hai để mỗi xác nhận có một thẩm quyền xác định. Dùng lại tài khoản cá nhân và user_roles, kiểm liên kết nhân viên, nhiệm vụ hiện hành và năng lực theo pha. Giữ tập quyền hiện có của quầy thành danh sách tường minh. Tiếp nhận và Điều phối tách riêng, thêm Hướng dẫn theo POS-28 bên cạnh năm vị trí gốc và hai vai trò quản lý. Hướng dẫn được giao kiêm nhiệm tường minh, không tự có quyền thực hiện. W6B cho cấp quyền ghi thay tách riêng khỏi hướng dẫn, yêu cầu căn cứ đúng lượt và nhật ký người ghi khác người thực hiện. Bác sĩ kiêm Hồ sơ phải có quyền hoàn thiện riêng theo POS-30. Cấp từng quyền hẹp trong ngữ cảnh hiện hành. Một người đủ quyền được chuẩn bị và xác nhận nhóm lịch sử cùng phiên. Đổi vị trí thu hồi phiên trước. Bác sĩ xử lý danh sách chung theo loại yêu cầu mà không nhận toàn bộ lượt. Khóa theo phạm vi cả khi đọc chi tiết, nhận thông báo hoặc thử lại lệnh.

### Consequences

- Lợi ích. Tách kết quả chuyên môn khỏi ghi nhận thay, kiểm được quyền sau bàn giao. Không tự cấp quyền từ mã vai trò mới.
- Chi phí và giới hạn. Người kiêm nhiệm phải chuyển vị trí và lưu hoặc từ bỏ nháp trước khi đổi. Tăng số ca kiểm quyền, kể cả khi đổi vai trò đồng thời. Kiểm POS-01, POS-07, POS-12, POS-14, POS-17–18, POS-22, POS-24 và LAN-03. Chi tiết [thiết kế mục 2](../design.md).
