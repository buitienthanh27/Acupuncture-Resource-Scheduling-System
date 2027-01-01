# OC-07 · 1.14 và 8.15 · Quét căn cước và nhập dữ liệu sang hệ thống cũ

01/01/2027 · Bản làm việc sau [2f0a351](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/2f0a35134c80910b8be24ba406ce0ad799c3825c). Chỉ dùng thẻ, hồ sơ, ảnh và tài khoản giả. PostgreSQL 18 tạm trên loopback. Không truy cập VPS, Transport hay phần mềm đối tác.

## Kết quả theo màn hình

| Kịch bản | Thao tác và kết quả đã kiểm |
| --- | --- |
| POS-17-S1 · Tiếp nhận có quyền tra cứu và tạo, đã bật QR | Vào Bệnh nhân → Quét QR. Mã A điền trước tên có dấu và ngày sinh. B nhận ra số đã có. C cùng số báo hai khác biệt. D bị cắt, ô được xóa, không gửi đối chiếu. Chọn **Tìm hồ sơ** trả tiêu điểm về ô tìm trống. **Nhập tay** vẫn mở biểu mẫu. |
| Hồ sơ cũ chưa có số | Quét tên ở dạng Unicode tách dấu và ngày sinh của BN-QR-02 với số mới. Chỉ hiện đúng ứng viên. Trước sửa, Enter tiếp theo đóng ngăn vì tiêu điểm ở nút Đóng. Sau sửa, giữ nguyên vùng đối chiếu. Chọn hồ sơ → Quay lại giữ so sánh. Xác nhận mở chỉ tìm theo mã cũ. |
| Chuyển người trong lúc chờ | Giữ phản hồi của BN-QR-01 cho đến khi đã tìm BN-QR-02. Phản hồi cũ không mở lại ngăn, không đổi người. Mỗi lượt thử Tiếp nhận có 7 yêu cầu tra trùng. Kiểm phiên bản, tên, ngày sinh, số của hai hồ sơ và tổng số hồ sơ, lượt trước và sau đều giống nhau. |
| POS-17-S4 · 5.14A | Bản web thường không có nút hoặc yêu cầu ảnh. Môi trường ảnh giả riêng kiểm quyền đọc, thay, xóa và lịch sử. Lỗi ghi nhật ký hoàn tác thay ảnh. Xóa thiếu lý do hoặc sai quyền bị chặn, xóa hợp lệ xóa cả ảnh nhỏ, giữ số, người và nhật ký. Chỉ có quyền lịch sử không đọc được ảnh. |
| POS-18-S4 · Hồ sơ được giao POS15-SEPARATE | Chọn Sao chép dữ liệu → Chép và kiểm. Trình duyệt chặn clipboard. Bài thử lấy đúng phần văn bản đã chọn và mô phỏng nhập vào phiếu ngoại tuyến trong ngữ cảnh riêng. Cố ý đưa tên thủ thuật vào ô mã nhân viên rồi chọn Quay lại. Không có lệnh xác nhận hoặc biên nhận. Người dùng đối chiếu bên đích, ClinicFlow không đọc hay phát hiện nhầm ô ở phần mềm khác. |
| W9 · Cùng lượt qua nửa đêm | Kiểm mã người, ngày trên phiếu và từng hộp. So từng giá trị Xoa bóp, CF7-T1 và 23:41:00 – 00:01:00 trước khi xác nhận. Ngắt mạng sau lần ghi đầu, mở lại còn đúng 1/3. Sau ba lần xác nhận và tải lại có 3/3, đúng ba lệnh. SQL đối chiếu cả ba trường với bệnh nhân, đợt, lượt, lần thực hiện, ngày kết thúc tại Việt Nam và tài khoản ở vị trí Hồ sơ. Tài khoản khác không được giao nhận 403. Không ghi ra viện, không sinh biên nhận lưu tệp kỳ. |

## Phạm vi kiểm chứng

- [Hộp QR](../../../src/frontend/src/components/PatientQrReader/PatientQrReader.tsx), [quầy](../../../src/frontend/src/features/intake/WebDesk.tsx) và [biểu mẫu](../../../src/frontend/src/features/intake/WebPatientForm.tsx#L57) dùng lại cơ chế hủy yêu cầu và trả tiêu điểm. Giữ nguyên API, phân quyền và điều kiện ghi.
- [Ca hai vị trí](../../../scripts/oc07-mixed-trial.mjs) chạy bằng `npm run test:mixed-trial`. Sau bản dựng, dùng `node scripts/oc07-mixed-trial.mjs --headed` để xem Chrome. Thêm `--mobile=android` hoặc `--mobile=ios` để kiểm riêng Tiếp nhận. Cần PostgreSQL tạm theo [phiếu thử](oc07-mixed-trial.md) và trình duyệt tương ứng. Phiếu đích chỉ tồn tại trong bài thử.
- Chrome PC 1366×768. Kiểm thêm khung 1024×768, 390×844, 320×680. Tiếp nhận giả lập Pixel 7 trên Chromium 159 và iPhone 15 trên WebKit 27.2. [Kiểm giao diện định danh](../../../scripts/oc07-identity-ui.mjs) ở 1440, 1024, 390 và 320 px. [Ảnh giả](../../../scripts/oc07-patient-images.mjs) và [kiểm W9 khi sửa giờ](../../../scripts/oc07-legacy-entry-smoke.mjs) đạt.
- `npm test -- --maxWorkers=4` đạt 687/687 trong 94 tệp. [Kiểm tích hợp](../../../tests/integration/oc07-web-access.test.ts) đạt 7/7 ca chọn bằng `POS-17-S|POS-18-S|W9 and period|6.21 POS-26`, bỏ 52 ca ngoài bộ lọc và loại `tmp/**`. Dựng web, kiểm kiểu, ESLint và kiến trúc đạt. Vite còn cảnh báo chỉ thị `use client` của thư viện. Không chạy toàn bộ G5.
- Ảnh và log cục bộ ở `tmp/qrw9/`. Xem `tmp/ClinicFlow-OC07-114-815.html`. Không đưa tệp sinh vào Git.

## Điều kiện còn mở

- **1.14** cần đối chiếu mẫu thử và thao tác tại quầy với người phụ trách. Cấu trúc bảy trường trong bài thử là giả định của bộ mô phỏng. Giữ tắt ảnh thật theo 5.14A.
- **8.15** cần đầu đọc thực tế với thẻ giả, ghi cách kết nối, bộ gõ, dấu tiếng Việt và phím kết thúc. Thử cả thẻ lỗi và trường hợp không có thẻ. Trên phần mềm đích được phép dùng để thử, người phụ trách kiểm đúng người, ngày, ba trường và trường hợp dán sai rồi hủy. Xác nhận W9 chỉ ghi thao tác của người nhập. Chưa xác nhận clipboard của máy thật hay việc lưu bên nhận.

Căn cứ [ghi âm 1, 00:40–01:40](../../requirements/oc07-2026-12-22/1.md), [ghi âm 5, 26:40–28:15 và 33:15–36:35](../../requirements/oc07-2026-12-22/5.md) và [quyết định W9](../../requirements/oc07-web-review.md). Đối chiếu các trường QR trong [Thông tư 16/2024/TT-BCA](https://congbao.chinhphu.vn/tai-ve-van-ban-so-16-2024-tt-bca-42001-50372?format=pdf#page=4) và phạm vi sử dụng thông tin tại [Điều 69 Luật Khám bệnh, chữa bệnh](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/26-vbhn-vpqh.pdf#page=42). Thao tác quầy và xác nhận từng trường là lựa chọn của phòng khám.
