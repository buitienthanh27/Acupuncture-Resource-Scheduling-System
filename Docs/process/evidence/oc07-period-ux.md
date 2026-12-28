# OC-07 · 7.46 và một phần 7.42 · Rà giao diện lần hai

Ngày 28/12/2026 trên local, sau mốc `990b66c`. Chủ dự án đã chốt hướng nghiệp vụ, còn duyệt giao diện. [Đối chiếu nguồn và giới hạn của vòng trước](oc07-period-review.md#giới-hạn-đã-đối-chiếu) vẫn áp dụng. [Điều 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) được dùng để kiểm phạm vi giữ kín hồ sơ. Cách đếm theo ngày kết thúc thủ thuật, thuật ngữ và vị trí thao tác theo quy trình khách hàng.

- Bản trích [tệp 5](../../requirements/oc07-2026-12-22/5.md) 15:00–17:20, 28:15–30:00 và 57:30–59:00 cùng W2, W9, POS-26-S1/S2 và POS-32-S1. Ngày có mặt, ngày kết thúc thủ thuật và ngày cần xuất lại là ba thông tin khác nhau.
- [Tệp 2](../../requirements/oc07-2026-12-22/2.md) 00:00–05:05 và tệp 5 36:35–37:30, 41:15–43:00 cùng W5, D07 và POS-30-S2. Tách người được giao việc, người hoàn thiện, người ghi ra viện và người quản lý nơi nhận.

## Xem giao diện

Mở `tmp/ClinicFlow-OC07-746-UX2.html` bằng trình duyệt. Chọn tình huống và kích thước, dùng **Tỉ lệ 1:1** để kiểm chữ gốc. Tất cả ảnh là ảnh chụp Chrome của giao diện đang chạy với dữ liệu giả. Ảnh 20–21 dùng danh sách thay thế trong trình duyệt để kiểm màn hình ở quy mô lớn.

| Ảnh | Vị trí và thao tác | Điểm đối chiếu |
| --- | --- | --- |
| 01–02, 07–09 | Hồ sơ → chọn đợt được giao → Đối chiếu kỳ | Cần quyền liệt kê kỳ riêng. Ngăn ưu tiên kỳ cần kiểm, nêu số kỳ cần xuất lại và đính chính gần nhất của đợt thuộc các ngày liên quan. Dòng thu gọn bỏ các số 0 không cần thiết. Khi mở, xem đủ ngày có mặt, lần khám và thủ thuật. Tải lại sau thu hồi quyền phải ẩn dữ liệu kỳ. |
| 03–05 | Báo cáo → Báo cáo ngày → chọn ngày và tên bệnh nhân | Kiểm theo giờ kết thúc thực tế ở Việt Nam. Giữ cả hai ngày khi qua nửa đêm. Bấm tên để xem mã thủ thuật, giờ đến giây, vai trò và các đoạn tham gia. Một lần có nhiều người chỉ tính một lần. Số người có thủ thuật hoàn tất khác số người đến quầy. |
| 06 | Báo cáo → Ngày cần xuất lại → Xem ngày | Một lần sửa có thể ảnh hưởng hai ngày. Mở ngày trống hiện rõ tệp chỉ có tiêu đề. Đọc hoặc tải không xóa nhắc. Chỉ gỡ theo biên nhận hợp lệ của đúng ngày và phiên bản. |
| 10 | KTV → Đến hạn hoặc Tồn cuối ngày → Kiểm tra thủ thuật | Hiện giường và thủ thuật được giao. Đồng hồ tạm dừng không làm sáng nút kiểm tra. Bấm chỉ mở lượt, không ghi kết quả. |
| 11–14 | Bàn khám và Hồ sơ → Tồn cuối ngày → chọn hồ sơ | Cùng bộ lọc nhanh. Hồ sơ lọc thêm theo trạng thái và từ khóa. Đợt đã kết thúc giữ số buổi thật, ẩn thanh tiến độ. Nếu chỉ có quyền hoàn thiện thì thấy đang chờ người có quyền ghi ra viện. |
| 15–19 | Hệ thống → Cấu hình nghiệp vụ → Đổi nơi nhận | Quản lý người dùng mới xem được. Chọn một người cho tất cả hoặc mở phân công riêng. Hiển thị rõ việc cần đổi và người được chọn nhưng chưa lưu. Kiểm từng người, số việc, mã và ảnh hưởng lên lượt mới trong hộp xác nhận. Giao lại tại chỗ chỉ gồm các việc mất người nhận hợp lệ. |
| 20–21 | Phân công riêng → lọc mã → chọn nhóm → áp dụng | 100 việc, 10 giao một người và 90 giao người khác. Chặn gửi khi còn thiếu. Mở xem trước, quay lại, bỏ nháp và đối chiếu dữ liệu ban đầu. Không gửi 100 việc giả lên máy chủ. |

## Giữ đúng phạm vi

- Bản xem trước báo cáo ngày bổ sung `completedPatients` và `completedExecutions` từ tập đã lọc trước phân trang. Không đổi nghĩa `patients`, `distinctExecutions`, file Excel hoặc truy vấn SQL. Số chưa kết thúc bao gồm cả trường hợp tạm dừng, nên dùng nhãn “Chưa kết thúc”. Chưa thêm số thực đến riêng vào tab ngày vì không thể suy ra từ dữ liệu thủ thuật.
- Hộp đối chiếu chỉ dùng lịch sử mà người xem được phép xem trong đợt. Căn cứ sửa giờ là đoạn công việc, không khẳng định mọi sửa đoạn đều đổi tổng số thủ thuật. Chưa suy ra chênh lệch +1 hay −1 khi thiếu ảnh chụp số liệu theo phiên bản đã lưu. Tab ngày không cấp thêm quyền mở lịch sử hồ sơ.
- Danh sách nhắc chỉ có ngày, lần sửa và phiên bản. Cảnh báo ngày trống hiện khi xem đúng ngày. Không tải trước hồ sơ của tất cả ngày để dò số lượng. Giữ xuất từng ngày, chưa thêm xuất hàng loạt. Cơ chế tải từ trình duyệt chưa đủ căn cứ xác nhận đã lưu từng tệp.
- Danh sách người nhận lấy từ máy chủ tại nơi nhận tương ứng. Dữ liệu xem trước chỉ có mã bệnh nhân và trạng thái người nhận, không suy diễn loại công việc từ mã. Máy chủ khóa và kiểm lại toàn bộ người nhận, phiên bản công việc và quyền khi ghi. Không thay đổi điều kiện xác nhận chuyên môn, chính sách giá hay bàn giao từng hồ sơ.

## Bằng chứng trên bản local

Chrome 159, PostgreSQL 18 thử tại `127.0.0.1:55441`. 21 tình huống ở 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680. Bài báo cáo hai trạm kiểm thêm 768 × 1024. Trên màn hình rộng tới 920 px dùng bộ chọn loại báo cáo thay các tab. Từ 921 px hiển thị các tab và bộ lọc trực tiếp.

| Bài kiểm | Kết quả | Nhật ký trong thư mục tmp |
| --- | --- | --- |
| Lint, kiến trúc, kiểm kiểu, build web | Đạt. Cảnh báo bundler từ thư viện có chỉ thị use client. | `ws-746-ux-final-lint.log`, `ws-746-ux-final-types.log`, `ws-746-ux5-build.log` |
| `npm test` và `npm run test:pg` | 533/533 và 179/179. Kiểm đếm 52 dòng qua hai trang, có người chỉ có thủ thuật gián đoạn. Hai pha đến hạn cùng lượt chỉ đếm một việc và thao tác mở đúng người. | `ws-746-ux5-unit.log`, `ws-746-ux-pg.log` |
| `npm run test:period-review -- --headed` | Đạt. Chuyển 00:01 ngày 21 sang 23:59 ngày 20, một lần làm, hai nhắc ngày, hai kỳ cần xuất lại. Chuyển bộ chọn trên màn hình nhỏ, kiểm quyền, quay lại bằng Escape và kết nối lại. | `ws-746-ux5-period.log` |
| `node --env-file=.env scripts/oc07-record-desk-smoke.mjs --headed` | Đạt. Xem trước 100 việc, hủy nháp không ghi. Bàn giao thật 4 việc giả và gửi lặp. Quyền cũ bị chặn, không tự hoàn tất thủ thuật. Độ tương phản chữ bộ lọc đang chọn 9,56:1 và khi rê 8,49:1 trên ba vị trí. | `ws-746-ux4-backlog.log` |
| Hồi quy báo cáo, phân quyền, hoàn thiện, đính chính và giấy kết thúc | Đạt. Kiểm 2 lần thực hiện, 3 người tham gia, đầy đủ chi tiết và tệp Excel. Kiểm công việc phát sinh sau xem trước, hai mốc ghi ra viện, mất phản hồi và dữ liệu gốc. | `ws-746-ux5-report.log`, `ws-746-ux4-access.log`, `ws-746-ux4-combined.log`, `ws-746-ux4-recheck.log`, `ws-746-ux4-paper.log` |
| Báo cáo ảnh | Đọc đủ 84 PNG, kích thước gốc và liên kết tải, đổi tình huống và phóng 1:1. | `ws-746-ux5-gallery.log` |

Vòng này chạy lại các bộ trên. Kết quả 13 bước trong báo cáo vòng trước thuộc lần chạy trước khi sửa giao diện.

## Phạm vi còn mở

Giữ 7.46 và 7.42 mở. Phần giá máy theo W8 thuộc đợt đã hoãn. Bước tiếp theo là kiểm thao tác xem khoảng trống và giải thích thiếu thời gian đệm ở POS-29-S1. Cần người dùng thực tế đánh giá thời gian nhận diện và số lần bấm. Chưa thử bằng điện thoại vật lý, hệ thống ngoài hoặc VPS.
