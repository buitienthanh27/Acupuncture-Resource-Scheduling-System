# OC-07 · Theo dõi đợt điều trị đang mở

Trong **Hệ thống → Mẫu phân quyền**, quản trị viên tạo hoặc sửa mẫu **Tiếp nhận**, chọn **Theo dõi đợt mở** và gán mẫu cho tài khoản phù hợp. Khi nhân viên đăng nhập Tiếp nhận, tab **Theo dõi đợt mở** xuất hiện bên cạnh **Lượt hôm nay**. Chọn khoảng ngày mốc và trạng thái **Đã bắt đầu**, **Chưa bắt đầu** hoặc **Tất cả**. Mục này chỉ đọc.

| Kịch bản | Kiểm thử |
|---|---|
| POS-16-S1 | Buổi bảo lưu bắt đầu trước nửa đêm Việt Nam. Mốc giữ ngày bắt đầu thật dù giờ nhập rơi ngày hôm sau và người bệnh đã quay lại. |
| POS-16-S2 | Đợt chưa bắt đầu tính từ mốc ký chỉ định đã xác nhận trong đợt, kể cả khi một người khác sửa chỉ định sau đó có lưu vết. Loại đợt đã đóng, chỉ định nháp, phiếu đang xác minh, lượt sao chỉ định và mốc điều trị của đợt trước khỏi việc xác định ngày. |
| POS-16-S3 | Tạo mẫu chưa gán, Tiếp nhận thường và Điều phối đều không có dữ liệu. Mẫu mới và mẫu sao chép trên giao diện bỏ chọn quyền. Sau khi quản trị bỏ quyền trong mẫu, API từ chối cookie cũ và refresh token, SSE đóng và trình duyệt gỡ danh sách. Đăng nhập lại vẫn tiếp nhận được, tab theo dõi vắng và API trực tiếp trả 403. |

Kịch bản Chromium dùng dữ liệu giả trong schema riêng. Chạy `node --env-file=.env scripts/oc07-clinical-smoke.mjs --course-tracking` với bản dựng web. Unit kiểm quyền được chọn, hai loại mốc, ngày Việt Nam và con trỏ.

Đã kiểm giao diện 1440×900, 1024×768, 390×844 và 320×680, bàn phím và giảm chuyển động. Đọc theo trang 25 đợt, thêm một dòng để biết còn trang sau. Hồi quy ứng dụng đạt 435 bài và PostgreSQL đạt 164 bài. Chromium kiểm lại sáu vị trí, mẫu quyền, phiên, refresh và SSE.

## Đo truy vấn

Dữ liệu giả gồm 27.000 đợt với 2.000 đang mở, 216.000 lượt và 1.000 buổi đã thực sự bắt đầu. `EXPLAIN (ANALYZE, BUFFERS)` lấy trung vị năm lần trên cache nóng. Hai cách đều trả đúng loại mốc, ngày, giới hạn trang và con trỏ trong bộ giả.

| Bộ lọc | Trước tối ưu | Sau tối ưu | Khối bộ đệm trước → sau |
|---|---:|---:|---:|
| Tất cả | 310,338 ms | 55,475 ms | 72.196 → 11.342 |
| Đã bắt đầu | 304,220 ms | 45,040 ms | 58.964 → 8.261 |
| Chưa bắt đầu | 323,389 ms | 91,403 ms | 72.196 → 8.342 |

Truy vấn dùng khóa chính hồ sơ và chỉ mục đợt mở hiện có. Không thêm migration hoặc chi phí ghi chỉ mục. Chưa đo trên VPS và dữ liệu thật.
