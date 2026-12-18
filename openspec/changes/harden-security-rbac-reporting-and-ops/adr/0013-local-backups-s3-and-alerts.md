# ADR-0013 · Sao lưu tại máy và Cloudinary, cảnh báo tại chỗ

## Status

Accepted

Ngày 16/12/2026, chủ dự án chọn lưu trên ổ đĩa máy tính, tối thiểu hai phiên bản, tự sao lưu lúc 00:00 và gọi API lưu lên một đích S3. Cảnh báo chính tại máy, email tùy chọn khi có mạng. Thay kênh cảnh báo bắt buộc trong [ADR-0009](0009-independent-monitoring-and-email-alerts.md).

## Context and Problem Statement

Bản [Windows một máy](0012-windows-standalone.md) cần chạy khi mất Internet. Đóng Electron không được làm mất lịch sao lưu. Ổ trong máy có thể hỏng hoặc bị mất cùng máy.

## Considered Options

- Chỉ sao lưu trên ổ trong máy, còn rủi ro mất cả thiết bị.
- Chỉ gửi lên đám mây, phụ thuộc đường truyền.
- Lưu tại máy trước và chuyển bản mã hóa lên S3, có thể gửi lại độc lập.

## Decision Outcome

Chọn bản tại máy và một đích S3. Duy trì [bản nền và WAL](0001-physical-base-and-continuous-wal-pitr.md), [giữ các bản đã tạo](0006-retain-all-created-backups.md) và [quyền giữ khóa](0011-owner-only-backup-key-custody.md). Hai phiên bản là mức tối thiểu giữ tại máy, không cho phép tự xóa lịch sử. Thay giám sát ngoài VPS bằng thông báo tại máy và email tùy chọn. Giữ mốc kiểm tra và chuyển cấp theo câu 28–31.

### Consequences

- Vẫn có bản tại chỗ khi mạng gián đoạn. S3 chỉ nhận dữ liệu sao lưu mã hóa.
- Máy tắt không chạy được đúng 00:00. Cần chạy bù và hiển thị đúng khoảng trống. Mạng gián đoạn có thể ảnh hưởng RPO nếu mất cả máy. Cảnh báo tại máy không đến được người trực khi máy mất điện.
- Chủ dự án đã chốt Windows Task Scheduler gọi công cụ sao lưu lúc 00:00, độc lập với Electron. Xem [vòng đời tác vụ](../../../../Docs/architecture/05-windows-standalone.md). Bucket, phân quyền, cấu hình cài đặt, thử phục hồi và chi phí lưu trữ chưa kiểm chứng.

### Bổ sung ngày 16/12/2026 theo [47A và 48A](../../../../Docs/process/records.md#arch-review-q34c-q43-q54-20261216)

Phòng khám sở hữu và thanh toán tài khoản và kho S3. Tác vụ có quyền ghi và xác minh trong phạm vi đã cấp, không có quyền xóa. Khi thay máy, người phụ trách kỹ thuật dùng công cụ phục hồi riêng. Chỉ Owner trực tiếp mở khóa giải mã. Tính thời gian chờ sau khi bắt đầu vào RTO. Không cho máy cũ và máy thay thế cùng hoạt động. Kiểm theo OPS-05/09.

### Đối chiếu [ngày 17/12/2026](../../../../Docs/process/records.md#arch-review-q103-q108-20261217)

108B. Cảnh báo khi dung lượng khả dụng trên ổ đích thấp hơn số GB phòng khám đặt hoặc khi không đủ chỗ cho lần kế tiếp. Còn đủ chỗ thì tiếp tục sao lưu dù đã cảnh báo thấp. Không tự xóa, không dự báo số ngày. Kiểm OPS-10 khi mất mạng và không có người đăng nhập.

### Quyết định thay đích ngoài máy ngày 18/12/2026

Chủ dự án chuyển đích ngoài máy sang Cloudinary. Các đoạn trên lưu lịch sử chốt S3 trước đây. Bản Windows hiện dùng một thư mục chuyên dụng trong product environment của phòng khám. Không dùng AWS API, AWS SDK hoặc cấu hình S3.

Chỉ gửi dữ liệu đã mã hóa dưới dạng asset raw/authenticated. Cấu hình tác vụ bằng API key Media Library User có Contributor tại đúng thư mục, không cấp vai trò quản trị hoặc quyền xóa. Kiểm quyền thật trên tài khoản được cấp trước khi nghiệm thu. Quyền tự khai trong cấu hình không chứng minh cấu hình trên Cloudinary. [Vai trò và quyền thư mục](https://cloudinary.com/documentation/dam_admin_system_roles_permissions).

Chia bản mã hóa thành phần tối đa 5.000.000 byte, dùng ID theo bộ dữ liệu, epoch và thế hệ, tắt ghi đè. Tải riêng tư kiểm SHA-256 từng phần, công bố mục lục cuối, kiểm SHA-256 cả tệp khi ghép. Giữ mốc WAL theo thời điểm ghi nguồn. Tách dấu đã lưu tại máy khỏi dấu đã xác minh ngoài máy. Kiểm tải thật, tổng hạn mức và thời gian tải lại theo gói trước khi kết luận RPO/RTO. [Cloudinary Upload API](https://cloudinary.com/documentation/image_upload_api_reference) · [Giới hạn theo gói](https://cloudinary.com/pricing/compare-plans).
