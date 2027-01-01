# OC-07 · 6.18, 6.21 và 8.17 · Báo cáo giữa các trạm

Ngày 31/12/2026, kiểm trên mã local sau [3174d02](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/3174d0297081c6f66e7a1f115db02f72c56f1a7e). Chrome 159 có cửa sổ, hai phiên độc lập trên một PC, PostgreSQL 18 cô lập. Toàn bộ dữ liệu là giả. Máy tính bảng và điện thoại dùng kích thước mô phỏng. Chưa thay thế nghiệm thu thiết bị, đầu nhận thật hoặc G6.

## Căn cứ

[Trao đổi 2, 03:55–05:05](../../requirements/oc07-2026-12-22/2.md) đề cập đơn giá công khám, thủ thuật và máy. W8A và POS-31 chốt máy phải có giá riêng theo lần sử dụng thật. [Điều 110 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) là căn cứ phân biệt giá dịch vụ với cách phân bổ nội bộ khách chọn. Số liệu ở đây không xác nhận thực thu, tiền lương hay hồ sơ thanh toán BHYT. Giữ [quy tắc đính chính và phân bổ](oc07-service-prices-web.md) đã chốt.

## Kiểm tại quầy

| Mục | Cách diễn lại | Kỳ vọng đã kiểm |
| --- | --- | --- |
| 6.18 | Chủ phòng khám A và Quản trị B mở Báo cáo → Giá trị dịch vụ → Hôm nay. Cả hai xem trước. A sửa 80.000 xuống 75.000. B xác nhận bản cũ rồi bấm Tải Excel. | Hai yêu cầu cũ trả 409. B không nhận tệp, không được bấm tải tiếp và không còn số cũ trên màn hình. Cập nhật đưa tổng từ 150.000 về 145.000, lịch sử chỉ có một lần sửa. |
| 6.18 | Khi B đã bắt đầu xuất, A tắt phân bổ, sau đó thử cả bốn tổ hợp. Chạy lần khác thu hồi quyền B giữa lúc xuất. | Phiên API độc lập sao chép trong bộ nhớ, không nhận SSE. Đổi quyền phân bổ trả 403, thu hồi phiên trả 401. Không cấp tệp, không xóa nhắc, A vẫn xem được. Tắt giá trị chặn API xem tiền, xem trước, xác nhận và xuất. Bật lại yêu cầu cập nhật bản cũ. |
| 6.21 | Chuyển phòng hồ sơ khi thiếu người nhận, giao đồng thời và tải lại đúng phiên, đổi người khi tải. | POS-30-S1 giữ yêu cầu bổ sung, chỉ bàn giao đúng người một lần. POS-26-S3 và W9 giữ bản cũ, chặn người cũ. [Bằng chứng chi tiết](oc07-period-history-local.md). |
| 6.21 | Cùng pha chạy máy M01, nghỉ, đổi người rồi tiếp tục. Gửi lại nguồn hoàn thành. Đọc và xuất hai lần. | Một máy, một dòng 12.000 theo v1 dù v2 có giá 17.000. Ba lần thủ thuật 235.000, tổng 247.000, phần máy không chia cho người. Nếu lần chạy đầu đã gồm trong giá, giá riêng có hiệu lực lúc tiếp tục không tạo khoản mới. Tài khoản Hướng dẫn không có hai tuyến xem, xuất tiền (404). |
| 8.17 | Kiểm Báo cáo ngày, Ra viện, KPI và Giá trị dịch vụ theo từng phiên bản trên cả hai trạm. | 2 dòng thủ thuật và 3 lượt tham gia. Ban đầu 40.000 + 40.000 + 70.000. Sau điều chỉnh, giờ và nhân viên của báo cáo ngày giữ nguyên. Kiểm đủ nội dung 7 trang Excel, còn 6 trang khi tắt phân bổ, không rò tên hay giá trị từng người. |

## Phiên bản trong lần chạy Chrome

| Phiên bản bảng / cấu hình | Đối chiếu hai trạm | Số tệp kiểm |
| --- | --- | ---: |
| 12/1, 13/2, 14/3 | KPI, Báo cáo ngày, Ra viện, trước tắt, tắt và bật lại Mô phỏng | 18 |
| 17/3 | 150.000 đồng, 7 trang | 2 |
| 18/3 | 145.000 đồng sau đính chính, 7 trang | 2 |
| 19/4 | 145.000 đồng khi ẩn phân bổ, 6 trang | 2 |
| 22/7 | 145.000 đồng sau mở lại, 7 trang | 2 |
| 26/7 | 247.000 đồng sau bổ sung điện châm và máy M01, 7 trang | 2 |

Mỗi lần chạy cấp mã kỳ mới. Đối chiếu mã nguồn dữ liệu báo cáo, phiên bản cấu hình, người xuất, nội dung và SHA-256 từng tệp với nhật ký. Giá trị tải theo mã nội dung của kỳ đang xem để tránh tải nhầm khi A vừa sửa giá. API cũ vẫn nhận khoảng ngày khi thiếu mã nội dung, vẫn kiểm quyền và phiên bản trước giao. Không đánh dấu đã lưu trên cơ sở tải qua trình duyệt. POS-23-S4 có kiểm riêng 1.476/1.800 phút = 82%, 7/9 giường đang điều trị, tách giữ và vệ sinh.

## Tái kiểm

- Dùng PostgreSQL 18 theo [README](../../../README.md), chỉ trên clinicflow_test. Chạy `npm run test:report-stations -- --headed` với CLINICFLOW_SHOTS trỏ thư mục riêng để giữ ảnh, report-revisions.json và service-revisions.json. [Hai trạm](../../../scripts/demo/report-stations.mjs), [kiểm giá trị và khóa giao tệp](../../../scripts/demo/service-stations.mjs). Kịch bản dùng khóa tạm chỉ trong schema thử để thực hiện chính xác bước thay đổi giữa lúc xuất.
- `npm test` đạt 658/658. Kiểm kiểu, ESLint, kiến trúc, dựng web đạt. [Tích hợp web](../../../tests/integration/oc07-web-access.test.ts) 59/59, chạy chọn lại 8 ca gồm KPI, máy, chuyển người và giao tệp. Không cộng lặp vào số ca.
- Dữ liệu giả dựng sẵn các pha đã hoàn thành để đối chiếu báo cáo. Luồng bắt đầu, tạm dừng, cho phép tiếp tục và bàn giao thật qua API dùng ca riêng POS-13/29. Kích thước 1440, 1024, 768, 390 và 320 px cho nhóm báo cáo, riêng giá trị dịch vụ tại 1440, 1024 và 390 px. Chưa chạy lại toàn bộ G5, chưa kiểm thiết bị thật. Bước kế tiếp 5.24, 7.40, 7.42 và 7.46.
