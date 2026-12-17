# ADR-0012 · Ứng dụng Windows độc lập tại phòng khám

## Status

Accepted

Ngày 16/12/2026, chủ dự án xác nhận khách cần cài và sử dụng trên **một máy Windows duy nhất**, tham chiếu Smart Weighbridge. Thay [ADR-0002](0002-cloud-primary-and-paper-fallback.md) về nơi vận hành chính và cách xử lý khi mất Internet. Chủ dự án xác nhận thêm Electron mở React, Node.js và Express chạy tại máy, PostgreSQL 18 cục bộ, chỉ màn hình trung tâm. Không triển khai `/my-tasks` hoặc vai trò đăng nhập KTV trên bản này. Chi tiết kỹ thuật xem [hồ sơ triển khai](../../../../Docs/architecture/05-windows-standalone.md).

## Context and Problem Statement

Thiết kế cũ yêu cầu VPS và chuyển sang giấy khi mất Internet. Khách cần mở ứng dụng tại máy của phòng khám, không vận hành máy chủ chung trên LAN. Có sẵn quy trình cài, cập nhật và bảo toàn dữ liệu của Smart Weighbridge trên cùng loại thiết bị.

## Considered Options

- Giữ VPS làm nơi ghi dữ liệu chính, phụ thuộc đường truyền.
- Đặt máy chủ trong LAN cho nhiều thiết bị, phát sinh quản lý truy cập từ máy khác.
- Đóng gói ứng dụng và lưu dữ liệu trên một máy Windows.

## Decision Outcome

Bổ sung ngày 16/12/2026. Chủ dự án đã chốt PostgreSQL 18 chạy dưới dạng Windows Service riêng của ClinicFlow. Dịch vụ hoạt động độc lập với giao diện và phục vụ cả [tác vụ sao lưu](0013-local-backups-s3-and-alerts.md).

Chọn phương án một máy. Có một bộ dữ liệu chính. Không mở cổng cho LAN, không đăng nhập từ điện thoại, không đồng bộ hai chiều với VPS. Đóng gói toàn bộ thành phần cần cho công việc tại quầy. Mất Internet vẫn xử lý tại máy. Khi máy hoặc dữ liệu không sử dụng được mới chuyển sang phương án giấy, đối chiếu và nhập bù có kiểm soát.

### Consequences

- Có thể cài và vận hành ngoại tuyến, giảm phụ thuộc hạ tầng mạng tại phòng khám.
- Máy là điểm hỏng duy nhất. Cần bảo vệ dữ liệu khi gỡ, nâng cấp, đổi ổ, mất điện và phục hồi. Bản sao trên chính máy không bảo vệ trước mất cả máy.
- Kiểm chứng bằng bộ cài thực trên Windows sạch, gồm mất mạng, khởi động lại, nâng cấp bị ngắt và phục hồi. Chưa thực thi. Không thay đổi quyền triển khai, G3 hay G4.

### Bổ sung ngày 16/12/2026 theo [43A–46A và 49A–51B](../../../../Docs/process/records.md#arch-review-q34c-q43-q54-20261216)

Chỉ hỗ trợ Windows 11 x64. Tài khoản Windows dùng chung tự mở đến đăng nhập ClinicFlow. Mỗi người có tài khoản riêng. Chủ phòng khám tự đặt mật khẩu Owner lúc bàn giao theo ADR-0008 đã bổ sung. X khi điều trị thu nhỏ và giữ nhắc việc, phiên vẫn có hạn 30 phút không hoạt động và 10 giờ tuyệt đối. Thoát hẳn cần xác nhận. Kỹ thuật cập nhật thủ công bằng gói đã kiểm tra ngoài giờ. Kiểm theo OPS-07/08, SEC-01/06 và EXE-08.

### Bổ sung ngày 16/12/2026 · OC-01 và bản cài

[60A–66B](../../../../Docs/process/records.md#arch-review-q60-q66-20261216) đưa kiểm chứng Electron tối thiểu về OC-01 theo 65A để phát hiện sớm lỗi khởi chạy, chứng thư, nguồn cửa sổ và giải phóng tiến trình. Đợi đến giai đoạn đóng gói tiết kiệm việc ban đầu nhưng dồn rủi ro tích hợp về cuối. OC-06 vẫn chịu trách nhiệm bản cài và phải kiểm lại trên máy sạch. Áp dụng FND-12/13, CAT-08, SEC-06 và DSP-05. Không đổi công nghệ hay mở rộng triển khai.
