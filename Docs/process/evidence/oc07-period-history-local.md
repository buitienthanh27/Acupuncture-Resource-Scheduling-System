# OC-07 · Rà 73 đầu việc và kiểm bổ sung Hồ sơ

**30/12/2026 · Bản thử local sau mốc ổn định `c7164ce` · Dữ liệu giả**

Đối chiếu [tasks.md](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) với [phạm vi phát hành](../oc07-first-release.md), [việc cần hiện trường](oc07-onsite-remaining.md) và [bằng chứng 17 mục hỗn hợp](oc07-mixed-audit.md). Sau khi bổ sung phần Hồ sơ dưới đây, chưa tìm thấy đầu việc độc lập khác có thể đóng chỉ bằng kiểm thử local trong phạm vi đã chốt. 187/260 mục đã đóng. Mỗi mã dưới đây xuất hiện đúng một lần.

| Điều kiện còn lại | Số mục | Mã OpenSpec |
| --- | ---: | --- |
| Cần phòng khám đối chiếu hoặc duyệt | 10 | 1.2, 1.3, 1.4, 1.5, 1.6, 1.11, 1.13, 1.16, 1.19, 5.3 |
| Cần thiết bị, mạng hoặc người dùng thật | 10 | 6.11, 7.41, 8.11, 8.12, 8.13, 8.14, 8.16, 8.19, 8.25, 9.3 |
| Cần hạ tầng đích hoặc diễn tập khôi phục | 13 | 1.18, 8.1, 8.2, 8.3, 8.4, 8.6, 8.7, 8.9, 8.10, 8.21, 8.22, 8.23, 8.24 |
| Hỗn hợp, còn cần mẫu hoặc đầu nhận | 4 | 1.14, 1.20, 8.15, 8.20 |
| Hỗn hợp, phần local đã kiểm và còn phần hoãn | 13 | 1.17, 4.35, 4.42, 5.14, 5.24, 6.15, 6.18, 6.21, 7.40, 7.42, 7.46, 8.17, 8.18 |
| Hoãn trọn mục | 20 | 1.15, 2.19, 2.20, 2.21, 3.7, 3.8, 4.27, 4.30, 4.31, 4.32, 4.33, 5.19, 5.20, 5.21, 6.17, 7.27, 7.36, 7.37, 7.38, 8.8 |
| Quyết định phát hành và hoàn tất | 3 | 9.4, 9.5, 9.6 |

Bốn mục hỗn hợp đang chờ hiện trường cộng với 13 mục hỗn hợp đã kiểm ở local là 17 mục. Tổng số cần bằng chứng bên ngoài là 37. Chưa dùng số liệu từ máy thử để xác nhận ngưỡng tại phòng khám. Các mục 9.4–9.6 giữ mở. Kết quả G5 và đối chiếu gói trên mốc ổn định chỉ áp dụng cho chính commit đó.

## Hồ sơ · Kiểm trực tiếp

Tại vị trí **Hồ sơ**, mở công việc được giao. Bác sĩ kiêm nhiệm phải chuyển sang vị trí này. Quyền xem và xác nhận từng trường W9, xem kỳ, xuất và tải được cấp riêng. Không đổi phân công, quyền mặc định, dữ liệu thủ thuật hoặc quy tắc chốt sổ.

| Thao tác | Kết quả cần có và ghi nhận |
| --- | --- |
| Mở **Sao chép dữ liệu** | Với quyền thử, thủ thuật chỉ cho chép, thời gian cho chép và kiểm, mã nhân viên bị ẩn. Khi tải lại, ẩn dữ liệu cũ cùng các nút chép và kiểm. |
| Mở **Đối chiếu kỳ** và chọn **Xuất Excel** | Cần đủ quyền xem, xuất và tải. Khi yêu cầu gửi lặp cùng khóa thì nhận cùng bản. Hai tab cùng phiên gửi hai khóa khác nhau cho cùng nội dung thì chỉ một yêu cầu tạo tệp. Tab còn lại nhận 409, cần đọc lại danh sách. |
| Chuyển giờ kết thúc của dữ liệu thử từ 00:01 về 23:59 ngày trước | Cả hai kỳ nhắc xuất lại. Tải tệp trước khi xuất lại giữ nguyên hai nhắc. Khi xuất lại một kỳ, kỳ kia vẫn nhắc. |
| Đọc lại kỳ sau khi xuất thay thế | **Tải lại tệp** trả đúng bản hiện tại. **Tải bản trước** trả bản liền trước khác nội dung, có hậu tố `-ban-truoc.xlsx`. So sánh từng byte với hai bản đã xuất. Hai nút có thể dùng với quyền xem và tải, dù không được tạo bản mới. |
| Xác nhận trường bằng bàn phím | Ở chế độ từng bước, sau khi kiểm Thủ thuật, focus chuyển đến **Sao chép Mã nhân viên**. Kể cả khi máy chủ gửi cập nhật ngay sau biên nhận, vẫn tiếp tục được bằng bàn phím. Khi người dùng đã chuyển sang nút khác thì không kéo focus về. |
| Đổi phiên, bàn giao, thu hồi quyền hoặc nhận phản hồi muộn | Không chia sẻ định danh tệp sang phiên khác. API kiểm lại khi tải. Khi đang kiểm lại quyền, danh sách cũ và nút chức năng được thay bằng trạng thái chờ. |
| Tệp thử bị thay đổi byte | Chặn lưu và cho thử lại. Bấm tải không tăng số bản xác nhận lưu, không xóa nhắc của kỳ khác. Chỉ đầu nhận tin cậy mới xác nhận được. |

Trước khi sửa, kiểm thử hai tab nhận hai phản hồi 200, giao diện còn giữ dữ liệu cũ lúc tải lại và không tìm được bản trước sau khi tạo bản thay thế. Đã sửa tại [giao dịch xuất](../../../src/backend/application/use-cases/reporting/record-exports.ts), [truy vấn phiên bản](../../../src/backend/infrastructure/repositories/identity/record-periods.ts), [đối chiếu kỳ](../../../src/frontend/src/hooks/useRecordPeriods.ts) và [W9](../../../src/frontend/src/hooks/useLegacyEntry.ts). Trong lúc hồi quy bằng Chrome, đã ghi nhận trường kế tiếp mất focus sau khi danh sách đổi sang trạng thái chờ rồi hiện lại. [Màn hình đối chiếu](../../../src/frontend/src/pages/MedicalRecords/components/LegacyEntry/LegacyEntry.tsx) chỉ giữ khóa trường đã xác nhận, kiểm đúng phiên bản sau tải và không tự kích hoạt lệnh kế tiếp.

Dùng lại đường dẫn tải, chỉ đưa thêm mã bản trước khi đúng người, phiên, thế hệ khôi phục, bệnh nhân, đợt, kỳ và chính sách.

## Căn cứ và giới hạn

- [Bản trích 5 ngày 22/12](../../requirements/oc07-2026-12-22/5.md), 26:40–28:15, 30:00–31:20 và 56:10–57:30. Nhu cầu là giảm nhập lại, đối chiếu công việc theo ngày và chuyển thông tin sang phần mềm cũ. [Quyết định W9](../../requirements/oc07-web-review.md) và POS-18-S4, POS-26-S2/S3 xác định cách đối chiếu, cấp quyền và tải đúng phiên bản trong ClinicFlow.
- [Điều 69 Luật Khám bệnh, chữa bệnh 15/2023/QH15](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) là căn cứ về bảo mật và khai thác hồ sơ bệnh án. Cách tách quyền theo trường và giới hạn phiên là thiết kế của dự án. Chưa nghiệm thu kết nối đầu nhận hoặc mẫu thực tế.

## Kiểm thử local

- `npm test` đạt 615/615 trên 87 tệp. `npm run test:pg` đạt 183/183 trên 58 tệp. Đã dùng cụm riêng trên loopback và dữ liệu giả. Ca mới nằm trong [kiểm trường W9](../../../tests/frontend/legacy-entry.test.tsx), [kiểm quyền tải](../../../tests/frontend/record-periods.test.tsx), [ghi cạnh tranh](../../../tests/integration/oc07-web-access.test.ts) và [khôi phục đúng bản](../../../tests/integration/period-reconciliation.ts).
- Trên bản dựng `npm run web:build`, chạy Chrome có cửa sổ qua `node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --headed` và lần lượt thêm các cờ bên dưới. Chỉ chạy với CSDL thử của dự án. Bộ ảnh ngoại tuyến gửi riêng cho chủ dự án dùng dữ liệu giả.

| Cờ | Kết quả |
| --- | --- |
| `--midnight --delivery-grants` | Đúng trường được cấp, tải tệp cũ và mới, phát hiện tệp lỗi, không sinh biên nhận lưu. |
| `--midnight --period-review` | Hai kỳ, nhắc ngày, bàn phím, ngắt mạng, kết nối lại và thu hồi quyền đều đạt. Không đổi thông tin gốc và ra viện. |
| `--legacy-entry` | Từng bước, chặn clipboard, hủy, mất phản hồi, kiểm lại, thay nhân viên và đổi quyền trong lúc xác nhận đều đạt. Lỗi 403 là phản hồi dự kiến. |
| `--legacy-entry --quick-entry` | Nhập nhanh, thứ tự focus và ba biên nhận đều đạt. Đã kiểm mục tiêu chạm ở các chiều rộng 320, 360, 390, 1024 và 1440 px. |
| `--midnight --legacy-entry` | Qua ngày, không mang biên nhận của ngày cũ sang ngày mới. |

### Kiểm đường đọc

`node --env-file=.env scripts/bench-record-periods.mjs` dùng EXPLAIN (ANALYZE, BUFFERS) trong schema thử với 5.000 đợt, 50.000 tệp, 25.000 xác nhận lưu. Dùng chỉ mục hiện có `record_period_by_course` (4.710.400 byte), đối chiếu kết quả khi bỏ chỉ mục trong schema thử. Không thêm migration.

| Truy vấn | Có chỉ mục · ms / khối trúng bộ đệm | Bỏ chỉ mục · ms / khối trúng bộ đệm |
| --- | ---: | ---: |
| Danh sách | 0,249 / 58 | 7,053 / 5.591 |
| Theo phiên | 0,150 / 58 | 8,541 / 5.591 |
| Ghi thử | 0,380 / 13 | 0,294 / 12 |

Các phép đo trên đều không đọc thêm khối từ đĩa. Đây là lần đo thăm dò trên máy local với dữ liệu trong bộ đệm. Số liệu không đại diện cho thời gian tải Excel từ xa hoặc tải tại cơ sở.

## Phạm vi kiểm chứng

- `npm run review:scope` đạt 5/5, đủ 73 mã duy nhất. `node scripts/check-process.mjs` đạt 9/9 gồm OpenSpec strict, schema intent-driven và doctor. `git diff --check` đạt. ESLint, ranh giới import, TypeScript và bản dựng web đạt. Vite có cảnh báo chỉ thị `use client` của thư viện phụ thuộc khi đóng gói.
- Bộ ảnh `ClinicFlow-OC07-period-history.html` gồm 12 trạng thái × 4 chiều rộng 1440, 1024, 390 và 320 px. Đã kiểm trình xem tải và giải mã đủ 48 ảnh. Ảnh trình duyệt chạy ứng dụng local, không dùng bệnh nhân thật.
- Lần này chạy các bộ tự động nêu trên. Chưa chạy lại toàn bộ G5 trên thay đổi chưa commit, chưa đối chiếu lại gói 9.4. Sau khi duyệt và có commit sạch mới, kiểm G5 và đối chiếu gói theo đúng SHA. Không có thao tác trên VPS hay Transport.
