# OC-07 · 7.46 · Đối chiếu kỳ xuất và báo cáo ngày

Đây là bản trước góp ý. Xem [đợt chỉnh giao diện và kiểm thử mới](oc07-period-ux.md) cho các thay đổi sau vòng 76 ảnh.

28/12/2026 · Sau commit local `990b66c` trên `main`. Dữ liệu tổng hợp, trình duyệt Chrome 159 và PostgreSQL 18 trên máy phát triển. Giữ mở 7.46 cho phần hiển thị giá máy trên báo cáo giá trị.

## Giới hạn đã đối chiếu

- [Bản trích 5](../../requirements/oc07-2026-12-22/5.md) 15:00–17:20, 28:15–30:00 và 57:30–59:00, W2, W3. Tách ngày người bệnh đến khỏi ngày hoàn tất từng lần thực hiện. Kỳ trong ví dụ dùng bảy ngày lịch theo cấu hình. Không tự đổi bệnh, tạo dịch vụ cho ngày vắng hoặc ghi ra viện khi hết kỳ.
- [Bản trích 5](../../requirements/oc07-2026-12-22/5.md) 36:35–37:30, 41:15–43:00 và 50:00–52:35, [bản trích 2](../../requirements/oc07-2026-12-22/2.md) 00:00–05:05. W5, D07 và W9 tách người chịu trách nhiệm, người được ghi ra viện, biên nhận lưu nội bộ và đối chiếu với nơi tiếp nhận. W8 chỉ tính máy riêng khi có đủ căn cứ. Xem [quyết định web](../../requirements/oc07-web-review.md), [BRD](../../requirements/oc07-brd-review.md) và [phạm vi đợt đầu](../current.md#oc07-local-first).
- [Điều 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) và [Điều 52 Thông tư 32/2023/TT-BYT](https://trungtamytekhanhson.khanhhoa.gov.vn/wp-content/uploads/2024/01/Th%C3%B4ng-t%C6%B0-32-2023-TT-BYT.pdf#page=45) là căn cứ rà tính bảo mật, ghi đúng người và thời gian. Cách chia kỳ và giao việc là cấu hình của khách hàng. Ví dụ sát nửa đêm chỉ dùng để kiểm biên ngày. Không xác nhận thanh toán hay tính hợp lệ của hồ sơ gửi bên ngoài.

## Xem và kiểm từng chức năng

Mở `tmp/ClinicFlow-OC07-746-review.html` bằng Chrome. Chọn tình huống và kích thước, nhấn **Tỉ lệ 1:1** để xem nét gốc. Bản HTML chứa ảnh PNG trực tiếp. 19 tình huống × 4 cỡ, gồm 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680. Các số thứ tự dưới đây là thứ tự trong báo cáo.

| Ảnh | Vị trí và thao tác | Kết quả cần kiểm |
| --- | --- | --- |
| 01–02 | Hồ sơ → chọn người được giao → Đối chiếu kỳ → mở từng khoảng | Hai kỳ cùng cần xuất lại. Một lần làm ở kỳ đầu. Kỳ cuối vẫn có một ngày đến dù không còn dịch vụ hoàn tất. Nhấn Enter đổi kỳ, Escape trở về nút mở. |
| 03–05 | Tài khoản được xem Báo cáo → Báo cáo ngày → chọn 21/12 trước sửa, 20/12 và 21/12 sau sửa | Cùng mã lần thực hiện chuyển từ 00:01 ngày 21 về 23:59 ngày 20. Xoa bóp và KTV vẫn đúng, không thêm bản ghi. Giờ gốc được giữ trong dữ liệu nguồn. |
| 06 | Báo cáo → Ngày cần xuất lại → Xem ngày | Giữ cả hai ngày, kể cả ngày cũ đã trống. Không xóa nhắc chỉ vì mở xem. |
| 07–08 | Hồ sơ → Đối chiếu kỳ → Tải lại kỳ | Khi tạo tệp, hiện Chờ xác nhận lưu. Chỉ sau khi bộ nhận thử đã ghi, đọc lại và xác thực tệp tương ứng mới hiện Đã lưu nội bộ. Không có nút tự xác nhận từ trình duyệt. |
| 09 | Hồ sơ → Tải lại kỳ sau khi thu hồi quyền | Xóa dữ liệu kỳ và chặn tải bản cũ. Danh tính trên màn Hồ sơ thuộc quyền xem hồ sơ còn hiệu lực. Mất kết nối toàn máy sẽ ẩn cả màn hình, kiểm lại phiên trước khi hiện dữ liệu. |
| 10 | KTV → Tồn cuối ngày | Một công đoạn quá giờ còn chờ người được giao. Không tự ghi hoàn thành. Chữ nút vẫn đọc được khi rê chuột và sau khi chạm. |
| 11–14 | Bàn khám → Tồn cuối ngày, sau đó Hồ sơ → Trạng thái hồ sơ → Tồn cuối ngày | Bác sĩ kiêm nhiệm chỉ nhận phần được giao. Chỉ hoàn thiện giữ trạng thái chờ ghi ra viện. Đợt đang điều trị không bị nhắc ra viện. |
| 15–19 | Hệ thống → Đổi nơi nhận, giao lại, chuyển về phòng Hồ sơ | Chặn khi thiếu người đủ quyền, xác nhận trước khi chuyển. Việc không biến mất khi người đang phụ trách mất quyền. |

## Ràng buộc kỹ thuật

- Dùng [màn Hồ sơ](../../../src/frontend/src/pages/MedicalRecords/MedicalRecords.tsx) và [ngăn đối chiếu](../../../src/frontend/src/pages/MedicalRecords/components/PeriodReview/PeriodReview.tsx) theo kiến trúc trang, hook, API và kiểu dữ liệu của web. Dùng lại Sheet, LoadingSkeleton, Icon, thời gian Việt Nam, token và cơ chế bảo vệ phiên. Không thêm thư viện hoặc lưu dữ liệu vào bộ nhớ bền của trình duyệt.
- Chi tiết chỉ trả thêm khóa `periodTarget` sau khi kiểm đúng đối tượng được giao và chính sách `LIST` cho vị trí, tài khoản, trạm và đợt. Máy chủ kiểm lại khi đọc danh sách. Không có chính sách thì không hiện nút. Quyền sao chép W9, xem toàn bộ báo cáo ngày, phát hành, tải và xác nhận tệp độc lập. Không cấp quyền mặc định cho tài khoản cũ hoặc demo thường.
- Ngăn chỉ đọc ngày đến, số lần khám, số thủ thuật, giờ hoàn tất, thiếu xác nhận, phiên bản cấu hình và trạng thái lưu theo máy chủ. Không suy ra tên thủ thuật hay KTV bằng cách ghép gần đúng giờ. Đối chiếu với báo cáo ngày qua hai phiên được cấp quyền tương ứng. Bài thử kiểm mã lần thực hiện và giờ kết thúc ở cả hai nguồn. Không gửi dữ liệu toàn phòng đến máy Hồ sơ.
- Không thêm truy vấn SQL, bảng, chỉ mục, cột, thao tác ghi hay giao dịch mới. [Kho tệp và quyền API](oc07-period-persistence.md) giữ nguyên. Chỉ dùng bộ nhận thử trong kịch bản cô lập, không dùng kết quả tải của trình duyệt làm bằng chứng.

## Kết quả chạy local

Mọi kịch bản bên dưới dùng dữ liệu giả. Thư mục `tmp` trên máy kiểm thử lưu ảnh và nhật ký, không đưa vào Git. Đặt `CLINICFLOW_SHOTS` thành thư mục riêng cho từng lệnh chụp.

| Bài kiểm | Kết quả thực tế |
| --- | --- |
| `npm run test:period-review -- --headed` · `tmp/ws-746-final.log` | Đạt trên Chrome có cửa sổ. 36 ảnh. Hai kỳ cần xuất lại, hai tệp cũ còn nguyên, cùng một mã thực hiện được đếm đúng một lần. Ngày đến vẫn đúng sau khi giờ hoàn tất chuyển ngày. Đã thử bàn phím, mất mạng, kết nối lại và thu hồi quyền đọc, tải. |
| `node --env-file=.env scripts/oc07-record-desk-smoke.mjs` · `tmp/ws-746-backlog.log` | Đạt. 40 ảnh. Đã thử KTV, bác sĩ, phòng Hồ sơ và đổi nơi nhận. Tương phản chữ khi chọn đạt 7,00:1 và khi rê chuột đạt 9,01:1. |
| Hồi quy 8.20, 7.49 và sửa giờ qua ngày · `tmp/ws-746-three.log`, `tmp/ws-746-copy.log`, `tmp/ws-746-midnight.log` | Đạt. Ba tệp gốc còn nguyên, sửa lặp chỉ ảnh hưởng hai kỳ. Sao chép bị từ chối và mất phản hồi không xác nhận thay. Đính chính sau ra viện giữ nguyên người, thời điểm và quyết định. |
| `tests/unit/versioned-ports.test.ts` · `tmp/ws-746-prices.log` | 4/4 đạt. Kiểm phiên bản giá máy, tách máy có giá riêng khỏi máy đã bao gồm, không nhân theo số nhân viên, phân biệt chưa có giá với giá bằng 0 và kiểm quyền trước khi đọc. Chỉ kiểm logic, chưa nghiệm thu giao diện giá trị. |
| `npm run verify:local` · `tmp/oc07-check-FrP5EM/checks.json` | 13/13 đạt trước lần chỉnh cuối bảng ngày cần xuất lại trên điện thoại. Bao gồm 531/531 kiểm thử đơn vị, HTTP và giao diện, 179/179 kiểm thử PostgreSQL, kiểm schema, luồng HTTPS, phân quyền và báo cáo hai trạm. |
| Sau chỉnh hiển thị ngày và vùng chạm · `tmp/ws-746-final*.log`, `tmp/ws-746-access-again.log`, `tmp/ws-746-reports-again.log` | Chạy lại lint, kiến trúc, TypeScript, 531/531 kiểm thử, build web, Chrome 7.46, web-access và báo cáo hai trạm đều đạt. Ngày còn nguyên một dòng ở 320 px, hai nút cao ít nhất 44 px. Chrome đọc đủ 76 ảnh PNG trong HTML, đúng kích thước và tên tải. |

Các trạng thái danh sách rỗng, thiếu xác nhận và phản hồi sai người, sai đợt hoặc sai phiên dữ liệu được thử bằng phản hồi thay thế trong trình duyệt. Các bước lưu, đọc lại, đính chính, kiểm quyền và đối chiếu số lần thực hiện chạy qua máy chủ local và PostgreSQL thử. Chưa thử trên điện thoại vật lý, zoom 200%, VPS, cổng ngoài hoặc tại phòng khám.

**Điểm cần duyệt** là cách tách ngày đến và giờ hoàn tất ở ảnh 01–06, tên hai trạng thái lưu ở ảnh 07–08 và nơi nhận việc tồn ở ảnh 10–19. Giữ 7.46 mở đến khi kiểm được phần giá máy trên báo cáo giá trị theo phạm vi phát hành. Bước đề xuất tiếp theo là rà thao tác và đơn vị đếm của 7.42 trong phần vận hành.
