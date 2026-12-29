# OC-07 · Thu hồi quyền trên nhiều trạm và máy dùng chung

Ngày 29/12/2026. Thử trên nền [8cad325](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/8cad32517040d9457ca77ef28f1638f4b4ff9e58) cùng thay đổi cục bộ về kiểm thử. Chỉ dùng dữ liệu giả trên PC. Không kết nối VPS, không đổi thiết lập của Transport, không bật CD. Chủ dự án để SSD riêng lại sau.

## Luồng kiểm và kết quả

[Chương trình thử](../../../scripts/demo/station-rights.mjs) dùng kênh quản lý ở localhost và máy chủ mTLS cục bộ riêng, cùng một schema PostgreSQL 18 dùng một lần. Tài khoản quản lý đăng nhập, đọc phiên bản hiện hành và sửa đúng một quyền bằng API. Không sửa bảng quyền trực tiếp. Từng trạm có chứng thư máy khách, cookie và phiên riêng. Hai API phục vụ quản lý và các trạm không chia sẻ danh sách kết nối đang mở.

| Mục | Thao tác cần đối chiếu | Kết quả Chrome |
| --- | --- | --- |
| 8.11 · LAN-03-S2 | Ba phiên Hướng dẫn của cùng một tài khoản đang thấy cùng lượt được giao. Mở xác nhận trên A, giữ lệnh ngay trước khi đến máy chủ trên B, ngắt mạng C. Điều phối dùng trạm riêng. | Gỡ quyền Đo giữ nguyên vị trí Hướng dẫn. Cả ba phiên cũ bị thu hồi. A và B đóng luồng và ẩn dữ liệu dù chưa nhận kết quả lệnh. Danh sách Điều phối trả 200 đúng vị trí. |
| 8.13 · LAN-04-S2/S3 | Chỉ cho lệnh đã soạn đi tiếp sau khi API gỡ quyền trả thành công. Giữ phản hồi lệnh đến sau khi kiểm hai màn hình. | Lệnh bị chặn 401, gửi đúng một lần. Không đổi mã lượt, phiên bản, mốc đã đo, trạng thái hay phiên bản phân công. C đã che dữ liệu khi mất mạng, kết nối lại phải đăng nhập. |
| 8.16 và 8.19 · LAN-03-S1/S5 | Đăng nhập lại sau gỡ quyền. Trong bài máy dùng chung, tài khoản Hồ sơ có quyền tải mẫu, mở thêm một tab rồi rời trang. Gỡ quyền mẫu, thử lại các đường đọc cũ. Đổi sang người Hướng dẫn khác và quay lại trong tab cũ. | Hướng dẫn còn nút đón, mất nút đo. Mẫu được giao trước thu hồi có định dạng XLSX và chỉ thị không lưu đệm. Sau thu hồi, tải mẫu, danh sách, lấy bằng chứng làm mới phiên và kết nối SSE cũ đều trả 401. Người mới tải mẫu nhận 403, không có tệp đính kèm. Tab cũ chỉ hiện người mới, danh sách trống. Không thấy mã hoặc tên bệnh nhân mẫu đã kiểm trong localStorage hoặc sessionStorage. |
| 8.13, 8.21 và 8.11 · LAN-02-S3 | Tiếp tục [bài hai trạm](../../../scripts/oc07-station-smoke.mjs), đổi chứng thư máy chủ thử, ngắt trước ghi và mất phản hồi sau ghi, thu hồi riêng trạm Điều phối. | Cùng nguồn HTTPS, tài nguyên, API và SSE hoạt động lại. Phiên bản cũ bị từ chối 409. Không hoàn tất trước gửi. Sau mất phản hồi có một lần hoàn tất và một nhật ký. Thiết bị bị thu hồi tải lại nhận 403, trạm Hướng dẫn còn sử dụng được. |

Quyền lấy tệp và tệp đã giao là hai việc khác nhau. Không kiểm xóa tệp đã lưu trên thiết bị người nhận. Bài Quay lại kiểm kết quả hiển thị trong Chrome tự động, không khẳng định trình duyệt đã phục hồi trang từ bộ nhớ điều hướng. Không đo trạng thái tức thời từng khung hình khi chuyển tab.

## Đo thăm dò theo 1.6A

Lần chạy có cửa sổ trên Chrome 159.0.8154.113, Windows và Node 24.21.0, cùng lúc có bộ kiểm thử PostgreSQL chạy nền. Đồng hồ của chương trình kiểm thử ghi thời điểm quan sát phía trình duyệt. Đây là một lượt, không đủ suy ra p95, tải sản xuất hoặc thời gian thao tác của nhân viên.

| Mốc bắt đầu | Sự kiện | Thời gian |
| --- | --- | ---: |
| Gửi yêu cầu gỡ quyền | Nhận phản hồi API | 45 ms |
| Gửi yêu cầu gỡ quyền | Kết thúc SSE ở A / B | 927 / 554 ms |
| Gửi yêu cầu gỡ quyền | Không còn mã người bệnh trong văn bản hiển thị ở A / B | 933 / 559 ms |
| Bật lại kết nối của C | Hiện màn hình đăng nhập và kiểm ẩn dữ liệu | 44 ms |
| Thu hồi riêng trạm Điều phối | Hiện thông báo thiết bị mất quyền | 47 ms |

Ràng buộc trên máy chủ được kiểm riêng với thời gian ẩn dữ liệu trên trình duyệt. Với lần đổi quyền, chờ API quản lý trả về rồi mới cho yêu cầu đã soạn tới máy chủ. Chỉ cho Chrome nhận kết quả từ chối sau khi hai trang ẩn dữ liệu để không tính nhầm phản hồi HTTP của lệnh là hiệu quả của SSE.

## Cách xem lại

Chạy `npm run test:station:web -- --rights --renew --disconnect --headed` với CSDL `clinicflow_test` tách biệt. Đặt `CLINICFLOW_SHOTS` trỏ tới thư mục ảnh cục bộ khi cần. Không ghép `--rights` với `--upgrade` vì hai bước cần trạng thái ban đầu khác nhau. Chuỗi G5 tách riêng hai lần chạy này. Chrome thử với CA tạm của bộ giả lập, Node TLS đối chứng chứng thư máy chủ ở ca gia hạn. Không cài CA vào máy người dùng.

56 ảnh từ 14 tình huống ở 1440×900, 1024×768, 390×844 và 320×680. Ảnh 1–6 minh họa thu hồi quyền, mất mạng, đăng nhập lại và dùng máy chung. Ảnh 7–14 ghi nhận bước nhận người bệnh, hướng dẫn, xác nhận, phiên bản cũ, đối chiếu và thu hồi máy. Ảnh gốc và báo cáo ngoại tuyến nằm ngoài Git.

## Kiểm lại ở cơ sở

1. Quản trị và hai người thử ghi tên bản thử, hệ điều hành, phiên bản trình duyệt, loại mạng, số phiên và thời điểm. Chỉ ghi mã tình huống giả. Không ghi nội dung cookie, chứng thư riêng, dữ liệu thật hoặc mật khẩu.
2. Dùng hai thiết bị được cấp riêng trên hai mạng. Thử cùng tài khoản, rồi thử khác tài khoản. Lặp ca mất mạng bằng cách ngắt thật trên thiết bị thứ hai. Không khởi động lại VPS dùng chung.
3. Tách mốc gửi, mốc bị từ chối trên máy chủ, lúc ngắt SSE và thời điểm trang ẩn dữ liệu. Ghi riêng số mẫu, lỗi, lượt đầu, lặp, ca đông và tải nền. Xác minh quyền người sau bằng tab cũ và đường tải cũ.
4. Dừng nếu còn dữ liệu người trước, lệnh trái quyền được ghi, trùng lượt hoặc mất lịch sử. Ghi lại ca và đối chiếu với người phụ trách trước khi thử lại. Chốt tiêu chí rồi đo lại trong lượt nghiệm thu riêng. Chưa tự ký G6.

## 9.4 · Bằng chứng bàn giao

Đưa bước `station-rights` vào [bộ kiểm cục bộ](../../../scripts/oc07-verify-local.mjs), yêu cầu đúng 18 bước trong [đối chiếu bàn giao](../../../scripts/web/local-handoff.mjs). Bổ sung kiểm ứng dụng UAT và bộ nhận gói cho bước `candidate-check`. Tính cả `deploy/uat` trong dấu mã nguồn. Có ca từ chối biên bản thiếu riêng bước mới. Biên bản 17 bước trước đây là bằng chứng lịch sử theo phiên bản tương ứng.

## Kết quả G5 ngày 29/12/2026

Từ 18:48:12 đến 18:58:03 giờ Việt Nam, `npm run verify:local` đạt **18/18**. Hai bộ hồi quy đạt 592/592 và 181/181 với PostgreSQL. Kiểm nâng cấp từ 26 lên 54 bảng giữ dữ liệu cũ, thu hồi ba phiên cũ và không tự cấp quyền mới. Kiểm tranh chấp giường và kiểm duyệt đồng thời đều đạt.

Trong lần chạy G5 riêng, API gỡ quyền trả sau 35 ms. Hai trạm trực tuyến nhận ngắt luồng sau 78 và 148 ms, ẩn dữ liệu sau 83 và 153 ms tính từ lúc gửi yêu cầu. Trạm mất mạng kiểm tra lại sau kết nối trong 34 ms. Đây là một lần chạy cục bộ, tách với lần chụp Chrome và chưa dùng để đặt ngưỡng nghiệm thu.

- [Biên bản 18 bước](oc07-8cad325-local-checks.json) có SHA-256 `7aa66af12e2634a102aaa19894ed03e483f678adf7b13e7f467063341195492e`.
- Đã đối chiếu gói 381 tệp, 3.314.007 byte, SHA-256 `8c427ec4cfb6c436f14bb7801017a35397cd41b09fac97fa0cc8b73855f7bb50`.
- Mốc nền là `8cad325`, có thay đổi cục bộ sau commit. G6 trả `SOURCE_NOT_CLEAN` đúng dự kiến. Phải dựng và kiểm lại từ bản đã lưu sạch trước khi xét phát hành. Chưa kiểm trên hai thiết bị vật lý ở hai mạng, chưa nghiệm thu tại cơ sở. Hoãn SSD riêng theo quyết định của chủ dự án.
