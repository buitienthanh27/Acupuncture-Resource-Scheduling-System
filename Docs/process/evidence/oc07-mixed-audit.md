# OC-07 · 5 mục có phần mở lại

[Phiếu chuẩn bị nghiệm thu tại cơ sở](oc07-mixed-trial.md) · Ba nhóm kiểm dùng chung thiết bị, dữ liệu giả và bằng chứng.

01/01/2027 · [6.15 và 8.18](oc07-image-restore-values.md) đã đạt phạm vi kiểm thử local. Đã tách 5.14A khỏi các mục mở, đợt đầu khóa quyền ảnh.

Đã kiểm [5.24, 7.40, 7.42 và 7.46](oc07-machine-period-switches.md) trên local.

Đã chuyển [6.18, 6.21 và 8.17](oc07-report-stations-values.md) sang nhóm đã kiểm trên local.

31/12/2026 · Đã kiểm [4.35 về quyền giao tệp và 4.42 về giá máy](oc07-service-values.md), nối tiếp [phần vận hành](oc07-442-reporting.md). Bảng dưới chỉ còn mã mở. Các nhận xét về phần hoãn ghi nhận phạm vi tại ngày kiểm cũ.

Đối chiếu trên bản làm việc sau 0145509, ngày 30/12/2026. [Danh sách hiện hành](oc07-onsite-remaining.md) được cập nhật riêng. [Kịch bản OpenSpec](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Toàn bộ kiểm thử dùng dữ liệu giả. Hai trạm trong báo cáo là các phiên riêng trên một máy.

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
| 1.14 | [Đọc QR bị ngắt và tìm thủ công hồ sơ chưa có thẻ](oc07-42-local.md), W9 không tự kết nối hệ thống khác | Mẫu liên hệ hai hệ thống và đầu đọc tại cơ sở |
| 8.15 | Hồ sơ được giao → Sao chép dữ liệu → chọn trường → kiểm bên nhận → xác nhận. Thử chặn clipboard, chọn tay, hủy, mất phản hồi, đổi ngày, quyền chỉ đọc và thu hồi | Đầu đọc và thao tác trên phần mềm thật |
| 1.20 | POS-28, POS-29 xác nhận hướng dẫn có phân công, phân biệt quyền ghi hộ, kiểm chồng pha có giám sát và xung đột trực tiếp. W9 chỉ ghi biên nhận nội bộ. [Kiểm Excel tại đầu nhận thử](oc07-42-local.md) | G2 đối chiếu ví dụ có và không cho phép, mẫu đích và quy tắc giá tại cơ sở |
| 8.20 | [Đối soát giá qua ba kỳ](oc07-g3-values-identity.md) trước và sau đính chính. Chuyển 80.000 giữa hai kỳ, tổng 410.000. Tách xác nhận lưu và nhập trường W9. [Kiểm từng ô của tệp .xlsx](oc07-42-local.md) | Mẫu tính giá và kiểm bên nhận thực tế |
| 1.17 | [Số lần đổi người, hai phiên bản giá và chế độ phân bổ khi khôi phục](oc07-image-restore-values.md) | [Đã duyệt ADR-0005](oc07-g3-values-identity.md), còn đối soát và kiểm tải đích theo 34C |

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
