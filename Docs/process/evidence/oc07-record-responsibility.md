# OC-07 · 4.41 · Chuyển nơi hoàn thiện hồ sơ và đối chiếu cuối ngày

27/12/2026 · Sau mốc Git `b78a611`. POS-30-S1 và POS-30-S2. [Yêu cầu](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md#requirement-pos-30-kiêm-nhiệm-và-đối-chiếu-cuối-ngày). Bản thử chỉ dùng dữ liệu giả trên web local.

## Căn cứ

- [Ghi âm 2, bản trích 00:00–02:30](../../requirements/oc07-2026-12-22/2.md) mô tả bác sĩ có thể kiêm việc hồ sơ. [Ghi âm 5, bản trích 36:35–37:30 và 41:15–43:00](../../requirements/oc07-2026-12-22/5.md) nêu tình huống quên xác nhận và còn hồ sơ dở. [W5A](../../requirements/oc07-web-review.md) và [D07](../../requirements/oc07-brd-review.md) là quyết định của phòng khám về phân công, hoàn thiện và quyền ra viện riêng.
- [Điều 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) đặt ra yêu cầu cập nhật và giữ bí mật hồ sơ. [Điều 52 Thông tư 32/2023/TT-BYT](https://trungtamytekhanhson.khanhhoa.gov.vn/wp-content/uploads/2024/01/Th%C3%B4ng-t%C6%B0-32-2023-TT-BYT.pdf#page=45) là căn cứ đối chiếu người ghi và thời gian. Bộ lọc và cách giao việc là lựa chọn vận hành của khách. Mốc ra viện trong phần mềm không thay thế chứng từ chuyên môn.

## Duyệt từng màn hình

Mở album bàn giao `ClinicFlow-OC07-441.html`. Mỗi tình huống có ảnh ứng dụng thật tại 1440×900, 1024×768, 390×844 và 320×680. Nhấn ảnh để xem kích thước gốc.

| Ảnh | Cách mở và quyền | Mong đợi và kết quả đã quan sát |
| --- | --- | --- |
| 01–03 | Hệ thống → Cấu hình nghiệp vụ → Chức năng → Đổi nơi nhận. Quản lý có quyền quản lý tài khoản | Không có bác sĩ hợp lệ thì khóa chuyển khi còn việc. Chọn chung hoặc theo từng dòng. Bốn việc chuyển sau xác nhận, phòng cũ không còn thấy việc. |
| 04 | Bàn khám → Tồn cuối ngày. Bác sĩ có liên kết, đúng người được giao, có quyền đọc và hoàn thiện tại vị trí này | Hiện 3 trong 5 lượt. Lượt chờ khám và đợt còn mở nằm ngoài danh sách tồn. |
| 05–06 | Mở POS15-CHECK, đối chiếu quyết định và số buổi, chọn Hoàn thiện hồ sơ rồi xác nhận | Ghi 1 mốc hoàn thiện, 0 mốc ra viện. Bác sĩ không có quyền ghi ra viện chỉ thấy trạng thái chờ. |
| 07 | Thực hiện thủ thuật → Tồn cuối ngày. KTV được giao | G01 đến hạn, chưa xác nhận. Kiểm đúng công đoạn CF7-04 trước và sau, vẫn đang chạy, giờ bắt đầu và các đoạn thực hiện giữ nguyên. |
| 08 | Quản lý → Đổi nơi nhận → Giao lại tại chỗ | Sau khi thu hồi quyền, giao lại cho bác sĩ đủ quyền mà không đổi vị trí nhận. Chỉ cho chuyển phần thiếu người hợp lệ. Nếu quyền được phục hồi trước khi xác nhận thì từ chối danh sách cũ. |
| 09–10 | Đổi về Phòng Hồ sơ. Người được giao mở Hồ sơ → Trạng thái hồ sơ → Tồn cuối ngày | Thấy 3 trong 4 việc, tách đối chiếu và chờ ghi ra viện. Đợt đang mở không bị nhắc ra viện. |

## Bảo toàn dữ liệu

- [Migration 090](../../../src/backend/infrastructure/database/migrations/090_record_responsibility.sql) giữ mặc định phòng riêng, không cấp thêm quyền. Nháp qua Hồ sơ độc lập. Tài khoản kiêm nhiệm không cộng quyền giữa hai vị trí.
- [Bàn giao](../../../src/backend/application/use-cases/identity/record-desk-handover.ts) kiểm người quản lý, khóa cấu hình và đối chiếu đúng tập lượt, mã việc và phiên bản. Kiểm người nhận ở vị trí đích trước khi ghi. Đóng phân công cũ, thêm phân công mới và nhật ký trong cùng giao dịch. Replay trả biên nhận cũ. Thông báo SSE phát sau ghi thành công.
- [Danh sách theo người nhận](../../../src/backend/application/use-cases/patients/worklist.ts) tách việc chưa xác nhận khỏi cờ đã đọc. Bộ lọc dùng việc còn mở tại thời điểm xem, kể cả việc tồn từ hôm trước. Tại KTV đếm theo lượt để nhiều pha trên cùng bệnh nhân không nhân đôi dòng. Đồng hồ không phát lệnh hoàn thành.
- Khi tắt phòng, bác sĩ thiếu quyền, không được giao hoặc đang ở vị trí Hồ sơ không được sử dụng trách nhiệm tại Bàn khám. Hoàn thiện và ghi ra viện vẫn kiểm riêng. Không tự đổi chỉ định, quyết định, ngày hay số buổi.

## Kiểm thử và giới hạn

- `npm test` đạt 513/513 trên 77 tệp. [Kiểm đồng hồ, tìm kiếm và Enter](../../../tests/frontend/record-backlog.test.tsx). [Kiểm nhắc sau khi đã đọc và tách đợt mở](../../../tests/unit/oc07-worklist.test.ts).
- `npm run test:pg` đạt 175/175 trên 57 tệp. Sau khi dùng chung trạng thái cấu hình đã đọc, chạy lại riêng [hai ca POS-30-S1 và 4.41](../../../tests/integration/oc07-web-access.test.ts) đạt 2/2. Gồm tranh chấp, rollback, thiếu quyền, sai vị trí, sai người, thu hồi, gửi lại và từ chối bản cũ.
- `npm run typecheck`, `npm run lint`, `npm run web:build` đạt. Có cảnh báo bundler về chỉ thị use client. [Kịch bản Chrome có cửa sổ](../../../scripts/oc07-record-desk-smoke.mjs) đạt, gồm thiếu CSRF, từ chối bác sĩ truy cập cấu hình, thiếu người nhận, gửi lại cùng khóa và kiểm dữ liệu PostgreSQL. Chạy sau khi build với PostgreSQL thử cô lập, đặt CLINICFLOW_SHOTS tới thư mục ảnh ngoài Git rồi chạy `node --env-file=.env scripts/oc07-record-desk-smoke.mjs --headed`.
- Kiểm lại web-smoke 21 trang, system-smoke, oc07-quick-actions-smoke, oc07-clinical-smoke với --combined-discharge và --record-recheck. Menu sáu vị trí qua hai lượt sau khi chờ đúng thời điểm Radix trả focus. Giữ kiểm tra nút nhận focus khi nhấn Escape.
- Ở 1024 px, mã dài từng ép tên người bệnh xuống từng chữ. Đã chuyển mã xuống dòng riêng khi cột hẹp, đo lại vùng tên tối thiểu 140 px với bộ dữ liệu thử ở 320, 1024 và 1440 px. Chạy lại Chrome có cửa sổ, kiểm đủ kích thước 40 ảnh, typecheck, lint, build và 513 kiểm thử đạt sau chỉnh bố cục.
- OpenSpec strict 12/12, schema intent-driven và doctor đạt. Kiểm quy trình 9/9 sau khi đồng bộ tiến độ 166/253.
- Chưa thử trên thiết bị vật lý, máy chủ bên ngoài, hồ sơ thật hoặc nâng cấp cơ sở đang vận hành. Không dùng kết quả này để đóng 6.21. Đề nghị duyệt cách hiển thị tồn theo lượt, thao tác giao lại khi mất quyền và nhãn chờ ghi ra viện. Bước rà tiếp theo là 4.11 về xác nhận, ra viện và tái kiểm.
