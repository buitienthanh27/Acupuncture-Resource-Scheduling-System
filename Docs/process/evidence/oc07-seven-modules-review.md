# OC-07 · Kiểm liên kết dữ liệu, quyền và luồng công việc của bảy module

Ngày 30/12/2026. Bản local trên nền [3c2df41](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/3c2df419b3a6fedf3aec9ae1e29ea5f33780dd63). Dữ liệu giả, PostgreSQL riêng, Chrome có cửa sổ trên máy kiểm thử. Các sửa đổi sau mốc này chưa có trong commit trên GitHub.

## Hai luồng cần xem trước

1. **Bệnh nhân → Tiếp nhận → Mở lượt.** Đối chiếu sổ của người đang ở 10/10 buổi. Trước đây quầy vẫn thấy nút dùng lại khi chờ xác nhận vượt buổi. Lượt 11/10 nay hiển thị lý do chờ. Điều phối có quyền mở chi tiết, nhập căn cứ và lý do, xác nhận cho lượt đang chọn. Quầy thấy lại thao tác khi đủ điều kiện. Tổng duyệt vẫn là 10. Nếu lịch sử cần rà, chuyển bác sĩ kiểm tra. Không cấp giường hay xác nhận đo tự động.
2. **Hồ sơ → Chọn đợt được giao → Đối chiếu kỳ.** Mở hai phiên được phép trên hai trạm, cùng tài khoản và cùng kỳ. Phiên A phát tệp trước, B phát sau. Trước khi sửa, A mất đường tải lại và được đề nghị xuất mới. Sau sửa, A và B mỗi bên tải đúng bản của mình. Trạm B không tải được bản của A. Trạng thái lưu của kỳ vẫn căn cứ biên nhận tin cậy. Khi đính chính qua nửa đêm, cả hai kỳ bị ảnh hưởng đều phải đối chiếu lại.

Thư viện ngoại tuyến đi kèm **ClinicFlow-OC07-7modules-review.html** có 18 tình huống và 72 ảnh ứng dụng chạy thật. Chọn tình huống rồi đổi giữa 1440, 1024, 390 và 320 px. Ảnh tập trung vào hai luồng trên, quyền và xác minh. Việc tải chéo giữa hai phiên được kiểm bằng HTTP và PostgreSQL. Không suy ra từ ảnh.

## Đối chiếu từng module

Đối chiếu [kịch bản OC-07](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) với mã và các bộ kiểm thử bên dưới. Cột kết quả nêu những đường đã kiểm, không thay thế nghiệm thu từng màn hình ở cơ sở.

| Module | Quyền, liên kết và điều kiện | Kết quả trên local |
|---|---|---|
| Hệ thống · POS-01, LAN-03/04 | Tài khoản → phiên tại trạm → vị trí hiện hành → quyền của mẫu và quyền riêng → đối tượng được giao. Tách vai trò quản trị khỏi quyền chuyên môn. | Chrome kiểm đổi vị trí, F5, thu hồi quyền, JWT, làm mới phiên và SSE. Mất phân công thì mất quyền cũ. [Phiên web](../../../src/backend/application/use-cases/identity/web-sessions.ts). |
| Bệnh nhân · POS-02, 17, 27 | Kiểm người bệnh, đợt, lượt đang mở và phiên bản trước khi nhận. Tách quyền yêu cầu xác minh khỏi dùng lại theo sổ. | Hai tài khoản tạo cùng số chỉ có một hồ sơ. Đối chiếu 1.200 hồ sơ trên 24 trang. Mất phản hồi vẫn đúng một lượt. Tái khám đủ điều kiện cần hai lần bấm tại quầy, chưa xác nhận đo. [Luồng quầy](../../../src/backend/application/use-cases/patients/visit-workflow.ts). |
| Khám và điều trị · POS-08, 10, 13 | Đối chiếu đúng chỉ định nguồn, phiên bản, cấu hình, mã bệnh, phương pháp và số thủ thuật cho phép. Kiểm lại trong giao dịch khi ghi. | Hai bác sĩ nhìn thấy phiếu hợp lệ nhưng chỉ có một lần ký. Quên sổ giữ nguồn. Không sao ngoại lệ của buổi trước hay quyền kết hợp pha. [Dùng lại](../../../src/backend/application/use-cases/treatments/reuse-order.ts), [kiểm xác minh](../../../tests/unit/oc07-order-verification.test.ts). |
| Điều phối điều trị · POS-13, 14, 29 | Ràng buộc lượt với giữ chỗ, giường, nhân viên, lịch và pha. Phân biệt người thực hiện với người nhập. Chỉ xác nhận vượt cho đúng lượt. | Chrome kiểm 11/10, bàn giao hướng dẫn, giới hạn công việc KTV, chưa giữ giường khi chờ. PostgreSQL kiểm [định danh giữ chỗ](../../../tests/integration/oc07-reservation-identity.test.ts) và [phân đoạn](../../../tests/integration/scheduling-segments.test.ts). |
| Quản lý hồ sơ · POS-05, 15, 18, 26, 30 | Đúng vị trí Hồ sơ được giao. Tách xem và xác nhận từng trường W9, xem kỳ, phát và tải lại. Không đồng nhất hoàn thiện, ra viện và xác nhận lưu tệp. | Quyền thiếu bị từ chối. Tải lại cùng nội dung, chặn sai phiên. Đổi ngày làm phát sinh hai nhắc xuất lại, thay một bản còn một nhắc. [Kiểm HTTP và PostgreSQL](../../../tests/integration/oc07-web-access.test.ts). |
| Báo cáo · POS-23, 32 | Đếm lượt riêng với người bệnh, tách vắng khỏi chờ. Mỗi lần làm một dòng dù có bàn giao. Phân biệt ngày hoàn thiện và ngày ra viện. | Rà [xuất ngày](../../../src/backend/application/use-cases/reporting/daily-export.ts) và [ra viện](../../../src/backend/application/use-cases/reporting/discharges.ts). [Bộ PostgreSQL](../../../tests/integration/reporting.test.ts) đạt. Kịch bản sáu vị trí chặn JSON và Excel ngoài quyền. |
| Danh mục · POS-25, 29 | Nhóm bệnh → bệnh chi tiết → mẫu và phiên bản. Danh mục đã thay đổi không được dùng như bản đang hiệu lực. Phân biệt cấu hình kết hợp và người ký thực tế. | [Kiểm lưu danh mục](../../../tests/integration/oc07-condition-persistence.test.ts) và hồi quy chỉ định đạt. Chặn mã bệnh ngừng dùng, phương pháp thiếu hoặc sai định danh và cấu hình cũ. Không thay schema hoặc mở rộng Drizzle. |

## Sửa và kiểm lại

- **4.15, 7.33.** Chỉ có quyền xem lượt và gửi xác minh quên sổ thì không nhận danh sách thủ thuật, mã hay phiên bản chỉ định trước. Giữ đường chuyển bác sĩ. Kiểm chung ở ba điểm đọc. Khi ghi vẫn kiểm dưới khóa. [Kịch bản vượt tổng](../../../scripts/demo/overrun.mjs) trước sửa thấy một nút dùng lại thay vì không có. Sau sửa đã kiểm cả chờ, duyệt, dữ liệu cũ và lịch sử cần rà.
- **5.24, 6.21.** [Truy vấn lịch sử](../../../src/backend/infrastructure/repositories/identity/record-periods.ts) tách bản mới nhất, bản đã có biên nhận và bản gần nhất của phiên. Danh sách không đọc nội dung Excel. [Dịch vụ cấp tệp](../../../src/backend/application/use-cases/reporting/record-exports.ts) kiểm lại đợt, người bệnh, phiên, tài khoản, mốc phục hồi và ranh giới kỳ. Trước sửa kiểm thử hai trạm phát hiện A được phép xuất mới ngoài dự kiến. Sau sửa cả hai giữ tệp riêng. Đã kiểm từ chối biên nhận tự khai từ trình duyệt.
- **Đo truy vấn.** [Kịch bản](../../../scripts/bench-record-periods.mjs) dùng 5.000 đợt, 50.000 tệp, 25.000 biên nhận giả. EXPLAIN ANALYZE BUFFERS trên dữ liệu đã có trong bộ đệm. Chỉ mục hiện có `record_period_by_course` chiếm 4.734.976 byte. Không thêm chỉ mục. Chỉ bỏ chỉ mục trong môi trường đo riêng.

| Truy vấn | Có chỉ mục · ms / khối trúng bộ đệm | Đối chứng · ms / khối trúng bộ đệm |
|---|---:|---:|
| Danh sách kỳ theo phiên | 0,120 / 58 | 6,026 / 5.591 |
| Danh sách chung | 0,153 / 58 | 6,562 / 5.591 |
| Ghi một bản | 0,378 / 13 | 0,288 / 12 |

Cả ba phép đo đều đọc 0 khối từ đĩa. Đây là mẫu đo truy vấn local, chưa đo p95 hay độ trễ trên VPS đích.

## Kiểm thử và giới hạn

- `npm test` đạt 612/612, 86 tệp. `npm run test:pg` đạt 183/183, 58 tệp. Lần chạy đồng thời có một bài DSP-07/18 quá 5 giây. Kiểm riêng rồi chạy lại toàn bộ PostgreSQL đều đạt, giữ nguyên ngưỡng. Chưa kết luận nguyên nhân do tải.
- `npm run web:build`, biên dịch web, `npm run typecheck`, `npm run lint` và kiểm ranh giới kiến trúc đạt.
- Chrome 159 chạy riêng `scripts/oc07-clinical-smoke.mjs` với `--overrun`, `--verify-order`, rồi `--record-recheck --midnight --delivery-grants`. Lần đầu thiếu cờ qua nửa đêm dừng khi dựng dữ liệu. Chạy đúng cờ đạt. `scripts/web-access-smoke.mjs` đạt sáu vị trí. Chrome mở và giải mã đủ 72/72 ảnh của báo cáo. Chưa chạy lại toàn bộ G5 trên bản mới.
- `npm run review:scope` đạt 5/5. Giữ 187/260. Trong 73 mục mở có 37 mục cần bằng chứng ngoài local (10 xác nhận, 10 thiết bị hay sử dụng thật, 13 hạ tầng và 4 mục hỗn hợp cần mẫu hay đầu nhận), 13 mục hỗn hợp đã kiểm phần local còn phần hoãn, 20 hoãn trọn mục, 3 bước 9.4–9.6. Không cộng lặp các mục hỗn hợp. Chưa có quyết định phát hành.

## Căn cứ và bước tiếp

[Điều 69 Luật Khám bệnh, chữa bệnh 15/2023/QH15](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) là căn cứ bảo mật và khai thác hồ sơ. Cách cấp quyền từng trường, vòng đời tệp theo phiên và xác nhận vượt buổi là [quyết định của dự án](../../requirements/oc07-web-review.md). Tệp Excel nội bộ chưa phải bằng chứng đã nhập vào hệ thống khác.

Đối chiếu bản trích ngày 22/12/2026 theo [tệp 2](../../requirements/oc07-2026-12-22/2.md) 00:00–02:30 về luồng và người nhận, [tệp 5](../../requirements/oc07-2026-12-22/5.md) 00:00–05:00, 26:40–28:15, 30:00–31:20 và 56:10–57:30 về lịch, W9 và ngày có mặt, [tệp 6](../../requirements/oc07-2026-12-22/6.md) 06:45–08:50 và 10:55–12:20 về bổ sung chỉ định, [tệp 7](../../requirements/oc07-2026-12-22/7.md) 00:00–06:35 và 09:15–12:20 về nhận diện, đối chiếu sổ, huyết áp và người thực hiện. Không chuyển mốc thời gian thành quyết định chuyên môn.

Bước tiếp theo sau khi duyệt bản local là chạy G5 trên commit sạch và đối chiếu lại gói 9.4 đúng SHA. Giữ việc cần mẫu hệ thống cũ, thiết bị, đầu nhận tin cậy, ổ riêng và nghiệm thu cơ sở ở danh sách chờ. Không thử trên Transport hoặc dữ liệu thật.
