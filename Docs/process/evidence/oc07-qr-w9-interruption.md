# OC-07 · Gián đoạn đầu đọc và đối chiếu W9

01/01/2027 · Bản làm việc local sau [44f91d3](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/44f91d3f4039a3a8292903d775f4385fe50ae3bc). Tiếp nhận và Hồ sơ, dữ liệu giả trên PostgreSQL tạm, trình duyệt Chrome trên PC. Bổ sung cho [phiếu năm mục](oc07-mixed-trial.md) và [đối chiếu ba kỳ](oc07-machine-handoffs-44f91d3.md). Không đổi quyền, API, chỉ định hay cách xác nhận nghiệp vụ.

## Kết quả theo màn hình

| Vị trí và thao tác | Kết quả quan sát |
| --- | --- |
| Tiếp nhận có quyền tra cứu và tạo, QR đã bật. Chọn Quét QR, nhập mã A rồi Enter | Hiện nháp đúng tên và ngày sinh, chưa tự lưu hoặc mở lượt |
| Mã B cùng số, C cùng số nhưng khác tên và ngày sinh, D đọc dở | Hiện trùng, chỉ rõ 2 sai lệch, chặn mã thiếu tại trình duyệt. Bốn mã chỉ tạo ba yêu cầu đối chiếu |
| Quét B, hủy trước phản hồi, mở ngay A rồi trả phản hồi B muộn | Chỉ hiện A. Không hiện thông tin trùng của B. Bấm Escape, tìm tay BN-QR-02 chưa có số vẫn đúng người. Giữ nguyên phiên bản, thông tin và số lượt. Không có truy cập ảnh căn cước |
| Hồ sơ được giao POS15-SEPARATE, mở Sao chép dữ liệu. Dùng Chép và kiểm khi clipboard bị chặn | Hiện phần chọn tay. Kiểm đúng giá trị từng trường và chưa có biên nhận trước khi bấm xác nhận. Tài khoản khác không được giao bị chặn |
| Giữ phản hồi sau khi máy chủ đã lưu trường đầu rồi ngắt mạng riêng phiên Chrome | Ẩn toàn bộ màn hình hồ sơ. Kết nối lại và mở đúng hồ sơ thấy 1/3, một POST và một biên nhận. Sau khi xác nhận hai trường còn lại và tải lại thấy 3/3, ba POST và ba biên nhận |
| Đối chiếu kỳ rồi tải lại Excel | Hai kỳ có 0 và 1 dịch vụ. Tải lại trùng từng byte, một tệp đã phát, chưa có bằng chứng lưu và chưa ghi ra viện |

Kiểm luồng chính ở 1366 × 768 với giảm chuyển động, có Enter, Escape và thao tác chạm giả lập. Kiểm riêng nháp sau đổi người và W9 sau kết nối lại ở 1024 × 768, 390 × 844, 320 × 680. Trang và hộp thoại không tràn ngang. [Kịch bản chạy](../../../scripts/oc07-mixed-trial.mjs) dùng máy chủ và giao dịch thật trên bộ giả, giữ hoặc bỏ phản hồi tại trình duyệt. Clipboard hệ điều hành bị chặn có chủ ý. Không tự gửi thông tin qua phần mềm thứ hai.

## Lỗi và kiểm hồi quy

- Trước sửa 5/26 ca tập trung chưa đạt. [Đầu đọc](../../../src/frontend/src/components/PatientQrReader/PatientQrReader.tsx) còn giữ phần mã đọc dở khi ẩn trang, yêu cầu đang đối chiếu chưa bị hủy khi ẩn hoặc mất mạng. Nay xóa ô, hủy yêu cầu và không nhận lại dữ liệu của lần trước. [Kiểm thành phần](../../../tests/frontend/oc07-qr-reader.test.tsx) giả lập ẩn trang và mất mạng, kể cả phản hồi về khi đã quét tiếp.
- [Luồng W9](../../../src/frontend/src/hooks/useLegacyEntry.ts) chưa xử lý riêng mất kết nối khi lệnh đang gửi, cả có và không có cập nhật SSE. Nay hủy chờ phản hồi, bỏ dữ liệu và yêu cầu kiểm lại trước khi tiếp tục. Không coi hủy chờ là hoàn tác ghi. [Kiểm hook](../../../tests/frontend/legacy-entry.test.tsx) xác nhận phản hồi cũ không ghi đè kết quả đọc mới. Trong bản web, lớp phiên dùng chung còn ẩn cả trang khi mất mạng. Hai mức kiểm tách riêng.
- Sau sửa 26/26 ca tập trung đạt, nằm trong 681/681 test của 93 tệp qua `npm test`. Kiểm kiểu, ESLint, quy tắc kiến trúc và bản dựng web đạt. Bản dựng có cảnh báo chỉ thị thư viện `use client` của React Router.
- `node scripts/oc07-mixed-trial.mjs --headed` sau `npm run web:build` đạt. `node scripts/oc07-legacy-entry-smoke.mjs --headed` xác nhận không tự ghi khi chép, chỉ trường giờ đã sửa bị nhắc lại. 7/7 ca chọn lọc trong `tests/integration/oc07-web-access.test.ts` đạt với bộ lọc `POS-17-S|POS-18-S|W9 and period|6.21 POS-26`. Không tính 52 ca ngoài bộ lọc.
- Ảnh cục bộ trong `tmp/oc07-mixed-trial/`. Báo cáo `tmp/ClinicFlow-OC07-44f91d3-QR-W9.html` chứa 16 ảnh chạy thật. Không đưa tệp sinh vào Git.

## Phạm vi còn mở

1.14 và 8.15 vẫn chờ đầu đọc, bộ gõ, thao tác tại quầy và đối chiếu với phần mềm cũ thật bằng dữ liệu thử. Chưa xác nhận thời gian thao tác, việc dán vào ứng dụng đích hoặc lưu thành công bên nhận. Không mở ảnh thật theo 5.14A. Không chạy lại G5 hoặc kiểm phát hành đợt này.

Căn cứ [ghi âm 1, 00:40–01:40](../../requirements/oc07-2026-12-22/1.md), [ghi âm 5, 26:40–28:15 và 33:15–36:35](../../requirements/oc07-2026-12-22/5.md), W9, POS-17-S1 và POS-18-S4/S5. Đối chiếu [Điều 10 và 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) về bảo mật thông tin. Việc xóa mã dở, ẩn màn hình và yêu cầu đối chiếu lại là cách xử lý của ClinicFlow.
