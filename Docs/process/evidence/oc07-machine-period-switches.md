# OC-07 · Giá máy, xuất đồng thời và công tắc quy trình

Ngày 31/12/2026 · Bản làm việc local sau [3174d02](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/3174d0297081c6f66e7a1f115db02f72c56f1a7e). Các phiên Chrome 159 chạy trên cùng PC, PostgreSQL 18.7 tách biệt, dữ liệu giả. Kế thừa [kiểm hai trạm](oc07-report-stations-values.md).

## Phạm vi và căn cứ

- [Trao đổi 2, 00:55–02:30 và 03:55–05:05](../../requirements/oc07-2026-12-22/2.md) nêu việc bật tắt bước làm và đơn giá công khám, thủ thuật, máy. [Trao đổi 5, 46:45–49:25](../../requirements/oc07-2026-12-22/5.md) yêu cầu đối chiếu tổng số thủ thuật và người thực hiện.
- [Điều 110 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) là căn cứ tham chiếu về giá dịch vụ. W8A, Q107–108 và [POS-24, POS-26, POS-29–31](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) quy định cách tổng hợp nội bộ trong ClinicFlow. Số liệu thử không chứng minh thực thu, tiền lương hay điều kiện thanh toán bảo hiểm.
- Không thay đổi hợp đồng API ở lượt này. Giữ số tiền gốc và phép phân bổ. Trong Excel giá trị, tiêu đề đếm đổi từ “Số lần” thành “Số dòng” ở Tổng quan, Theo ngày và Theo thủ thuật. Giữ thứ tự và giá trị cột. Báo cáo ngày vẫn đếm từng lần thực hiện.

## Kịch bản và kết quả kiểm tra

| Mục | Vị trí và thao tác | Kết quả đối chiếu |
|---|---|---|
| 5.24 | A xem trước sửa giá Điện châm từ 90.000 về 85.000. B đang xuất bản 247.000. Giữ truy vấn tên máy trong CSDL thử sau khi đọc số liệu, để A ghi xong mới cho B tiếp tục. | B nhận 409, không nhận tệp và không có biên nhận mới. Gửi lại lệnh sửa và tải bản cũ đều bị chặn. Giữ biên nhận, mã băm và phiên bản cũ. Kỳ liên quan tăng đúng một lần sửa, chênh lệch thêm −5.000. Hai trạm đọc lại cùng tổng 242.000 gồm 230.000 thủ thuật và 12.000 tiền máy v1. Giờ thực hiện và người thực hiện giữ nguyên. |
| 7.40 | Hệ thống → Cấu hình nghiệp vụ → Chức năng. Hai người quản lý thử bốn tổ hợp báo cáo và phân bổ. Hủy bằng Escape rồi xác nhận. | Hủy không gửi PATCH. Mỗi lần xác nhận chỉ ghi một lần. Báo cáo tắt chặn xem và tải dù đã chọn phân bổ. Tắt riêng phân bổ còn tổng, API và Excel 6 trang ẩn phần theo người. Cả hai bật, tài khoản đủ quyền nhận 7 trang. Hướng dẫn không xem hoặc xuất giá. |
| 7.40 | Tắt Nháp qua Hồ sơ khi hai yêu cầu đang chờ. | Từ chối nếu số việc đổi. Ngừng giao mới, hoàn tất lần lượt 2 → 1 → 0. Hồ sơ không ký thay bác sĩ. |
| 7.42 | Điều phối → Lịch tài nguyên. Tìm “cuu”, lọc phòng, mở lựa chọn, rồi đổi trạng thái nhận việc ở trạm khác. | Khe 22 phút dùng 17 còn 5. Lượt 45 phút cần thêm 2 phút đệm không xếp vào khe 45 phút. Không giữ chỗ tự động. Cập nhật giữ bộ lọc, bỏ phương án cũ. Escape trả focus. |
| 7.42, 7.46 | Báo cáo ngày → mở hai nhân viên ở CF7-08. Sang Giá trị dịch vụ → Tổng quan, Từng lần, Nhân viên. Chạy hai CSDL độc lập. | Một lần Điện châm, hai người, tạm dừng và tiếp tục. Khi lần chạy đầu đã gồm máy, giá riêng bắt đầu lúc chạy lại không làm tăng 90.000. Khi đã có giá riêng lúc chạy đầu, chỉ một dòng máy 12.000 kể cả khi gửi lại. Phần chỉ có tiền máy ghi “Tiền máy riêng”, không báo thiếu phân bổ. |
| 7.46 | Hồ sơ → Đối chiếu kỳ. Đính chính qua nửa đêm, thử ngoại tuyến, nối lại, thu hồi quyền. Kiểm Tồn cuối ngày ở KTV, bác sĩ và Hồ sơ. | Hai kỳ và hai ngày bị ảnh hưởng vẫn còn nhắc. Tải không tự xác nhận lưu. Mất quyền không còn xem được kỳ. Quá hạn chỉ nhắc kiểm tra. Đợt đang mở không bị ép ra viện. Thử hủy bàn giao 100 việc, không ghi. |
| 5.24, 7.46 | Diễn tập đợt qua ba kỳ, kiểm ngày 07 hai lần, ngày 03 vắng và phát lại đính chính. | 4 lượt, 7 bước, 5 lần thực hiện. Không sinh dịch vụ ngày vắng. Chỉ hai kỳ cần xuất lại. Ba tệp gốc còn nguyên. Kiểm này không thay mẫu thật của 8.20. |

## Cách chạy lại

Theo [README](../../../README.md) dùng CSDL thử riêng. Dựng bằng `npm run web:build`, đặt `CLINICFLOW_SHOTS` trỏ vào thư mục ảnh riêng cho từng lượt. Các ca web dưới đây dùng `node --env-file=.env` trước tên script khi chạy thủ công. Lúc kiểm tự động truyền cấu hình cụm thử qua môi trường.

- [Kiểm hai trạm](../../../scripts/demo/service-stations.mjs) qua `scripts/oc07-team-smoke.mjs --overview --headed` và `scripts/oc07-team-smoke.mjs --included-machine --headed`. Ca giá dùng chứng cứ pha dựng trước trong CSDL thử. Đọc nội dung bảng tính, kỳ, phiên bản, quyền, biên nhận và nhật ký.
- [Bốn tổ hợp và giá](../../../scripts/oc07-service-values.mjs) qua `scripts/oc07-service-values.mjs`. Đã thử lỗi giữa giao dịch và xác nhận hoàn tác, kiểm dữ liệu 30.000 dòng. So sánh tập đọc ngày và nhóm lần lượt 5 và 6 khối khi dùng chỉ mục, cùng 7.521 khối khi quét. Đây là phép đo cục bộ.
- `scripts/oc07-clinical-smoke.mjs --book-draft --switch-drafts --headed`, `scripts/oc07-team-smoke.mjs --gap-review --headed`, `scripts/oc07-clinical-smoke.mjs --record-recheck --midnight --period-review --headed`, `scripts/oc07-record-desk-smoke.mjs --headed`, `scripts/oc07-shared-calendar.mjs --three-periods`.
- 22 ảnh chọn từ Chrome để duyệt, kèm kích thước và thao tác trong review.html cục bộ. Các ca báo cáo có khung 1440, 1024, 768, 390 và 320 px tùy trang. Điện thoại và máy tính bảng là giả lập. Không gửi dữ liệu tới VPS, OneDrive hoặc phần mềm bên nhận.

## Hồi quy

Dựng web, TypeScript, ESLint, Prettier các tệp sửa và kiểm ranh giới kiến trúc đạt. Bộ unit, HTTP và frontend đạt 658/658 trong 90 tệp. PostgreSQL đạt 64/64 trong hai tệp oc07-web-access và operational-kpis, gồm [tranh chấp cấp tệp kỳ](../../../tests/integration/period-reconciliation.ts), kiểm giá máy theo thời điểm thực và thu hồi quyền. Không chạy lại toàn bộ G5 hoặc nghiệm thu G6, không thay cấu hình triển khai.

Nhật ký tại máy thử trong `tmp/g2-ux524-NOB0jJ` (giá trị, công tắc và hai cách tính máy), `tmp/g2-reg740-P0ULle` (nháp, khoảng trống, kỳ và tích hợp), `tmp/g2-end742-yjFnfI` (tồn cuối ngày). Một lần thử không khởi động được PostgreSQL vì Windows từ chối cổng 55532. Đã chạy lại thành công trên cổng local 55530 sau khi cụm thử trước tắt.
