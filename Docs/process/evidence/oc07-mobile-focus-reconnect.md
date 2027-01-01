# OC-07 · Trả tiêu điểm, mất mạng và thu hồi trạm

01/01/2027 · Cây làm việc sau `f383aed` trên Windows. Dùng bản dựng web, dữ liệu giả, PostgreSQL 18 cục bộ tạm và chứng thư thử. Chỉ chạy trên một PC. Chưa nghiệm thu điện thoại thật, mạng di động hoặc máy chủ đích. Không triển khai, thay đổi quyền thật hay truy cập Transport.

## 8.16 · POS-14-S1, LAN-03-S4

Trước sửa, WebKit mô phỏng iPhone dừng ở kiểm tra tiêu điểm sau khi chạm Đăng xuất và nhấn Escape. Hộp xác nhận dùng phần tử đang có tiêu điểm để trả lại khi đóng. WebKit có thể để tiêu điểm ở thân trang khi chạm nút. Header trạm nay đặt tiêu điểm lên nút gốc trước khi mở hộp. Giữ nguyên xác nhận, nút an toàn, quyền, xử lý phiên và đăng xuất riêng.

Kiểm bằng [luồng KTV](../../../scripts/demo/shared-exit.mjs). Chạy trên Chrome PC và hai cấu hình bên dưới. Mở công đoạn Thiết lập đang chạy. Thử chạm → Escape, chuyển tiêu điểm sang menu tài khoản rồi chạm Đăng xuất → Ở lại và dùng Enter → Escape. Kiểm trực tiếp phần tử được chọn sau mỗi lần đóng và đối chiếu trạng thái, giờ kết thúc, đoạn thực hiện, phiên bản và giường trong cơ sở dữ liệu. Hủy không ghi công đoạn. Chỉ đăng xuất vẫn giữ việc. Ca mất phản hồi sau ghi chỉ có một kết quả. Người sau không thấy mã đối chiếu và không phát lại được. Lỗi 503 trong bài thử là lỗi chủ động tạo để kiểm hoàn tác.

## 8.13 và 8.19 · LAN-04-S2, LAN-04-S3, LAN-03-S5

- Từng tái hiện hết giờ chờ danh sách sau 12 giây trên cả hai trình duyệt khi phát tín hiệu mất và có mạng trong cùng lượt xử lý. Trước đây trình nghe có mạng chỉ gắn sau khi React hiển thị trạng thái mất mạng. Trình bảo vệ phiên nay lắng nghe ngay lúc che dữ liệu, gỡ khi đã dùng, hết hạn hoặc rời màn hình. Kiểm lại danh tính và phạm vi trước khi dựng lại giao diện.
- [Kiểm phiên](../../../tests/frontend/oc07-session-reconnect.test.tsx) xác minh hai tín hiệu có mạng chỉ kích hoạt một yêu cầu kiểm lại, hết hạn trong lúc mất kết nối không mở lại dữ liệu, đổi người không khôi phục nháp cũ.
- [Trạm ngoại tuyến](../../../scripts/demo/station-rights.mjs) dùng hai chứng thư Hướng dẫn riêng. Khi một máy mất mạng, máy kia nhận CF7-03. Máy nối lại phải thấy bước Hoàn tất hướng dẫn. Ngắt tiếp khi đang mở xác nhận rồi thu hồi riêng trạm đó. Khi nối lại trạm bị chặn, tải lại trả 403, không có dữ liệu người bệnh trong trang hoặc bộ nhớ bền, không gửi lệnh hướng dẫn và có đúng một nhật ký thu hồi. Trạm còn quyền tiếp tục đối chiếu được.
- [Kịch bản hai trạm](../../../scripts/oc07-station-smoke.mjs) kết hợp kiểm tín hiệu nhanh với ngắt mạng thật ở cấp ngữ cảnh Playwright, chặn trước ghi, cắt phản hồi sau ghi, đối chiếu một lần hoàn tất và một nhật ký. Bài thu hồi quyền riêng kiểm cả tab cũ, danh sách công việc, SSE, tải tệp và nút Quay lại.
- Lần dựng thử đầu gặp 401 khi hai trạm WebKit dùng chung tiến trình. Tách tiến trình cho hai trạm WebKit. Sửa phép so ID nhật ký dạng văn bản với UUID của trạm trong truy vấn kiểm thử. Giữ nguyên xác thực chứng thư và các điều kiện đạt của ứng dụng.

## Kết quả cục bộ

- Web build, kiểm kiểu, ESLint, ranh giới kiến trúc, Prettier trên tám tệp mã và 684/684 ca unit, HTTP, frontend thuộc 94 tệp đều đạt.
- 8.16 đạt trên Chrome PC, Pixel 7 và WebKit iPhone 15 mô phỏng. Đối chiếu cả ca máy chung mất phản hồi và tranh chấp duyệt phiên bản 3 từ hai trạm PC.
- Ca mạng và quyền trạm đều đạt trên hai cấu hình di động. Lượt xác minh cuối của WebKit mất 132 giây tính cả khởi tạo và đóng môi trường, có thời gian chờ sau bước kiểm cuối. Không dùng thời gian này làm độ trễ người dùng hoặc kết luận NFR.
- Hồi quy Bàn khám theo luồng tuần tự giữ nháp đúng phiên, bỏ lựa chọn kết hợp cũ. Kịch bản nâng cấp 26 lên 62 bảng giữ dữ liệu, thu hồi ba phiên, đổi chứng thư thử, tải lại tài nguyên, nối SSE và đăng xuất. Nhánh 8.25 đổi quyền khi gửi cùng lúc giữ một nhật ký đổi chế độ, không đổi giữ chỗ.
- Một lần mở chế độ hiệu ứng bình thường quá sớm khiến phép kiểm giảm chuyển động không đạt. Bản cuối giữ phép kiểm đó ở chế độ giảm rồi chuyển về hiệu ứng thường cho phần thao tác trên di động. Không giảm điều kiện kiểm tra tiêu điểm hay thêm chờ cố định.

## Cách kiểm lại

Sau khi dựng bằng `npm run web:build`, dùng biến môi trường cho PostgreSQL thử theo [README](../../../README.md). Chỉ dùng cơ sở thử trên loopback. Cài WebKit của bản Playwright trong dự án nếu máy chưa có. Không dùng lệnh cài đặt trên VPS. Ví dụ chạy trong PowerShell với biến môi trường thử đã nạp.

```powershell
foreach ($profileName in 'android', 'ios') {
  node scripts/oc07-clinical-smoke.mjs --shared-exit --mobile=$profileName
  node scripts/oc07-station-smoke.mjs --disconnect --measure-station --mobile=$profileName
  node scripts/oc07-station-smoke.mjs --rights --mobile=$profileName
}
```

Bỏ cờ `--mobile` để kiểm cấu hình PC gốc ở 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680. Khi mô phỏng, PC dùng Chrome và giữ khung của trạm. Android dùng Chrome 159 với Pixel 7 ở 412 × 839. iPhone dùng WebKit 27.2 với iPhone 15 ở 393 × 659. Bài KTV kiểm giảm chuyển động trước khi thao tác với hiệu ứng thông thường trên hai cấu hình di động. Bằng chứng tiêu điểm đến từ kiểm tra DOM, ảnh chỉ minh họa.

Chờ hai thiết bị thật đã được cấp chứng thư riêng, Wi-Fi và 4G/5G, xác nhận đúng phiên bản và đối chiếu tại cơ sở. Giữ mở ba mục theo [danh sách nghiệm thu](oc07-onsite-remaining.md).
