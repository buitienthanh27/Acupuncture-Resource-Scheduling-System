# OC-07 · 5.25 · Giao việc và chuyển pha đồng thời

Ngày 27/12/2026. Kiểm trên PostgreSQL 18 cô lập và Chrome 159, dữ liệu giả. Mốc trước việc này là `a0b3368`. [Kịch bản OC-07](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md).

## Cách xem trên web

Mở /worklist theo vị trí. Ảnh từ ứng dụng Chrome có cửa sổ, dùng hai bộ dữ liệu riêng. Tệp bàn giao ClinicFlow-OC07-525-review.html có 18 tình huống ở 1440×900, 1024×768, 390×844 và 320×680. Không lưu ảnh bệnh nhân trong Git.

| Ảnh và vị trí | Thao tác | Mong đợi và kết quả |
| --- | --- | --- |
| 01–04 · Điều phối và Hướng dẫn | Chọn CF7-07, giao đích danh, tiếp tục với CF7-10. Đón hai người, hoàn tất một, thử lại, bàn giao người còn lại | Đạt. Escape trả focus, Enter mở lại. Không còn hộp xác nhận sau lưu. Đang hướng dẫn từ 2 còn 1, không tính chờ nhận. Người cũ không thể hoàn tất hộ, người mới phải nhận. Không tự phân giường. |
| 05–07 · Bàn khám, Điều phối | Ký chỉ định cho CF7-01, đối chiếu phương án và lịch | Đạt. Phân biệt dự kiến với thực hiện. Kiểm thêm phòng P03 vừa đầy ở trạm khác, bỏ duyệt cũ và giữ nháp. |
| 08–11 · Thực hiện và Điều phối | Thiết lập, chạy máy, chờ đủ đệm, bắt đầu pha trực tiếp. Tải lại, báo giờ khác dự kiến, đối chiếu giường G05 | Đạt. Giữ hai mốc thời gian, chặn kết thúc máy khi pha chèn đang chạy. Sau xác nhận riêng, thu máy, rời giường và chờ đủ thời gian vệ sinh mới xác nhận sạch. |
| 12–18 · Bác sĩ và Hồ sơ | Thử thiếu quyết định, kết thúc sớm có căn cứ, hai lượt bổ sung, hoàn thiện và bàn giao từng hồ sơ | Đạt. Không tự ghi ra viện. Người cũ mất quyền, người nhận xem lại được cả hai lượt trao đổi và cần quyền ra viện riêng. |

Đề nghị duyệt tốc độ giao liên tiếp, tải từng người và cách hiển thị hai đồng hồ. Các kích thước là viewport Chrome trên cùng PC. Ảnh bàn giao từng hồ sơ không mô tả công tắc tắt phòng riêng.

## Kiểm chứng giao dịch

- [Bộ kiểm PostgreSQL](../../../tests/integration/oc07-web-access.test.ts) giữ khóa lượt thử, đợi thấy cả hai giao dịch bị chặn trực tiếp hoặc nối tiếp bằng pg_locks và pg_blocking_pids rồi mới nhả. Không giả lập kết quả ghi.
- POS-28-S1. Hai tài khoản Điều phối trên hai phiên đồng thời giao cùng lượt. Một HTTP 200 và một 409. Thử sai người trả 404, gửi lại cùng khóa nhận cùng biên nhận. Không ghi hoàn tất thủ thuật. Đã sửa hai khóa React trùng nhau giữa giao hướng dẫn và dừng lượt. Tái hiện hộp xác nhận còn che màn hình dù đã ghi trước khi sửa, kiểm lại cho đến khi hộp thoại rời DOM.
- POS-29-S2. Thử thiếu căn cứ, sai chiều cặp, rút quy tắc và trùng thời gian trực tiếp. Một người đủ điều kiện dùng hai trạm cùng bắt đầu pha chèn chỉ tăng một phiên bản. Thử thêm hai người khác nhau. Khi cùng kết thúc hai pha, chỉ pha trực tiếp thành công, máy còn người giám sát. Giữ một giường theo kế hoạch, một giường thực tế xuyên suốt khoảng chồng, hai mã thực hiện và bốn công đoạn hoàn tất. Nhật ký WEB_START_STEP thêm stepId để đối chiếu với WEB_COMPLETE_STEP.
- POS-30-S1. [Bước bàn giao trong giao dịch cấu hình](../../../src/backend/application/use-cases/identity/record-desk-handover.ts) kiểm phiên quản lý, khóa cấu hình và toàn bộ phân công Hồ sơ chưa kết thúc. Kiểm đúng lượt, mã việc, phiên bản, người nhận, liên kết nhân viên và quyền tại DOCTOR. Thử thiếu người, trùng bản xác nhận, sai phiên bản, chỉ có quyền ở RECORDS, thu quyền và lỗi sau khi ghi đều giữ nguyên việc và nhật ký. Hai yêu cầu đồng thời chỉ một thành công. Bản cũ bị từ chối, giữ nguyên yêu cầu bổ sung, chưa hoàn thiện và chưa ra viện.
- Phạm vi 5.25 chỉ kiểm phần PostgreSQL của POS-30-S1. Chưa mở API hoặc giao diện tắt phòng. 4.41 còn phải ghép cấu hình và bàn giao vào cùng giao dịch, kiểm quyền đọc và xử lý theo vị trí, nhắc việc cuối ngày. 6.21 kiểm API. Không dùng cờ cho phép nháp để thay thế. Không mở thêm quyền mặc định.

## Kết quả tái kiểm

- npm test đạt 499/499 và sau khi bổ sung hai kiểm thử kiến trúc web đạt 501/501 trên 75 tệp. npm run test:pg đạt 174/174 trên 57 tệp. Sau khi thêm kiểm lỗi lưu cấu hình, chạy lại riêng POS-28-S1 và POS-30-S1 đạt 2/2.
- npm run lint, npm run typecheck, npm run web:build đạt. Kiểm kiến trúc backend 239 tệp. Vite còn cảnh báo chỉ thị use client và gói chính 694,16 kB trước gzip.
- [Đo tải](../../../scripts/bench-record-review.mjs) với --desk trong schema tạm, 30.000 việc đã kết thúc, 50 việc mở thêm và 1 việc có sẵn. EXPLAIN ANALYZE BUFFERS WAL cho cùng 51 mã như đối chiếu bằng trạng thái, dùng open_recipient_work, 55 khối trúng bộ đệm, 0 đọc đĩa, 0,113 ms ở lượt đo nóng. Hai chỉ mục một người nhận và việc mở mỗi chỉ mục 16 KiB. Thêm 1.000 dòng mất 48,046 ms, 358.536 byte WAL. Không thêm chỉ mục. Đây là số đo máy thử, không suy ra SLA.
- Chạy sau web:build với biến môi trường trỏ CSDL thử, Chrome và CLINICFLOW_SHOTS trỏ thư mục ảnh riêng. Chạy oc07-team-smoke.mjs --guidance --headed, oc07-team-smoke.mjs --room --headed và oc07-clinical-smoke.mjs --headed. Xem [kịch bản Hướng dẫn](../../../scripts/oc07-guide-smoke.mjs) và [kịch bản chuyển pha](../../../scripts/oc07-clinical-smoke.mjs).

## Căn cứ

- [Bản trích 2, 00:55–02:30](../../requirements/oc07-2026-12-22/2.md), [7, 10:30–12:20](../../requirements/oc07-2026-12-22/7.md), [9, 04:20–05:55 và 08:20–11:35](../../requirements/oc07-2026-12-22/9.md). [D07, D11](../../requirements/oc07-brd-review.md) và [W5A, W7A](../../requirements/oc07-web-review.md) quy định người chịu trách nhiệm và cách kiểm pha theo quy trình khách hàng.
- [Thông tư 32/2023/TT-BYT, Điều 52](https://trungtamytekhanhson.khanhhoa.gov.vn/wp-content/uploads/2024/01/Th%C3%B4ng-t%C6%B0-32-2023-TT-BYT.pdf#page=45) là căn cứ đối chiếu việc ghi người và thời gian. Tham chiếu [hướng dẫn Điện châm tại Quyết định 486/QĐ-BYT](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf#page=5) cùng [Quyết định 2149/QĐ-BYT sửa thời điểm áp dụng](https://bvphcn.hatinh.gov.vn/quyet-dinh-2149-qd-byt-sua-doi-quy-dinh-ve-hieu-luc-thi-hanh-thoi-diem-ap-dung-tai-quyet-dinh-so-486-qd-byt-ve-viec-ban-hanh-tai-lieu-chuyen-mon-%E2%80%9Chuong-dan-quy-trinh-ky-thuat-chuyen-nganh-y-hoc-co-truyen%E2%80%9D-6910.html). Tài khoản kỹ thuật viên trong bài thử không xác lập phạm vi hành nghề. Cặp pha trên dữ liệu giả phải được cơ sở thẩm định chuyên môn trước khi dùng thật.
