# OC-07 · Rà và xác nhận lại hồ sơ

Ngày 25/12/2026, giờ Việt Nam. Mốc trước thay đổi là `1ae6d60` trên `main`. Kiểm trên dữ liệu giả cô lập với PostgreSQL 18.7, Node 24 và Chrome 159 có cửa sổ. [OpenSpec](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) · [ADR-0003](../../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0003-record-completion.md).

## Kết quả theo kịch bản

| Mục | Thực hiện | Kết quả |
| --- | --- | --- |
| 7.17 · POS-05-S1 | Chọn hồ sơ thiếu quyết định, yêu cầu bổ sung, đổi lựa chọn khi còn nháp, trả hai lần và gửi lại | Không cho hoàn thiện sớm. Bắt buộc lý do trả, giữ nháp khi hủy chuyển, đúng bác sĩ thấy việc. Người mới nhận thấy câu trả lời và lịch sử, người cũ mất quyền. |
| 7.17 · POS-05-S2 | Kiểm đợt còn việc, chỉ hoàn thiện, bàn giao, ra viện riêng, hoàn thiện và ra viện cùng lúc | Cùng phép kiểm việc mở cho bản xem trước và lúc ghi. Bản ghi khóa và kiểm lại. Chỉ hiện thao tác gộp khi có cả hai quyền. Nút trả vẫn có thể dùng khi còn việc và đủ quyền. |
| 7.17 · POS-15-S1/S5 | Kết thúc sớm 6/15, trả giấy, nhận bản sửa, kiểm trước và sau ra viện | Giữ bản gốc, người kiểm và mốc đã ghi. Đối chiếu được phiên bản liền kề. Không tự tăng buổi, ra viện thêm hay thay chỉ định. |
| 7.19 · POS-05-S4 | Đăng nhập quầy bằng tài khoản có quyền EXE-11. Gửi lệnh sửa nhân viên và giờ của buổi trước trong đợt có hai buổi. Mở đúng nhiệm vụ ở lượt cuối. | Danh sách, chi tiết và số việc cần kiểm cập nhật qua SSE khi đang mở. Hiện lý do, căn cứ, ngày báo cáo, nhân viên, giờ trước và sau. Kiểm riêng từng thay đổi. Xem được người và giờ hoàn thiện, ghi ra viện và kiểm lại. |
| 7.19 · Quyền và phiên bản | Gọi sai người, sai mã thay đổi, gửi lại cùng khóa và gửi với phiên bản cũ | Sai người nhận 404, sai mã hoặc phiên bản nhận 409. Cùng khóa trả đúng biên nhận. Ba sửa thực tế có đúng ba lần kiểm. Không trả chi tiết khi hết việc đã ra viện. |
| 5.8 · POS-05-S2/S4 | Dùng hai phiên HTTP và chặn tại khóa bệnh nhân bằng kết nối thử, ép hai thứ tự ghi vào cùng đợt | Khi sửa trước, lệnh ra viện cũ nhận 409. Sau khi kiểm mới ghi được. Khi ra viện trước, lệnh trả 200 và chỉ mở lại việc đối chiếu. Mỗi đợt chỉ có một sự kiện ra viện, giữ hai buổi, người ghi và thời điểm gốc. |
| EXE-11 và RPT-04 | Sửa sau ra viện, thử lỗi ghi audit và đọc danh sách ngày cần xuất lại | Lỗi audit hoàn tác cả yêu cầu mới. Đối chiếu xong vẫn có ngày cần xuất lại trên API báo cáo. Không tự xuất, không giải phóng hay mở lại tài nguyên. |

Khi ghi đồng thời, PostgreSQL từng phát hiện vòng chờ giữa trạng thái vận hành và hàng bệnh nhân. Thao tác đính chính nay khóa trạng thái vận hành trước bệnh nhân và liệu trình như lệnh ra viện. Chạy lại hai thứ tự có kiểm tra giao dịch chờ thật, không có lỗi deadlock mới trong nhật ký cụm thử.

## Cấu trúc và dữ liệu

- [Quy ước frontend](../../../AGENTS.md) và [LLD](../../architecture/04-frontend-lld.md) áp dụng cho bảy module. Trang giữ nguyên `/worklist`, dùng `useRecordQueue`, `medical-record.api.ts`, `medical-record.type.ts`, `ExecutionReview`, bảng `RecordDiffViewer`, hộp thoại và toast chung. Không đưa thêm thư viện hay tạo kho phiên riêng.
- [Migration 081](../../../src/backend/infrastructure/database/migrations/081_record_execution_reviews.sql) nối đợt, lượt giữ việc, lượt nguồn, phiên và bước thực hiện. Lịch sử sửa chỉ ghi khi đã hoàn thiện. Quyền cập nhật bảng mới chỉ gồm hai cột xác nhận. Tách kiểm giấy và kiểm thực hiện. Không dựng lại yêu cầu lịch sử trước migration.
- [Lệnh kiểm](../../../src/backend/application/use-cases/patients/visit-workflow.ts) kiểm vị trí, người được giao, phiên bản, quyền hoàn thiện và quyền xem. [SQL](../../../src/backend/infrastructure/repositories/clinical/record-reviews.ts) giới hạn đúng đợt và việc. [Kịch bản Chrome](../../../scripts/demo/record-recheck.mjs) gửi lệnh đính chính thật qua API đã đăng nhập, kiểm phần người nhận bằng giao diện. Chưa tự động hóa từng lần bấm trên form đính chính của quầy.

## Chi phí chỉ mục

Chạy [bench-record-review](../../../scripts/bench-record-review.mjs) với 30.000 đợt giả, so kết quả trước và sau bằng `EXPLAIN (ANALYZE, BUFFERS, WAL)`. Hai chỉ mục phân công cũ chỉ gồm việc mở. Giữ `visits_course_latest` và khóa chính `(course_id,id)` của lần sửa. Thêm `record_jobs_by_visit` trên phân công Hồ sơ chưa bị hủy để tra cả người nhận cuối sau khi việc đã xong.

| Phép đo cục bộ | Trước | Sau |
| --- | ---: | ---: |
| Tìm người nhận cuối | 8,915 ms | 0,083 ms |
| Khối trúng bộ đệm / đọc | 496 / 0 | 8 / 0 |
| Ghi thử 1.000 phân công | 24,604 ms | 32,060 ms |
| Khối trúng bộ đệm / đọc khi ghi | 3.039 / 0 | 5.809 / 244 |
| WAL khi ghi | 234.632 byte | 361.664 byte |
| Dung lượng chỉ mục mới | 0 | 2.048.000 byte |

Một lần đo trên máy thử, có ảnh hưởng bộ đệm. Cần đo thời gian khóa khi tạo chỉ mục trên bản sao dữ liệu lớn trước triển khai thực tế.

## Kiểm thử tái lập

Dùng biến môi trường chỉ tới `clinicflow_test` cục bộ và thư mục gốc của dự án. Không dùng dữ liệu thật.

- `npm run typecheck`, `npm run lint`, `npm run web:build` đạt. Kiểm kiến trúc backend 220 tệp. Vite có cảnh báo chỉ thị `use client` của thư viện khi đóng gói.
- `npm test` đạt 444/444 trong 64 tệp. `node --env-file=.env scripts/test-pg.mjs` đạt 165/165 trong 57 tệp.
- `node --env-file=.env scripts/oc07-clinical-smoke.mjs --headed` đạt luồng từ bàn khám qua điều trị, vệ sinh, trả, gửi lại, bàn giao và ra viện. Chạy thêm từng lựa chọn bên dưới trên schema thử độc lập.
  - `--paper-closure` kiểm giấy và lịch sử phiên bản.
  - `--combined-discharge` kiểm quyền hoàn thiện riêng và gộp ra viện.
  - `--record-recheck` kiểm đính chính, SSE, quyền, gửi lặp, mốc và báo cáo.
  - `--record-recheck --record-race` kiểm lệnh sửa đi trước.
  - `--record-recheck --record-race --discharge-first` kiểm lệnh ra viện đi trước.
- `node --env-file=.env scripts/web-access-smoke.mjs --headed` đạt quyền vị trí, thu hồi, JWT và SSE. Kiểm 1.200 hồ sơ giả qua 24 trang. Các bài giao diện đối chiếu kiểm tràn ngang ở 1440×900, 1024×768, 390×844 và 320×680. Có bàn phím, cảm ứng mô phỏng và giảm chuyển động. Chưa kiểm thiết bị di động thật.
- `node --env-file=.env scripts/bench-record-review.mjs` tạo schema tạm riêng, so sánh cùng đợt, hoàn tác và dọn schema.
- Sau khi cập nhật tiến độ 140/253, OpenSpec strict đạt 12/12, schema `intent-driven` hợp lệ, `openspec doctor` không có cảnh báo. `node scripts/check-process.mjs` đạt 9/9 và `git diff --check` đạt.

## 7.17 · Phiếu rà G2 tại cơ sở

Phần giao diện và kiểm thử cục bộ đã làm. Giữ mở 7.17 cùng 1.5 tới khi Hồ sơ, bác sĩ và Điều phối đối chiếu [G2](../../requirements/oc07-review.md). Không tự ký UAT.

| Ca cần diễn lại với cơ sở | Điểm cần xác nhận | Kết quả tại cơ sở |
| --- | --- | --- |
| Chuyển viện 6/15, giấy và dữ liệu điện tử khác nhau | Trường bắt buộc, người ký, căn cứ ưu tiên, ai trả và ai gửi lại | Chưa xác nhận |
| Đợt bỏ dở hoặc hồ sơ cũ thiếu dữ kiện | Dữ kiện nào phải bổ sung, ai chịu trách nhiệm và khi nào đủ căn cứ ra viện | Chưa xác nhận |
| Sai thông tin thực hiện sau khi xác nhận hoặc sau ra viện | Người có quyền sửa, căn cứ chấp nhận, người kiểm và ngày cần xuất lại | Chưa xác nhận |
