# OC-07 · 8.20 · Đối chiếu một đợt qua ba kỳ

01/01/2027 · [Đối soát giá qua ba kỳ](oc07-g3-values-identity.md) đã kiểm bổ sung sau khi mở lại phần giá. Giữ bằng chứng lần đầu bên dưới.

27/12/2026 · Nhánh `main` sau `365f0fa`. Diễn tập trên PostgreSQL 18 và web cục bộ, dữ liệu tổng hợp. Giữ mở 8.20 cho phần tài chính đã hoãn và đối chiếu đích thật. Không cấp quyền, thay chính sách hoặc cài phần mềm bên ngoài.

## Phạm vi theo quyết định

- **W2, W3**. [Bản trích 5](../../requirements/oc07-2026-12-22/5.md) 15:00–20:00, 28:15–32:30. Chọn chính sách mẫu bảy ngày lịch ở múi giờ Việt Nam. Phân biệt ngày đến, ngày hoàn tất từng lần làm, số buổi và mốc rà loại bệnh. Ngày vắng không tạo dịch vụ. Kỳ đến hạn không tự đổi chỉ định, kết thúc đợt hay ghi ra viện.
- **W9**. Cùng bản trích 50:00–52:35 và 57:30–59:00. Kiểm việc xác nhận đối chiếu thủ công từng trường. Đợt đầu đối chiếu JSON. Từ 01/01/2027 [kiểm tệp Excel thực xuất ở đầu nhận thử](oc07-42-local.md), đọc lại hai trang và đối chiếu từng ô với dữ liệu kỳ. Lưu tệp, đối chiếu thủ công và bên ngoài chấp nhận là ba sự kiện khác nhau. Phần mềm cũ không có giao diện nhập tệp được xác nhận.
- **W8**. [Bản trích 2](../../requirements/oc07-2026-12-22/2.md) 03:55–05:05 và [phạm vi phát hành đầu](../current.md#oc07-local-first). Đếm lần thực hiện có pha máy riêng biệt. Không tính tổng tiền, công hay tự gắn giá từ cấu hình hiện tại.
- Theo [Điều 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) và [Điều 52 Thông tư 32/2023/TT-BYT](https://trungtamytekhanhson.khanhhoa.gov.vn/wp-content/uploads/2024/01/Th%C3%B4ng-t%C6%B0-32-2023-TT-BYT.pdf#page=44), cần giữ bí mật, ghi đúng thông tin, người và thời gian. Bảy ngày là lựa chọn kiểm thử cấu hình của khách. Giờ sát nửa đêm là dữ liệu thử ranh giới ngày, không phải đề xuất giờ khám hoặc cách tính thanh toán.

## Cách chạy

Dùng [môi trường thử](../../../README.md) với `clinicflow_test`. Chạy từ gốc dự án với Node.js 24. Mỗi lần diễn tập tạo schema riêng, đóng phiên và dọn schema khi xong. Chạy trong thời gian ca thử còn đủ thời gian xếp trọn buổi. Không chỉnh đồng hồ hoặc giảm đệm.

| Lệnh | Mục đích |
|---|---|
| `npm run test:three-periods` | Build web rồi chạy [điều phối](../../../scripts/oc07-shared-calendar.mjs) với [ba kỳ](../../../scripts/demo/three-periods.mjs), [chuyển giường](../../../scripts/demo/remainder.mjs) và [đối chiếu](../../../scripts/demo/compare-periods.mjs) trên cùng đợt bằng yêu cầu HTTP của Playwright |
| `node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --midnight` | Sau khi build, chạy riêng kịch bản giao diện đính chính qua nửa đêm trên một đợt đã ra viện |
| `node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --midnight --legacy-entry` | Luồng sao chép khi mất quyền clipboard, mất phản hồi và thay đổi ngày |
| `node --env-file=.env scripts/oc07-shared-calendar.mjs --remainder` | Hồi quy riêng nhánh mặc định chuyển giường ở buổi đầu tiên |
| `npm run verify:local` | Chạy lại 13 bước kiểm thử của dự án, bao gồm nhánh mặc định của dữ liệu đính chính. Diễn tập ba kỳ chạy riêng |

Quyền thử gắn đúng tài khoản Hồ sơ, vị trí, người bệnh, đợt, lượt, ngày và trường được giao theo từng API. Chính sách chỉ truyền cho máy chủ tạm của kịch bản. Máy chủ thông thường vẫn từ chối khi chưa có quyền riêng hoặc bằng chứng lưu.

## Số liệu quan sát từ cùng một đợt

Đợt thử CF7-12 bắt đầu ngày 07/12/2026. Bốn lượt ngày 07, 13, 17 và 27/12. Đếm theo ngày địa phương. Kỳ thứ ba chứa một buổi chuyển giường. Số lần thực hiện lấy theo mã lần làm, không cộng từng pha máy.

| Kỳ | Ngày có mặt | Số lần làm trước | Sau đính chính | Nhắc xuất |
|---|---|---:|---:|---|
| 07–13/12 | 07, 13 | 1 | 2 | Cần xuất lại |
| 14–20/12 | 17 | 2 | 1 | Cần xuất lại |
| 21–27/12 | 27 | 2 | 2 | Giữ nguyên bản đã lưu |
| Tổng | 4 ngày | 5 | 5 | Đúng 2 kỳ |

Lượt ngày 13 bắt đầu thực hiện lúc 23:41 và ban đầu ghi kết thúc 00:01 ngày 14. Việc đổi giờ kết thúc hiệu lực về 23:59 ngày 13 chỉ chuyển một lần làm sang kỳ trước. Không có lượt tiếp nhận bổ sung ngày 14. Ngày 09 (ngày thứ ba của đợt) không có lượt, dịch vụ hoặc buổi được cộng.

| Mã | Kiểm tra và kết quả |
|---|---|
| POS-26-S1 | Đọc hai lần tại cùng mốc ngày thứ bảy trả đúng một kỳ. Giữ ngày có mặt của lượt chưa qua giờ hoàn tất. Khi đủ ba kỳ, đợt còn hoạt động và chưa có ngày ra viện. Ca thiếu dữ kiện công đoạn do [kiểm thử đơn vị](../../../tests/unit/record-exports.test.ts) kiểm riêng bằng `UNCHECKED_STEP` và `INCOMPLETE_EXPORT`. |
| POS-29-S3 | Bác sĩ đã ký bổ sung trong lúc đang làm. Sai bác sĩ và sai vị trí bị từ chối. Khi máy bận phải chờ. Thay đổi máy sau khi gợi ý làm lệnh cũ thất bại. Hai quầy cùng xác nhận G09 sang G08, chỉ một lần thành công. Giường cũ vẫn chờ dọn cho tới khi xác nhận. Dọn giường cũ không tăng buổi. Sau khi xác nhận sạch giường cuối, số buổi từ ba lên bốn. |
| POS-29-S3, POS-31-S2 | Lượt cuối có một pha trực tiếp và ba pha thuộc một lần Điện châm. Kiểm mã máy M08, người giám sát và người trực tiếp. Cả đợt có bảy pha, năm lần thực hiện. Không suy ra số tiền từ số pha. |
| POS-26-S2 | Gửi cùng lệnh tạo tệp hai lần vẫn nhận cùng mã. So nội dung sau ghi ra đĩa với dữ liệu trả về và đối chiếu SHA-256. Dùng biên nhận sai tệp bị chặn. Tải tệp không xác nhận đã lưu. |
| POS-26-S2 | Gửi lại lệnh đính chính qua API giữ một sự kiện cho đúng người, đợt, lượt, lần làm và hai ngày. Thử tải cả ba tệp cũ, xác nhận bản cũ và phát hành từ dữ liệu cũ. Hai nhắc vẫn còn. Lưu lại kỳ 2 chỉ xóa nhắc kỳ 2. Lưu tiếp kỳ 1 hết nhắc. Cả ba bản gốc vẫn khớp từng byte. |
| W9, POS-18-S5 | So thủ thuật, mã người làm và giờ tại quầy Hồ sơ. Sau đính chính, ba giá trị cũ bị rút khỏi danh sách sao chép, ba mục cần kiểm lại. Ngày mới hiện giờ đúng và chờ đối chiếu. Dùng lại lệnh cũ bị chặn. Năm tệp có năm xác nhận lưu, ba xác nhận nhập theo trường, một đính chính. Hai việc xuất lại không tự xác nhận các trường mới. |

**Rà soát dữ liệu.** Lần đầu bị chặn `HISTORY_REVIEW` vì lượt cũ trong dữ liệu giả thiếu thông tin chẩn đoán. Đã bổ sung liên kết cho đúng người và đợt trong [dữ liệu thử](../../../tests/integration/fixtures/oc07-record-recheck.sql). Giữ nguyên kiểm tra của ứng dụng. Đối chiếu trước sau cả bảy công đoạn, thời điểm gốc, người, máy và số buổi. Không thay mã nghiệp vụ, hợp đồng HTTP, bảng, chỉ mục hay quyền mặc định.

## Kiểm trên trình duyệt và xem lại

Ảnh từ Chromium 159 trên dữ liệu giả. Hai ca trình duyệt dùng hồ sơ POS15-SEPARATE, tách khỏi đợt CF7-12 được diễn tập bằng HTTP ở trên. Ảnh minh họa thao tác Hồ sơ đang có. Chưa có màn hình xuất ba kỳ mới ở 8.20.

- **Người kiểm hồ sơ** vào Hồ sơ, chọn lượt được giao, mở nội dung cần đối chiếu, xem thay đổi người và thời điểm. Đính chính sau ra viện chỉ mở lại việc kiểm, giữ mốc và người đã ghi ra viện. Ngày cũ và ngày mới đều cần rà lại. Đợt giả này ghi nhận 00:01 ngày 20/12 trước sửa và 23:59 ngày 19/12 sau sửa.
- **Người có quyền sao chép theo trường** mở Sao chép dữ liệu. Trình duyệt chặn clipboard thì chọn thủ công. Hủy không sinh biên nhận. Khi mất phản hồi phải đọc lại kết quả. Sau khi đổi ngày, các giá trị cũ không còn để sao chép. Chọn bằng Enter và mũi tên sang ngày mới còn đủ ba mục chờ nhập.
- Mở `tmp/ClinicFlow-OC07-820-review.html` trên máy đã chạy. Chọn tình huống, kích thước rồi **Mở ảnh gốc**. Giữ hai thư mục `tmp/ws-820-midnight` và `tmp/ws-820-legacy` bên cạnh báo cáo. 15 tình huống × 4 cỡ (1440 × 900, 1024 × 768, 390 × 844 và 320 × 680). Chromium đã giải mã đủ 60 ảnh, kiểm liên kết trỏ về đúng tệp, chiều rộng trang và số lần làm theo các tệp thật của lần chạy thử. Không thay thế thử cảm ứng trên điện thoại thật.
- Biên bản hiện ở cây làm việc, chờ duyệt. Nhật ký, tệp JSON và ảnh dưới `tmp` chỉ lưu cục bộ. Hai lần đối chiếu dùng `tmp/ws-820-second.log` và `tmp/ws-820-rehearse.log`. Nhật ký trình duyệt là `tmp/ws-820-midnight.log`, `tmp/ws-820-legacy.log` và `tmp/ws-820-gallery60.log`.

## Hồi quy và phần chờ

- `tmp/oc07-check-NrI09l/checks.json` ghi 13/13 bước thành công, mã thoát 0. SHA-256 nguồn theo `verify:local` là `deda45da50ca62c7890e8a47ac7daf882169fcee881b382b230ca4229d385a2d`. Bản chạy gồm lint và ranh giới kiến trúc, kiểu, 531/531 kiểm thử ứng dụng, build web, 179/179 kiểm thử PostgreSQL, kiểm lược đồ, hành trình qua HTTPS và sáu bước trình duyệt. Cảnh báo bundler về chỉ thị `use client` của thư viện có sẵn, build vẫn thành công.
- `npm run test:three-periods`, hồi quy chuyển giường buổi đầu (`tmp/ws-820-remainder.log`), hai ca Chromium qua nửa đêm và kiểm cú pháp sáu tập lệnh đã đạt. PostgreSQL thử cổng 55441 đã dừng. Không thay đổi máy chủ phòng khám.
- OpenSpec 12/12, schema và doctor đạt, kiểm quy trình 9/9, `git diff --check` đạt. Giữ 171/253 đầu việc. POS-31-S2 đã có kiểm phiên bản giá ở cổng dữ liệu riêng, chưa đối chiếu báo cáo tiền, chống cộng trùng hoặc quyền xem tiền trên cùng đợt. Chờ mở lại phạm vi và mẫu đã ẩn danh để kiểm đích thật. Không dùng kết quả này làm xác nhận thanh toán, UAT hoặc phát hành.
- Bước local tiếp theo đề xuất 7.46, đối chiếu kỳ với báo cáo ngày trên trình duyệt, duy trì điều kiện cấp quyền riêng và không tự xác nhận đã lưu tệp.
