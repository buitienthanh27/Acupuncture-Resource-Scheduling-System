# OC-07 · 17 mục vừa có phần đang dùng vừa có phần hoãn

Đối chiếu trên bản làm việc sau 0145509, ngày 30/12/2026. [Danh sách 73 mục](oc07-onsite-remaining.md) giữ nguyên. [Kịch bản OpenSpec](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Toàn bộ kiểm thử dùng dữ liệu giả. Hai trạm trong báo cáo là các phiên riêng trên một máy.

[Đợt kiểm sau d5b8954](oc07-mixed-concurrency.md) cập nhật kết quả cho 17 mã, gồm tệp đang chờ xác nhận, bàn giao giữa lúc tải, kiểm quyền trên bản phục hồi và 20 phiên báo cáo.

## Kết luận cần lưu ý khi bàn giao

Cập nhật sau rà soát · [W9 và giao tệp kỳ trên web local](oc07-w9-delivery.md). Đã thay cơ chế chỉ có chính sách trong bài thử. Phần dưới ghi nhận thời điểm trước thay đổi.

1. **Chuyển dữ liệu sang phần mềm cũ**. W9 cho phép người được giao kiểm từng trường. [Điểm khởi động UAT](../../../scripts/web/uat.mjs) chưa truyền chính sách cấp quyền theo trường hoặc theo kỳ vào [composeWebAccess](../../../src/backend/bootstrap/web-access.ts). Thiếu chính sách, tài khoản Hồ sơ đã đăng nhập vẫn nhận 403. Quyền thử trong kịch bản Chrome có phạm vi riêng. Chưa thể tuyên bố quầy đã sử dụng được trên UAT. Cần mẫu đích đã ẩn danh, danh sách trường được đọc và xác nhận theo người, vị trí và trạm, cùng cách xác minh lưu tệp trước khi kết nối thật.
2. **Lỗi đã sửa**. Khi nhận thay đổi từ trạm khác giữa lúc ghi biên nhận, giao diện từng bỏ qua lần tải lại. Kiểm thử tái hiện chỉ gọi API đọc một lần thay vì hai. [Hook](../../../src/frontend/src/hooks/useLegacyEntry.ts) nay ẩn trường cũ, gộp các lần báo thay đổi và chỉ đọc lại sau khi ghi thành công. Nếu mất phản hồi, giữ “Chưa rõ kết quả” cho tới khi người dùng kiểm tra. [Ngăn đối chiếu](../../../src/frontend/src/pages/MedicalRecords/components/LegacyEntry/LegacyEntry.tsx) phân biệt cả bệnh nhân, đợt, lượt và ngày. [Kiểm thử](../../../tests/frontend/legacy-entry.test.tsx) xác nhận một lệnh ghi, hai sự kiện chỉ gây một lần đọc lại, không tự thử ghi khi mất phản hồi.
3. **Ba kỳ**. [Kiểm qua API và PostgreSQL](../../../scripts/demo/compare-periods.mjs) so từng mã lần thực hiện, bệnh nhân, đợt, ngày và dữ liệu gốc. Bốn ngày có mặt 1, 7, 11, 21. Ngày 3 vắng. Kiểm ngày 7 hai lần chỉ tạo một kỳ. Toàn đợt có 4 lượt, 7 pha và 5 lần thực hiện. Đính chính từ ngày 8 về ngày 7, gửi lặp một lần, chỉ ghi một đính chính. Trạng thái theo thứ tự kỳ chuyển từ cả ba đã lưu sang **xuất lại / xuất lại / đã lưu**, rồi **xuất lại / đã lưu / đã lưu**, sau cùng cả ba đã lưu. Giữ 3 bản gốc và 2 bản thay thế, 5 xác nhận lưu và 3 biên nhận W9 gốc. Không tự xác nhận dữ liệu ngày mới. Định dạng và bằng chứng lưu là bộ thử nội bộ. Ảnh Chrome mô tả bài riêng qua hai kỳ, không dùng để chứng minh bài ba kỳ.
4. **Hai trạm**. [Bài tranh chấp](../../../scripts/demo/draft-switch-race.mjs) cho máy A tắt sau khi B đã chuẩn bị giao nháp. Máy chủ trả 409 trước khi B cập nhật, không sinh nháp, không sinh chỉ định, giữ phiên bản khám và nhận định. [Bài báo cáo](../../../scripts/demo/report-stations.mjs) so 6 tệp Excel mỗi lần tại các cặp phiên bản bảng/cấu hình 12/1, 13/2, 14/3. Chặn B khi tắt trước cả thông báo SSE, từ chối cấu hình cũ và thu hồi phiên B không khóa A.

Bổ sung sau c7164ce cho 5.24, 6.21, 7.46 và 8.15 · [Tải bản trước, xuất ở hai tab và kiểm lại quyền trong lúc chờ](oc07-period-history-local.md). Giữ nguyên các điều kiện còn thiếu trong bảng.

## Kiểm theo từng mã

| Mục | Phần áp dụng đã đối chiếu | Điều kiện giữ mở |
| --- | --- | --- |
| 1.14 | Nhập định danh thủ công, tìm đúng người, W9 không tự kết nối hệ thống khác | Mẫu liên hệ hai hệ thống, QR và ảnh |
| 8.15 | Hồ sơ được giao → Sao chép dữ liệu → chọn trường → kiểm bên nhận → xác nhận. Thử chặn clipboard, chọn tay, hủy, mất phản hồi, đổi ngày, quyền chỉ đọc và thu hồi | Đầu đọc và thao tác trên phần mềm thật |
| 1.20 | POS-28, POS-29 xác nhận hướng dẫn có phân công, phân biệt quyền ghi hộ, kiểm chồng pha có giám sát và xung đột trực tiếp. W9 chỉ ghi biên nhận nội bộ | G2 đối chiếu ví dụ có và không cho phép, mẫu đích, giá còn hoãn |
| 8.20 | Ba kỳ, sửa qua mốc, xác nhận lưu tệp và xác nhận nhập theo trường riêng như trên | Tổng tiền và dữ liệu tại bên nhận |
| 5.14 | POS-17 kiểm bổ sung và đính chính định danh theo phiên bản, chứng cứ, quyền riêng | Chính sách ảnh và thời hạn lưu |
| 6.15 | Quyền theo dõi đợt, [quyền Excel](oc07-workbook-access.md), từ chối sai trạm, sai người, sai đợt và phiên đã thu hồi. Phản hồi W9 hạn chế lưu đệm | Ảnh thu nhỏ và vòng đời ảnh |
| 1.17 | [Ưu tiên nhân viên](../../../tests/unit/oc07-staff-priority.test.ts) so một và hai lần đổi khi cùng điều kiện | ADR-0005 và phiên bản phân bổ tiền |
| 4.35 | POS-24 kiểm lại khi ghi và trước giao tệp, không coi tệp bị từ chối là đã lưu | Tổ hợp công tắc tính tiền |
| 6.18 | Chặn yêu cầu cũ trước SSE, trường hợp quyền đổi trên trạm B, không mất dữ liệu hợp lệ của A | Sửa giá liên trạm |
| 7.40 | Quản lý kiểm số việc trước khi tắt. Hủy giữ nguyên. Hai bác sĩ xử lý hết 2 → 1 → 0 nháp cũ, chặn giao mới | Nhóm cấu hình đã hoãn |
| 5.24 | [Tranh chấp đính chính khi cấp tệp](../../../tests/integration/period-reconciliation.ts), chặn bản cũ, giữ tệp ban đầu, không nhân đôi lần lưu | Đối soát giá máy |
| 6.21 | POS-30 chuyển trách nhiệm đồng thời, giữ yêu cầu bổ sung, từ chối khi thiếu người nhận. POS-26 chặn tải sau thu hồi | Giá máy |
| 8.18 | Chạy lại kiểm kỳ và nhắc xuất sau phục hồi trong PostgreSQL. Kết quả [phục hồi trọn cụm](oc07-restored-periods.md) là bằng chứng trước, chưa chạy lại trọn cụm đợt này | Ảnh đã xóa và căn cứ phân bổ lúc tắt |
| 4.42 | Một người bệnh, 2 lần hoàn tất, 3 lượt tham gia. Một việc dở không tính hoàn tất | Giá máy |
| 7.42 | Rà giao diện kỳ, bộ lọc và đơn vị đếm. Khoảng trống điều phối kế thừa bằng chứng trước, không đo lại tải lần này | Giá trị dịch vụ |
| 7.46 | Chrome thử hai kỳ, nhắc xuất ngày, kỳ cũ rỗng, mất mạng, kết nối lại và mất quyền tải | Tách giá máy |
| 8.17 | Hai phiên so KPI, báo cáo ngày và ra viện, bộ lọc và quyền qua ba lần đổi phiên bản | Báo cáo giá trị bảy trang |

## Căn cứ và cách tái hiện

- [Tệp 2, 00:00–02:30](../../requirements/oc07-2026-12-22/2.md) về trách nhiệm và kiêm nhiệm. [Tệp 5, 26:40–28:15, 30:00–32:30 và 56:10–57:30](../../requirements/oc07-2026-12-22/5.md) về phần mềm đích, ngày vắng, kỳ và xác nhận. Áp dụng [W2, W5–W7 và W9](../../requirements/oc07-web-review.md). Kỳ xuất cấu hình riêng, không tự đổi bệnh, thêm dịch vụ hoặc ghi nhận đã ra viện. Đối chiếu [Luật Khám bệnh, chữa bệnh 15/2023/QH15](https://vanban.chinhphu.vn/?docid=207396&pageid=27160) về bảo mật hồ sơ. Cách sao chép và nhịp xuất là lựa chọn của phòng khám.
- Chạy lại trên PostgreSQL thử tại 127.0.0.1 cổng 55441 sau khi dựng web. Các bài Chrome dùng cửa sổ, dữ liệu giả và quyền thử có phạm vi. Không truy cập VPS, Transport hay đích thật. Các mã 403 và 409 trong tình huống bị từ chối là kết quả mong đợi. Xem [kiểm HTTPS và phân quyền](../../../tests/integration/oc07-web-access.test.ts).
- Lệnh sau dùng cơ sở dữ liệu thử cô lập đã cấu hình. Bộ thử không ghi nội dung vào clipboard hệ điều hành.

```powershell
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --legacy-entry --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --legacy-entry --midnight --headed
node --env-file=.env scripts/oc07-shared-calendar.mjs --three-periods
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --midnight --period-review --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --book-draft --switch-drafts --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --book-draft --draft-switch-race --headed
node --env-file=.env scripts/oc07-team-smoke.mjs --overview --headed
```

- [Báo cáo và biểu đồ](oc07-442-reporting.md). Đợt này kiểm theo luồng có thay đổi, chưa chạy lại G5 toàn bộ hoặc nghiệm thu G2. Không đổi quyền mặc định, trạng thái 187/260 hay phạm vi phát hành.
