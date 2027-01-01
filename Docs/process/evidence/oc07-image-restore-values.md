# OC-07 · Quyền ảnh, khôi phục và phân bổ qua nửa đêm

Cập nhật sau lần kiểm này · [G3 chốt 1.17A và 5.14A](oc07-g3-values-identity.md). ADR-0005 đã được duyệt, đợt đầu tắt ảnh thật. Giữ nguyên kết quả tại thời điểm thử dưới đây.

01/01/2027 · Nhánh main, bản làm việc sau 3174d02, PostgreSQL 18 cô lập. Chrome trên cùng một máy, chỉ dùng dữ liệu giả. Không kết nối máy chủ phòng khám, OneDrive hoặc Transport.

## Phạm vi

- [Trao đổi 1, 00:40–01:40](../../requirements/oc07-2026-12-22/1.md) và [trao đổi 6, 10:55–12:20](../../requirements/oc07-2026-12-22/6.md) đề cập nhập nhanh và tra cứu. Việc có đầu đọc không đồng nghĩa được giữ ảnh. Giữ luồng nhập tay và [quyền POS-17 đã tách](oc07-427-identity-image.md).
- [Trao đổi 2, 03:55–05:05](../../requirements/oc07-2026-12-22/2.md), W8, POS-19-S3, POS-21-S6, POS-24-S4 và LAN-05-S5 là căn cứ cho báo cáo nội bộ. Không suy diễn thành lương, thu tiền, chỉ định hay quyền thanh toán.
- Đối chiếu [Luật 91/2025/QH15](https://vanban.chinhphu.vn/default.aspx?classid=1&docid=214590&pageid=27160&typegroupid=3) và [Luật 15/2023/QH15, Điều 69](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) về bảo vệ dữ liệu, hồ sơ và phạm vi sử dụng. Các quyền thử, kích thước tệp và thời điểm hết hạn là tham số thử. Chưa quyết định căn cứ lưu ảnh, thời hạn lưu, xử lý hết hạn trên bản sao hay cấp quyền trên máy thật.

## 6.15 và phần kỹ thuật của 5.14

[Migration 097](../../../src/backend/infrastructure/database/migrations/097_patient_identity_images.sql) bổ sung hai bảng, không tự sao chép giấy tờ hoặc cấp quyền nghiệp vụ. Tệp ảnh và hình nhỏ cùng phiên bản. Xóa cả hai trong một giao dịch, giữ mốc phiên bản để yêu cầu cũ không thể gắn lại ảnh. Nhật ký riêng lưu hành động, người, trạm, hồ sơ, phiên bản, giờ và lý do xóa. Vai trò chạy ứng dụng không có quyền sửa, xóa nhật ký hoặc đổi mốc phục hồi của ảnh.

**Chỉ bài kiểm tra truyền chính sách giả vào máy chủ.** Không có công tắc tự bật khi khởi chạy web hoặc khi đăng nhập quản trị. Giao diện kiểm thử đã được bổ sung [ở 7.36](oc07-736-identity.md). [Bộ thử Chrome](../../../scripts/oc07-patient-images.mjs) đăng nhập qua giao diện, dùng phiên của trình duyệt để gọi API thật. [Bộ chuyển đổi thử](../../../scripts/demo/identity-images.mjs) dùng sharp, chỉ nhận PNG/JPEG, giới hạn đầu vào, số điểm ảnh và một khung, mã hóa lại dạng PNG không kèm EXIF. Không đưa tệp hoặc căn cước vào URL.

| Kiểm tra | Kết quả |
| --- | --- |
| Không có chính sách, sai người, sai tài khoản trên tab, thiếu CSRF, sai phiên bản, tự gửi thêm quyền, SVG, ảnh hỏng, quá dung lượng | Đều bị chặn. Lỗi trả mã, không trả nội dung ảnh. |
| Thu hồi khi đang xử lý, hai lệnh thêm đồng thời | Thu hồi làm hoàn tác ảnh và nhật ký. Hai lệnh hợp lệ cùng phiên bản trả 200 và 409. Chỉ có một lần thêm. |
| Xem bản gốc và ảnh nhỏ | Chỉ VIEW và FULL_NUMBER đồng thời, đúng Tiếp nhận, người, trạm và hồ sơ. 480 và 160 px, không EXIF, không ETag, no-store. Bác sĩ và người chỉ có quyền thêm hoặc lịch sử bị từ chối. |
| Thay, xóa, thêm lại | Khi ép lỗi ghi nhật ký, bản cũ vẫn nguyên. Xóa yêu cầu quyền và lý do. Giữ số và hồ sơ gốc. Gửi lặp bị chặn. Kiểm lịch sử riêng, không trả byte ảnh. |
| Đổi mốc khôi phục, quá hạn, thu hồi, mất phiên | Không mở lại ảnh. Không được thay ảnh hết hạn để kéo dài hạn lưu. Luồng xóa có quyền vẫn hoạt động. |
| SSE và dữ liệu hạn chế | Trong phiên Chrome đã quan sát sự kiện, không thấy dấu nhận diện của ảnh thử, số thử hoặc EXIF trong sự kiện, lịch sử và nhật ký. Kế thừa [POS-16](oc07-course-tracking.md) và [POS-18](oc07-workbook-access.md). |

### Cơ sở dữ liệu

- `npm run test:web-schema` và [diễn tập phục hồi](../../../scripts/oc07-restore-drill.mjs) kiểm 44 migration, 26 → 62 bảng, cài mới, dữ liệu cũ, chặn sai cấu trúc, xung đột khóa và hoàn tác. Đối chiếu dấu cấu trúc cùng lô ở [web-migrations](../../../scripts/web-migrations.mjs).
- [Đo chỉ mục](../../../scripts/bench-patient-images.mjs) trên 10.000 ảnh giả, 100.000 sự kiện. So cùng kết quả hai phiên bản thay đổi và mười ảnh hết hạn. Các thao tác bỏ chỉ mục chỉ diễn ra trong giao dịch thử hoàn tác. PostgreSQL đã giữ dữ liệu trong bộ nhớ, không phát sinh đọc đĩa trong các phép đo này.

| EXPLAIN ANALYZE, BUFFERS, WAL | Không có hai chỉ mục phụ | Có hai chỉ mục phụ |
| --- | ---: | ---: |
| Lịch sử một người | 1.337 khối, 5,024 ms | 4 khối, 0,051 ms |
| Lọc theo hạn | 1.250 khối, 1,462 ms | 12 khối, 0,030 ms |
| Ghi thêm 1.000 sự kiện thay ảnh | 12,204 ms, WAL 204.250 byte | 13,008 ms, WAL 298.498 byte |

Dung lượng chỉ mục lịch sử 1.130.496 byte, hạn lưu 573.440 byte. Phép đo ghi chỉ gồm sự kiện, chưa tính thay tệp ảnh. Đây là một lần đo local. Chưa dùng để suy ra ngân sách SSD hoặc ngưỡng G3.

## 8.18 và phần kỹ thuật của 1.17

- [Kiểm số lần đổi người](../../../tests/unit/oc07-staff-priority.test.ts) dùng chính kết quả staffingSummary cho cả CONTINUITY và BALANCE_LOAD. B–B–A đổi một lần, A–B–A hai lần. Không dùng số người khác nhau làm số lần bàn giao.
- [Hai sự kiện hoàn tất giả lập](../../../scripts/demo/restore-values.mjs) đi qua bộ tính giá và sổ PostgreSQL khi tắt báo cáo. Cùng loại thủ thuật, hai lượt riêng, hai người đổi lượt lúc 00:07. Bắt đầu 23:59 giữ A phiên bản 1 với 81.001 đồng, chia 40.501 và 40.500 đồng. Bắt đầu 00:00 dùng C phiên bản 2 với 92.000 đồng cho người có thời gian dài hơn. Cả hai kết thúc sau nửa đêm. Gửi lặp lần đầu không nhân đôi. Đây là sự kiện kiểm sổ, không tạo lượt điều trị thật.
- Trước và sau khôi phục kiểm phiên bản giá, người, pha, đoạn thời gian và phần nhận. Khi tắt, API báo cáo trả 403. Bật lại trên bản thử đã qua OPS-05, hai lần đọc trả 200, cùng tổng 173.001 đồng, lần lượt 132.501 và 40.500 đồng, không còn khoản chưa phân bổ. [Chrome kiểm lại](../../../scripts/oc07-service-values.mjs) tình huống C hòa 10/10/2, sửa giờ qua mốc vẫn giữ 80.000 đến khi xác nhận riêng 90.000, đủ bốn kết hợp công tắc.
- Tạo ba bản cơ sở, giữ hai bản gần nhất. Bản cũ còn ảnh giả bị loại khi đối chiếu với nguồn. Bản mới chứa mốc xóa v2, hai tệp và hạn lưu đều trống. Kiểm riêng trường hợp chỉ khác bảng ảnh. Kiểm truy vấn bản gốc và ảnh nhỏ trước, trong và sau đối chiếu. Trạm cũ bị chặn. Kiểm lại quyền, đợt mở, nhắc kỳ và [điều kiện mở ghi](oc07-restored-periods.md). Một bản sao cũ vẫn có thể chứa byte trước xóa. Thiếu nguồn đối chiếu tin cậy thì chưa cho phép đọc, không tự gắn ảnh cũ vào mốc mới.

## Tái hiện và giới hạn

Sau khi dựng web, dùng PostgreSQL thử cô lập của dự án với `npm run test:patient-images`, `npm run bench:patient-images`, `node scripts/oc07-service-values.mjs` và `node scripts/oc07-restore-drill.mjs`. Bài cuối tự tạo cụm PostgreSQL tạm. Không chạy trên dữ liệu phòng khám. Đã chạy đường dẫn Node tương ứng với biến môi trường thử, không nạp bí mật thật.

Web build, typecheck, ESLint và kiến trúc đạt. 659 kiểm thử trong 90 tệp đạt. 64 ca tích hợp web và KPI đạt. Bộ giá trị chạy Chrome tại 1440×900, 1024×768, 390×844, 320×680, 16 ảnh với dữ liệu giả. Chưa chạy lại toàn G5 trên commit sạch. 1.17 còn G3 duyệt ADR-0005 và phạm vi tải. 5.14 và 7.36 còn điều kiện lưu, xóa, quyền và đầu đọc. Chưa bật thu ảnh, chưa nghiệm thu thiết bị hoặc phát hành.
