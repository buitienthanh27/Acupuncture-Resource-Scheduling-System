# ADR-0002 · Giới hạn quyền theo vị trí đang làm và việc được giao

## Status

Accepted

28/12/2026 · [Chủ dự án chọn 1.11A](../../../../Docs/process/oc07-gates-local.md). Cấp quyền theo vị trí hiện hành, hành động và việc được giao. Không cộng quyền giữa các vị trí.

OC-07 · 20/12/2026 · [Yêu cầu thay đổi](../../../../Docs/process/records.md#cr-oc07-20261220) · [Thiết kế](../design.md)

## Context and Problem Statement

POS-01, POS-03 và POS-04 yêu cầu bác sĩ và kỹ thuật viên tự xác nhận. Nhân viên có thể kiêm nhiệm. Một số quyền đang áp dụng cho toàn bộ tập vai trò cũ. Gắn người dùng với máy không chứng minh người đó được giao lượt.

## Considered Options

- Duy trì quyền hợp của mọi vai trò được cấp trên cùng phiên và lọc theo phân công.
- Chỉ áp dụng một vị trí đang chọn trên phiên, kiểm riêng hành động và đối tượng tại máy chủ.

## Decision Outcome

FIND-001A · 02/01/2027. Cùng trang đăng nhập HTTPS trên trạm được duyệt. Phiên quản lý của Chủ phòng khám hoặc Quản trị chỉ mở Hệ thống, Danh mục, Nguồn lực và Báo cáo theo quyền hiện hành. Sáu vị trí nghiệp vụ vẫn đòi hỏi quyền riêng theo vị trí và đối tượng. Khởi tạo và khôi phục Owner, cấp thiết bị và bí mật vận hành giữ trên kênh quản trị riêng.

Chọn phương án thứ hai để mỗi xác nhận có một thẩm quyền xác định. Dùng lại tài khoản cá nhân và user_roles, kiểm liên kết nhân viên, nhiệm vụ hiện hành và năng lực theo pha. Giữ tập quyền hiện có của quầy thành danh sách tường minh. Tiếp nhận và Điều phối tách riêng, thêm Hướng dẫn theo POS-28 bên cạnh năm vị trí gốc và hai vai trò quản lý. Hướng dẫn được giao kiêm nhiệm tường minh, không tự có quyền thực hiện. W6B cho cấp quyền ghi thay tách riêng khỏi hướng dẫn, yêu cầu căn cứ đúng lượt và nhật ký người ghi khác người thực hiện. Bác sĩ kiêm Hồ sơ phải có quyền hoàn thiện riêng theo POS-30. Cấp từng quyền hẹp trong ngữ cảnh hiện hành. Một người đủ quyền được chuẩn bị và xác nhận nhóm lịch sử cùng phiên. Đổi vị trí thu hồi phiên trước. Bác sĩ xử lý danh sách chung theo loại yêu cầu mà không nhận toàn bộ lượt. Khóa theo phạm vi cả khi đọc chi tiết, nhận thông báo hoặc thử lại lệnh.

Cập nhật D10–11 theo [đối chiếu BRD](../../../../Docs/requirements/oc07-brd-review.md). Chỉ tài khoản liên kết nhân viên y tế đang hoạt động có quyền Đo riêng mới được xác nhận. Tiếp nhận đo cho hàng chờ ca hiện hành. Bác sĩ và Hướng dẫn chỉ đo cho lượt được giao. Điều phối giao Hướng dẫn đích danh. Người khác không nhận hoặc hoàn thành thay chỉ nhờ cùng vị trí.

**Bổ sung 23/12/2026 · [ĐP03A và ĐP04B](../../../../Docs/requirements/oc07-dispatch-review.md).** Cho phép giao đúng người trước khi xác nhận đo trên lượt có căn cứ. Lượt đã giao phải hoàn tất hướng dẫn hiện hành trước khi phân giường, kể cả gán tay hoặc tự động. Duyệt phương án không cấp quyền đổi chế độ toàn cơ sở. Kiểm riêng tại máy chủ theo vị trí và phiên bản quyền. Chỉ người có thẩm quyền cấu hình cặp theo loại bệnh, chỉ bác sĩ đủ quyền ký cho lượt. Một quyền không kéo theo quyền còn lại. Không cấp ngầm khi nâng cấp. Giữ POS-01-S4, POS-25-S3/S4, POS-28-S3/S4, LAN-04-S7 làm ca kiểm.

**Phạm vi khi cùng người thực hiện.** Chỉ xét cấu hình của loại bệnh chính trên lượt. Quyền cho hai pha trùng giờ không mặc nhiên cho một người kiêm nhiệm. Giữ riêng đánh giá năng lực, quyền thực hiện và tải giám sát. Với bước đặt yêu cầu bác sĩ trực tiếp như Kéo, cấp phạm vi đúng phần được giao cho bác sĩ đủ năng lực, dùng cùng lịch nhân viên với khám. Ký chỉ định không tạo phân công hay bằng chứng đã làm. Cách này cần kiểm quyền theo bước nhưng tránh phải cấp cả vị trí KTV và tránh đặt hai lịch độc lập cho một bác sĩ. Kiểm POS-19-S5, POS-25-S5 và POS-29-S11…S13.

**Bổ sung Hệ thống**. Chủ dự án chọn mẫu vai trò quản trị tự cấu hình thay cho ma trận đóng. Giữ danh sách hành động hợp lệ theo vị trí ở miền nghiệp vụ. Kiểm cả quyền riêng, năng lực và người được giao. Không cho sửa vai trò hệ thống bằng mẫu nghiệp vụ. Đổi hoặc ngừng mẫu phải thu hồi phiên bị ảnh hưởng và lưu lịch sử. Xem POS-01-S5–S6.

**5.14A · 01/01/2027.** [Đợt đầu](../../../../Docs/process/evidence/oc07-g3-values-identity.md) tách quyền tra cứu và đối chiếu định danh khỏi quyền ảnh. Không vị trí, mẫu quyền hay vai trò quản trị nào được xem, ghi, thay, xóa hoặc xem lịch sử ảnh thật. Web không cài chính sách ảnh và tài khoản CSDL của web không có quyền trên hai bảng ảnh. Kiểm lại sau phục hồi. Ngoại lệ duy nhất là môi trường thử cô lập dùng ảnh giả.

### Consequences

- Lợi ích. Tách kết quả chuyên môn khỏi ghi nhận thay, kiểm được quyền sau bàn giao. Không tự cấp quyền từ mã vai trò mới.
- Chi phí và giới hạn. Người kiêm nhiệm phải chuyển vị trí và lưu hoặc từ bỏ nháp trước khi đổi. Tăng số ca kiểm quyền, kể cả khi đổi vai trò đồng thời. Kiểm POS-01, POS-07, POS-12, POS-14, POS-17–18, POS-22, POS-24 và LAN-03. Chi tiết [thiết kế mục 2](../design.md).
