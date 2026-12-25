# OC-07 · Kết thúc đợt và kiểm lại giấy

Mục 7.34 · POS-15-S1 và POS-15-S5. Chạy Playwright với Chrome 159 có cửa sổ, Windows, PostgreSQL 18 trong schema riêng và dữ liệu giả. Mỗi trạm dùng một phiên.

| Kịch bản | Kết quả kiểm tại máy |
| --- | --- |
| **Kết thúc ở 6/15** | Bác sĩ phụ trách ký trực tiếp. Điều phối được cấp quyền ghi riêng theo giấy, chọn bác sĩ và ngày ký, xác nhận đã đối chiếu bản gốc. Lưu đúng nguồn và người nhập. Không tạo thêm buổi hoặc mốc ra viện. Từ chối ngày ký tương lai và đợt còn vệ sinh. |
| **Đính chính trước ra viện** | Hồ sơ hoàn thiện, phát hiện sai, trả giấy ghi lý do. API chặn ra viện cả khi chờ bản sửa và khi bản sửa chờ kiểm. Điều phối đính chính sang chuyển viện có nơi chuyển, gửi lại cùng khóa chỉ trả biên nhận. Lệnh mới với phiên bản cũ bị từ chối. Hồ sơ xem phần trước và sau, xác nhận đã kiểm rồi mới ghi ra viện. |
| **Đính chính sau ra viện** | Một bản sửa mới tạo việc kiểm đích danh cho người phụ trách. Tài khoản Hồ sơ khác không đọc được. Kiểm lại làm việc rời hàng, giữ nguyên các mốc và người đã hoàn thiện, ra viện cùng số buổi và các phiên bản trước. |
| **Giao diện** | Kiểm được thứ tự thao tác và không tràn ngang trên 1440×900, 1024×768, 390×844 và 320×680. Dùng modal xác nhận chung và trạng thái riêng cho chờ sửa/chờ kiểm. Luồng không yêu cầu tích từng buổi. |

Dữ liệu giấy không kèm ảnh. Hai quyền của Điều phối là lựa chọn riêng trong mẫu phân quyền. Hồ sơ lịch sử chưa có bản giấy có cấu trúc vẫn giữ căn cứ cũ. Mã bệnh nhân, số đợt và ngày bắt đầu được hiển thị khi chọn trên màn Điều phối. Chưa nghiệm thu giấy thực tế ở phòng khám.

Đo `EXPLAIN (ANALYZE, BUFFERS)` trên 12.000 người và bản giấy giả. Tra cứu theo mã trả đúng đợt và tiến độ, dùng khóa duy nhất mã bệnh nhân, chỉ mục đợt theo người, chỉ mục của lượt gần nhất và khóa chính đợt/phiên bản giấy. Lần đo local có 12 khối đọc từ bộ nhớ đệm, 0 khối đọc đĩa. Không thêm chỉ mục riêng cho dây truy vấn này.

Chạy lại bằng `node --env-file=.env scripts/oc07-clinical-smoke.mjs --paper-closure --headed` sau khi có PostgreSQL thử và bản build web. [Kịch bản tự động](../../../scripts/demo/paper-closure.mjs) · [Dữ liệu giả](../../../tests/integration/fixtures/oc07-course-closure.sql)

## Hồi quy

- 437 bài unit, HTTP và frontend, 165 bài PostgreSQL trong 57 tệp, build web, TypeScript và lint đạt. PostgreSQL chạy cả nhánh vệ sinh và hoàn tất theo đồng hồ thật với `CLINICFLOW_WAIT_CLEAN=1`.
- Tám kịch bản Chrome cũ đạt gồm bốn biến thể Clinical, xác nhận gộp ra viện, đăng xuất máy dùng chung, ghi thay và sáu vị trí. Clinical đầy đủ hết thời gian chờ màn đăng nhập ở lượt chạy đồng thời. Chạy riêng lại đạt, gồm vệ sinh theo giờ thật, hai lần trả, bàn giao hồ sơ và ghi ra viện riêng.
- OpenSpec strict đạt 12/12, schema `intent-driven` hợp lệ, doctor báo healthy, check-process đạt 9/9.
