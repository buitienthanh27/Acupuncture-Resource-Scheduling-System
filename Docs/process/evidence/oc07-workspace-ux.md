# OC-07 · Thao tác tại sáu vị trí · 7.20 và 7.21

Ngày 25/12/2026. Kiểm trên thay đổi sau mốc Git `9c1b448` với Chrome 159 có cửa sổ, Playwright và PostgreSQL 18 trên máy thử. Chỉ dùng dữ liệu giả trong schema thử cô lập. Không thay hợp đồng HTTP, phân quyền hay thuật toán điều phối.

## Kết quả theo kịch bản

| Kịch bản | Thao tác và điều kiện đạt |
| --- | --- |
| POS-06-S1 | Bác sĩ nhập nháp CF7-01. Đưa CF7-02 lên đầu hàng, vẫn chọn CF7-01. Đổi phiên bản lượt khi đang xác nhận, đóng xác nhận cũ, giữ nháp, khóa ký đến khi đối chiếu. Kiểm đúng một POST thành công cho CF7-01. |
| POS-06-S2 | Tại quầy và Bàn khám, kiểm Tab và Shift+Tab, Enter, Escape và nhấp ngoài khi có hai lớp. Chỉ lớp trên cùng đóng, trả focus đúng nguồn, giữ nháp. Trì hoãn phản hồi lưu tại quầy và thử đóng, nhấn Enter lặp. Có đúng một lệnh và một thông báo. Kiểm thêm xác nhận trên Hướng dẫn và KTV. |
| POS-06-S3 | KTV được giao và Điều phối thấy CF7-04 đến hạn. KTV thứ hai không có nhắc, truy cập lượt trả 404. Điều phối nhận báo cáo thiết bị, lượt vẫn đang thực hiện, giữ nguyên giường, các pha và nhắc đến hạn. Xác nhận đã đọc nhắc quá giờ được kiểm riêng trong [execution-pause](../../../tests/integration/execution-pause.test.ts) với mã sai 409 và mã đúng 200. |
| ARC-09-S4 | Kiểm Tiếp nhận và Bàn khám ở 1440×900 và 1024×768. Ép giảm chuyển động và giảm trong suốt, mô phỏng thiếu hỗ trợ nền kính. Lỗi năm sinh và số buổi nằm cạnh trường, sửa được bằng phím. Đo màu thực của các mẫu đã chọn trên nền đặc, chữ từ 4,5∶1, viền điều khiển được đo từ 3∶1. |
| ARC-09-S5 | Giữ hiệu ứng ngăn tạo hồ sơ đang mở khi có nháp và thông báo đang tạm ẩn. Chủ phòng khám thu hồi phiên qua API thật. Sau sự kiện, kiểm DOM không còn ngăn, dữ liệu hay thông báo, không cần chạy tiếp hiệu ứng. Người khác đăng nhập thấy ô trống và không phát lại lệnh. |

Sáu vị trí gồm Tiếp nhận, Bác sĩ, Điều phối, Hướng dẫn, KTV và Hồ sơ. Kiểm tràn ngang tại các mốc chụp. Hướng dẫn và KTV được kiểm thêm ở 390×844 bằng cảm ứng mô phỏng. Đối chiếu nút chính, trạng thái bận, focus và thông báo thành công. Ở KTV, thông báo không che nút dưới, vùng chạm Thêm thao tác cao ít nhất 44 px.

## Sửa và kiểm hồi quy

- Giữ cấu trúc ShopeeClone theo phạm vi thay đổi. [Hook kiểm trường](../../../src/frontend/src/hooks/usePatientFieldErrors.ts) dùng [kiểu nháp](../../../src/frontend/src/types/patient.type.ts). Tiếp tục dùng hộp xác nhận, thông báo, phiên, HTTP và SSE chung. Khi đổi phiên bản, hộp xác nhận cũ mất hiệu lực ngay.
- Trong luồng hai bác sĩ, giữ chậm phản hồi đọc hàng chờ khi bác sĩ thứ hai trả yêu cầu. Vẫn về được Bàn khám, thấy yêu cầu bổ sung. Nút quyết định phải đợi dữ liệu mới. Kiểm trả, gửi lại và tranh chấp duyệt. Kiểm thử Hệ thống đối chiếu cả vị trí phiên và tab Tiếp nhận đang chọn.
- Bàn giao nháp khi lệnh ký cũ còn đang gửi. Bác sĩ nhận lượt không thấy nháp của người trước, lệnh cũ trả 404, chỉ còn một chỉ định của người nhận. Khi mất kết nối, dữ liệu được che, cùng phiên lấy lại nháp và phải chọn lại cặp pha.
- Trong bài điều trị tuần tự, SSE có thể khóa nút trước khi bài thử gửi lệnh cũ. Đã giữ POST thật sau cú bấm, ghi phân giường cạnh tranh, rồi cho POST cũ đến máy chủ. Cả hai lần chạy Chrome có và không có cửa sổ đều trả `STALE_REVISION` cho bản cũ, cảnh báo tại quầy và giữ đúng một lượt có giường.
- Chạy hết luồng kết hợp trên một giường. Giữ đúng hai đồng hồ khi tải lại, chặn kết thúc máy sớm, chờ đủ thời gian trước khi xác nhận sạch. Sau đó kiểm trả hồ sơ hai lần, gửi lại qua SSE, thu quyền người bàn giao và ghi ra viện riêng sau khi hoàn thiện.
- Typecheck, ESLint, kiểm kiến trúc và build web đạt. Build có cảnh báo chỉ thị `use client` của thư viện. Đạt 447 kiểm thử unit, HTTP và frontend trong 65 tệp, 165 kiểm thử tích hợp PostgreSQL trong 57 tệp. Kịch bản trình duyệt chạy riêng, không cộng vào hai tổng này.
- Đã chạy lại Hệ thống, truy cập web, phục hồi công đoạn, hướng dẫn, bàn giao giữa KTV và hai bác sĩ chia quyền. [Kịch bản UX](../../../scripts/demo/workspace-ux.mjs) và [kiểm thử frontend](../../../tests/frontend/workspace-ux.test.tsx) nằm trong kho mã. Bộ ảnh 22 khung của 12 tình huống nằm ngoài Git.

## Chạy lại

Dùng cấu hình thử `clinicflow_test` theo [README](../../../README.md). Đặt `CLINICFLOW_DB_PORT` theo cụm PostgreSQL thử đang chạy, lần kiểm này dùng cổng 55441. Chọn Chrome qua `CLINICFLOW_BROWSER` và thư mục ảnh riêng qua `CLINICFLOW_SHOTS` nếu cần chụp lại.

```powershell
npm run typecheck
npm run lint
npm test
npm run test:pg
npm run web:build
node --env-file=.env scripts/oc07-clinical-smoke.mjs --workspace-ux --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --category-review --split-review --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --draft-handoff
node --env-file=.env scripts/oc07-clinical-smoke.mjs --sequential --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs
```

OpenSpec đạt 12/12, schema intent-driven hợp lệ, doctor báo healthy và kiểm quy trình đạt 9/9. Giới hạn kiểm tra gồm các màn hình hiện có và các mẫu tương phản nêu trên. Chưa kiểm điện thoại thật hay toàn bộ tổ hợp trình duyệt. Chạy lại 7.20 và 7.21 sau khi hoàn tất các màn hình còn lại theo thứ tự trong [tasks](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Giữ 7.17 mở chờ G2 tại cơ sở.
