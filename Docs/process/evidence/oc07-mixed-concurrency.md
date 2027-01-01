# OC-07 · Đối chiếu 17 mục hỗn hợp và đo tải báo cáo

30/12/2026 · Bản local sau [d5b8954](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/d5b89549dd37840aad09e0e6d7c1d216e8a21a63). Chỉ dữ liệu giả. Không kết nối VPS, Transport hay phần mềm cũ.

## Kết quả quan trọng

1. **Tệp đã xuất nhưng chưa được xác nhận lưu.** Tái hiện lỗi đính chính từ 00:01 về 23:59 hôm trước làm hai kỳ về “Chưa xuất”. Nay đối chiếu với bản đã xác nhận, hoặc bản vừa cấp nếu chưa từng xác nhận. Cả hai kỳ hiện “Cần xuất lại”. Xuất lại một kỳ chưa từng xác nhận sẽ chuyển riêng kỳ đó sang “Chờ xác nhận lưu”. Với kỳ đã có bằng chứng lưu cũ, nhắc xuất lại vẫn giữ đến khi xác nhận bản thay thế. Tải bản cũ không xóa nhắc.
2. **Bàn giao trong lúc đọc tệp.** Tái hiện việc kiểm quyền ở đầu yêu cầu vẫn trả dữ liệu sau khi mất quyền trong lúc đọc. Nay đọc và kiểm dấu tệp trước, kiểm lại quyền, vị trí được giao, tài khoản, phiên, người bệnh, đợt và phiên phục hồi trong giao dịch mới trước khi trả tệp. Kết nối PostgreSQL thứ hai đổi người nhận ngay sau khi đã đọc tệp. Người giao nhận 403, không nhận tệp, mã xuất hay dấu tệp. Xác nhận W9 và gửi lại yêu cầu cũ cũng bị chặn. Sau khi giao lại đúng người, tệp tải xuống trùng bản gốc. Thay đổi quyền sau khi đã giao xong không thể thu hồi bản đã lưu trên máy.
3. **Khóa khi ghi W9.** Đồng nhất thứ tự kiểm trạng thái vận hành rồi mới khóa phân công với luồng xuất tệp. Đây là biện pháp phòng ngừa tranh chấp, chưa có bằng chứng hiện trường về bế tắc. Không đổi hợp đồng API, quyền mặc định, schema hay dữ kiện chuyên môn.

[Kiểm thử trước và sau sửa](../../../tests/unit/record-exports.test.ts) có 2 lỗi trên 15 ca trước khi sửa, sau sửa đạt 15/15. [Bài HTTPS và PostgreSQL](../../../tests/integration/oc07-web-access.test.ts) kiểm bàn giao trong lúc trả tệp và tranh chấp bàn giao thật qua API ở hai tình huống riêng.

## Phạm vi theo từng mã

| Mục | Đã kiểm trong đợt này | Điều kiện giữ mở |
| --- | --- | --- |
| 1.14 | Nhập tay, phân biệt dữ liệu nội bộ với thao tác sao chép W9 | Mẫu đích, QR và ảnh |
| 8.15 | W9 xử lý clipboard bị chặn, chọn tay, hủy, mất phản hồi, đổi ngày | Đầu đọc và nhập vào phần mềm thật |
| 1.20 | Hướng dẫn có người nhận, quyền ghi hộ riêng, người đủ năng lực, tranh chấp máy và các pha | Cơ sở xác minh ví dụ W6–W9, phần giá hoãn |
| 8.20 | Ba kỳ, 4 lượt, 7 pha, 5 lần thực hiện. Giữ ngày vắng. Chỉ 2 kỳ bị ảnh hưởng. Gửi lặp chỉ ghi 1 đính chính | [Đối soát giá qua ba kỳ](oc07-g3-values-identity.md) bổ sung ngày 01/01/2027, còn đối chiếu bên nhận thật |
| 5.14 | Bổ sung, sửa định danh đúng phiên bản và quyền, giữ định danh đã có | Chính sách lưu và xóa ảnh |
| 6.15 | Kiểm quyền hồ sơ, nhập lịch sử, từ chối tải lại khi đổi phiên hoặc bàn giao | Ảnh thu nhỏ và quyền ảnh |
| 1.17 | [Ưu tiên nhân viên](../../../tests/unit/oc07-staff-priority.test.ts) kiểm số lần đổi khi điều kiện tương đương | Phân bổ giá theo ADR-0005 |
| 4.35 | Chặn yêu cầu cũ lúc tắt chức năng và kiểm lại trước giao tệp | Chức năng tính tiền |
| 6.18 | Trạm B bị chặn trước thông báo SSE, A tiếp tục dùng đúng quyền | Đổi giá liên trạm |
| 7.40 | Hủy không đổi. Sai số việc bị chặn. Tắt giao mới, hai bác sĩ xử lý 2 → 1 → 0 nháp | Công tắc phần hoãn |
| 5.24 | Đính chính khi xuất, giữ tệp cũ và phân biệt kỳ chưa có bằng chứng lưu | Đối soát giá máy |
| 6.21 | Bàn giao vẫn giữ yêu cầu bổ sung. Trạm cũ bị chặn truy cập và xác nhận | Giá máy |
| 8.18 | Phục hồi vật lý, kiểm lại riêng quyền giao tệp, đợt mở, ngày 21, nhắc kỳ, trạm | Ảnh đã xóa, phân bổ lúc tắt |
| 4.42 | Hai lần thực hiện, ba phần tham gia, không đếm thêm khi bàn giao | Giá máy |
| 7.42 | Quyền xem kỳ, biểu đồ, bộ lọc, đơn vị đếm và hai trạm. Kiểm khoảng trống chuyên sâu kế thừa [đợt trước](oc07-mixed-audit.md) | Giá trị dịch vụ |
| 7.46 | Nhắc hai kỳ, kỳ rỗng, ngày mới, tệp lỗi, mất mạng, nối lại, mất quyền | Tách giá máy |
| 8.17 | Hai trạm, KPI và hai báo cáo. So 6 tệp Excel tại mỗi cặp phiên bản bảng/cấu hình 12/1, 13/2 và 14/3 | Báo cáo giá trị bảy trang |

[Đối chiếu 73 mục](oc07-onsite-remaining.md) · 4 mục cần mẫu hoặc đầu nhận, 13 mục vướng phần hoãn. Các nhóm không cộng trùng. Giữ 187/260 cho tới khi đủ toàn bộ điều kiện. Không đóng việc qua suy luận từ kết quả thử.

## Cách duyệt trên ứng dụng

- **Hồ sơ → hồ sơ được giao → Đối chiếu kỳ.** Cấp riêng quyền xem, xuất, tải. Xem thay đổi qua nửa đêm, thử tải bản trước và xuất lại một kỳ. Trong [bài Chrome](../../../scripts/demo/record-recheck.mjs) có hai tệp gốc trùng từng byte khi tải lại, một tệp mới, không biên nhận lưu. Thử tệp hỏng bị chặn. Trạng thái hoàn thiện, người ghi, thời gian ra viện và bộ đếm không đổi.
- **Hồ sơ → Sao chép dữ liệu.** Kiểm trường chỉ xem, trường được chép và kiểm, trường ẩn. Sau đổi ngày, không mang biên nhận sang ngày mới. [Bài ba kỳ](../../../scripts/demo/compare-periods.mjs) dùng đầu nhận mô phỏng riêng, giữ 3 tệp gốc, 2 bản thay thế, 5 xác nhận lưu thử và 3 biên nhận W9. Không suy ra phần mềm cũ đã nhận.
- **Hệ thống → Cấu hình nghiệp vụ → Nháp qua Hồ sơ.** Tắt ở A khi B đang yêu cầu nhập nháp. B nhận 409, không phát sinh nháp hoặc chỉ định, giữ nguyên nhận định bác sĩ. Việc cũ vẫn xử lý được.
- **Báo cáo → Tổng quan, Báo cáo ngày, Bệnh nhân ra viện.** Chọn khoảng ngày, đối chiếu người thực hiện, thời điểm, số dòng và tệp tải. Dùng ngày ra viện khi đã ghi, ngày hoàn thiện khi còn chờ. Kiểm hai phiên trên cùng máy, bàn phím và cảm ứng mô phỏng.
- Bộ duyệt riêng gồm 15 tình huống và 63 ảnh Chrome 159 đã kiểm tải ở 1440, 1024, 390, 320 px và thêm 768 px cho ba màn hình Báo cáo. Ảnh hai kỳ trong giao diện và bài ba kỳ qua API dùng hai bộ dữ liệu khác nhau.

## Tải báo cáo

[Đo truy vấn](../../../scripts/report-window-benchmark.mjs) và [20 phiên đọc](../../../scripts/demo/report-readers.mjs) chạy trên PostgreSQL 18 local, bảng UNLOGGED trong schema ngẫu nhiên biệt lập, 100.000 lượt có thủ thuật, dùng PgReadSnapshotRunner và PgTreatmentExecutionReader. So toàn bộ kết quả với truy vấn trước 095. Một kết nối ghi sau khi 20 phiên đã mở cùng ảnh chụp dữ liệu. Cả 20 vẫn thấy đủ bản cũ. Lần đọc tiếp theo thấy 288 → 287 dòng theo ngày, đúng một lần chuyển về ngày trước, 261 → 260 hồ sơ theo mốc lọc sau ghi ra viện ngày sau. Trang 50 dòng tại offset 50 không còn hồ sơ vừa đổi. Năm đợt tiếp theo, mỗi đợt 20 giao dịch, không có kết quả lệch. Đã kiểm không còn schema thử.

| 100 mẫu sau khi ghi | Trung vị (ms) | p95 (ms) | Cao nhất (ms) |
| --- | ---: | ---: | ---: |
| Tổng hợp ra viện | 2,58 | 6,49 | 6,88 |
| Trang ra viện | 6,47 | 9,93 | 11,03 |
| Thực hiện ngày | 28,48 | 42,72 | 46,91 |
| Giao dịch gồm cả ba truy vấn | 51,08 | 61,54 | 61,66 |

EXPLAIN (ANALYZE, BUFFERS), trung vị 5 lần trước/sau 095 trên cùng dữ liệu. Tổng hợp 9,119 → 0,297 ms, 1.403 → 149 lượt trúng bộ đệm. Trang ra viện 52,463 → 0,667 ms, 2.251 → 454. Ngày 498,963 → 11,600 ms, 8.151 → 6.735, khối tạm ghi 6.925 → 0. Số khối đọc trực tiếp của các mẫu trung vị bằng 0. Ba chỉ mục sẵn có chiếm 7.929.856 byte. Một lượt bổ sung thử 1.000 bản ghi mỗi bảng rồi hoàn tác, thời gian trước/sau cho đợt 13,399/9,312 ms, phiên 8,940/11,106 ms, bước 15,563/14,570 ms. Một mẫu ghi không đủ để kết luận tốc độ ghi. Không thêm chỉ mục.

Số đo gồm truy vấn và trả kết quả về tiến trình Node, chưa gồm HTTP, Excel, mạng, xác thực, giao diện hay tải thật. Bài đo không chứng minh ngưỡng nghiệm thu G1, năng lực VPS hoặc thời gian phản hồi 20 thiết bị.

## Phục hồi và kiểm thử

[Bài phục hồi](../../../scripts/oc07-restore-drill.mjs) dùng cụm tạm, hai bản giữ lại, từ chối bản hỏng và nâng lại 26 → 54 bảng. Kiểm quyền xem thời gian W9, xem kỳ và tải kỳ ở vị trí Hồ sơ của tài khoản kiêm nhiệm. Lần lượt thu hồi RESUME_AUTO và PERIOD_DOWNLOAD trên bản phục hồi đang khóa. Mỗi lần chỉ một xác nhận cũ mất hiệu lực, từ chối mở khi chưa kiểm lại. Thu hồi tải vẫn còn quyền đọc W9 và xem kỳ. Hai trạm cũ bị chặn, một trạm mới được đăng ký. Lần đầu script dừng ở biến kiểm phiên bản đã đổi tên. Sau sửa, chạy lại từ đầu đạt đến kiểm biên bản và trạng thái sau mở.

- TypeScript, ESLint và kiến trúc đạt. 611/611 kiểm thử unit, HTTP và frontend, 183/183 tích hợp PostgreSQL. Không chạy trọn G5 hoặc nghiệm thu tại cơ sở đợt này.
- Chạy trên cấu hình thử cô lập sau khi dựng bản web. Nhật ký và ảnh thử nằm ngoài Git.

```powershell
npm run typecheck
npm run lint
npm test
npm run test:pg
npm run bench:reports
npm run bench:reports:concurrent
node scripts/oc07-restore-drill.mjs
node --env-file=.env scripts/oc07-shared-calendar.mjs --three-periods
node --env-file=.env scripts/oc07-team-smoke.mjs --overview --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --midnight --delivery-grants --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --midnight --legacy-entry --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --midnight --period-review --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --book-draft --switch-drafts --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --book-draft --draft-switch-race --headed
```

Căn cứ [tệp 2, 00:00–02:30](../../requirements/oc07-2026-12-22/2.md) và [tệp 5, 26:40–28:15, 30:00–32:30, 56:10–57:30](../../requirements/oc07-2026-12-22/5.md), [W2, W5–W9](../../requirements/oc07-web-review.md), [POS-18, POS-24 và POS-26](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). [Điều 69 Luật Khám bệnh, chữa bệnh 15/2023/QH15](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) là căn cứ bảo mật và giới hạn khai thác hồ sơ. Quy trình W9, định dạng và nhắc kỳ là lựa chọn của phòng khám.
