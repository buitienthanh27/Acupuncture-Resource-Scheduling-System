# OC-07 · 7.41 · Lịch sử, mẫu và hướng dẫn

Ngày 28/12/2026, trên main sau d647602. Bản web local dùng dữ liệu giả, không đổi API, quyền được cấp, bảng, truy vấn sản phẩm hay quy tắc chuyên môn. [Đề xuất từ Figma](oc07-figma-flow-review.md) chờ chủ dự án duyệt riêng.

## Xem lại trên Chrome

Mở `tmp/ClinicFlow-OC07-741-review.html` trên máy thử. Chọn tình huống và kích thước. Dùng Tỉ lệ 1:1 để đọc chữ hoặc tải PNG gốc. 20 cảnh × 4 kích thước, gồm 1440×900, 1024×768, 390×844 và 320×680. Ảnh chụp ứng dụng thực, độc lập giữa các bộ dữ liệu. Tệp ảnh và báo cáo HTML để ngoài Git.

| Ảnh | Mở và thao tác | Mong đợi và kết quả trên máy thử |
|---|---|---|
| 01–03 · POS-27-S2 | Tiếp nhận có LOOKUP và READ_DETAIL → Danh sách bệnh nhân → tìm Mẫu danh sách dài → trang 2 → ngày 22 trên WEB-LARGE-0026. Chọn 15 rồi mở khoảng 10–22/01/2025 | Đạt. 1.200 hồ sơ, 25 dòng/trang. Có 22, 15, 12 ở dòng. Ngày 22 có Xoa bóp 09:05–09:25 và Cứu 09:27–09:42 với hai người thực hiện. Mở rộng thấy ngày 10, Escape trả focus về đúng dòng và giữ từ khóa. Có thể chọn ngày bằng chạm |
| 04 · Lỗi tra cứu | Chuyển ngày khi ngắt đúng yêu cầu đọc lịch sử, sau đó Tải lại | Đạt. Không giữ kết quả ngày cũ. Đọc lại đúng ngày 12. Từ chối quyền không cho thử lại như lỗi mạng. Đổi người bệnh, lượt hoặc tài khoản hủy yêu cầu cũ |
| 05–08 · POS-25-S1 | Bác sĩ được giao → Bàn khám → chọn nhóm → xem thứ tự thủ thuật, số buổi và phiên bản → Áp dụng mẫu. Thử cả trường hợp không có gói tương ứng và ngừng mẫu khi nháp đang mở | Đạt. Không tự ký hay gắn gói. Khi nhận bản cập nhật, giữ nhận định, chặn ký nháp không còn hợp lệ, yêu cầu chọn lại. Sau ngừng, danh sách cho chỉ định mới không gợi mẫu đó |
| 09–10 · Giới hạn và phạm vi | Bàn khám → mẫu v2 có 4 mục, giới hạn 3 → điều chỉnh → kiểm phạm vi trước khi ký | Đạt. Chặn 4/3, bác sĩ tự chọn mục bỏ. Lưu đúng ba mục, mã chính, mã kèm, phiên bản và phạm vi buổi đó |
| 11–13 · Phiên bản | Người quản lý được phép → Danh mục → Bệnh và mẫu → Cổ thử → Mẫu liệu trình → Ngừng mẫu → Lịch sử mẫu | Đạt. Còn cả v1 và v2, so được 10 và 12 buổi. Kiểm riêng trên PostgreSQL giữ nguyên chỉ định đã ký với v1 sau khi phát hành và ngừng v2. Tài khoản chỉ đọc bị từ chối sửa |
| 14–15 · Giao việc | Điều phối có ASSIGN_GUIDE → chọn lượt → Xem chi tiết → thử lỗi tải, tải lại → chọn người → Giao hướng dẫn | Đạt. Khi lỗi không chọn được người từ dữ liệu cũ. Escape trở về nút giao. Xác nhận đúng người mới ghi. Lượt đang hướng dẫn chưa được giữ giường |
| 16–19 · POS-28-S1 | Hướng dẫn tại danh sách được giao → đón hai người → xác nhận đo khi có quyền → lọc mã hoặc tên không dấu → hoàn tất một người rồi gửi lại cùng khóa | Đạt. Lọc còn 1/2 không làm giảm tải. Gửi lặp trả cùng kết quả, tải từ 2 còn 1. Không ghi hoàn thành thủ thuật. Lượt chờ nhận hiển thị riêng |
| 20 · Bàn giao và LAN-01-S3 | Đang mở xác nhận trên máy A, Điều phối giao lại cho B. B nhận và hoàn tất rồi đóng tab | Đạt phần local. Hộp cũ đóng, máy A không còn lượt và lệnh cũ bị từ chối. Sau đóng tab, Điều phối thấy hoàn tất đúng lượt, chưa có giường hay pha mới |

## Căn cứ và giới hạn

- [Tệp 6, 08:50–10:00](../../requirements/oc07-2026-12-22/6.md) về mẫu theo nhóm. [Tệp 7, 03:30–06:35 và 11:40–12:20](../../requirements/oc07-2026-12-22/7.md) về lịch sử từng ngày và đón người. [Tệp 8, 00:00–00:32](../../requirements/oc07-2026-12-22/8.md) về danh sách đã chỉ định. [Tệp 9, 04:20–05:55](../../requirements/oc07-2026-12-22/9.md) về giao người và tải. Theo BN14A, D11, W6B, quyền hướng dẫn không tự cấp quyền xác nhận hộ.
- [Điều 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) là căn cứ rà phạm vi khai thác và bảo mật hồ sơ. [Hướng dẫn quy trình kỹ thuật chuyên ngành YHCT của Bộ Y tế](https://ydct.moh.gov.vn/static/files/uploads/d01f9a27a150dd744baf023670052fe32fd2a04e7d657198c6fd790605154dfb.pdf#page=1) là tài liệu chuyên môn. Mẫu, số buổi và giờ minh họa chỉ dùng để thử phần mềm. Các nút chọn ngày và cách lọc là lựa chọn UX.
- Chưa có tên miền và VPS thử. Cần đăng nhập bằng điện thoại thật được duyệt qua mạng ngoài phòng khám, xác nhận một lượt thử, đóng tab và đối chiếu đúng một kết quả ở bàn Điều phối. Chưa đo tốc độ sử dụng tại quầy. Đề nghị duyệt độ rõ ngày đến, tóm tắt mẫu và cách phân biệt tải thực với số khớp lọc.

## Kiểm thử

Chrome 159.0.8154.113 chạy có cửa sổ, PostgreSQL 18 cục bộ với cơ sở thử riêng. Đặt CLINICFLOW_SHOTS thành thư mục riêng cho từng bộ ảnh, build bằng `npm run web:build`. Chạy `node --env-file=.env scripts/<tên>.mjs --headed` với các lựa chọn sau.

- `web-access-smoke`, `catalog-smoke`, `oc07-team-smoke --guidance`.
- `oc07-clinical-smoke` từng lượt với `--category-review`, `--template-scope`, `--unbundled-order` và `--unbundled-order --retired-template`.
- 320 px dùng giảm chuyển động. Kiểm tràn ngang, bàn phím, chạm và vị trí sau đóng. Đã khắc phục hai vùng cuộn ở lịch sử hẹp và lỗi hai cặp trường lệch hàng ở 1024 px. Giữ phép đo lệch tối đa 1 px. Khi chạy lại, chờ đúng trạng thái đã nhận trước khi đo và đóng thông báo trước lúc chụp Danh mục.
- `npm test` đạt 543 ca trên 81 tệp, gồm hủy kết quả muộn, sửa khoảng và thu hồi quyền. `npm run test:pg` đạt 179 ca trên 57 tệp. Typecheck, lint, kiểm ranh giới import và build web đạt. Log máy thử theo tên `tmp/ws-741-*.log`.
