# OC-07 · 5.26 · Bổ sung ngày điều trị và đối chiếu sau đính chính

26/12/2026 · Mốc gốc `f8ed8bf` · [POS-26-S4 và POS-18-S5](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · PostgreSQL 18, Node 24, Chrome 159.0.8154.113 · Dữ liệu giả trong schema riêng.

## Điều cần duyệt

- Hệ thống → Cấu hình nghiệp vụ → Kỳ xuất hồ sơ. Cùng tám buổi, có hai buổi ngày 02 và nghỉ ngày 03. Kỳ bảy ngày lịch kết thúc ngày 07. Kỳ bảy ngày điều trị thực kết thúc ngày 08. Nếu bổ sung việc thực ngày 03, kỳ đã lưu vẫn giữ ngày kết thúc 08 và có chín buổi để đối chiếu. Nếu còn tính mới, đủ bảy ngày thực vào ngày 07.
- Hồ sơ → lượt được giao → Đối chiếu thực hiện. So tên người làm và giờ ở hai phiên bản. Khi còn việc cần rà, kiểm từng thay đổi trước khi ghi ra viện. Nếu đã ra viện, giữ quyết định kết thúc, người ghi, mốc ra viện và số buổi.
- Xác nhận của người nhập sang phần mềm cũ là một nghiệp vụ độc lập. Đã kiểm phần lưu thật ở PostgreSQL qua lớp ứng dụng. Ba trường mẫu thử là thủ thuật, giờ và mã người thực hiện. Các quyền thử được truyền vào khi kiểm thử. Chưa gắn quyền mặc định, chốt danh sách trường đích, công bố API hoặc thêm màn W9. Không gửi dữ liệu sang hệ thống ngoài.
- Điểm cần xem trên các ảnh là mốc tính kỳ, cách nhận ra trường bị sửa, và hai ngày báo cáo khi điều chỉnh qua nửa đêm. Các ca qua nửa đêm chỉ để thử ranh giới ngày tại Việt Nam.

## Căn cứ

[Tệp 5 ngày 22/12/2026](../../requirements/oc07-2026-12-22/5.md) tại 26:40–30:00 phân biệt dữ liệu thực với dự kiến và nhu cầu nhập sang phần mềm cũ. Tại 31:20–32:30, 49:25–50:00 cần tách các mốc. Tại 55:00–59:00 cần giữ thời gian thực tế, hỗ trợ nhập muộn và đối chiếu. Áp dụng [W2, W3A, W9](../../requirements/oc07-web-review.md) và [D08](../../requirements/oc07-brd-review.md). Cách tính kỳ và ngày rà loại bệnh là cấu hình của khách. Tính kỳ không đổi chỉ định, bệnh hoặc số buổi.

Đối chiếu [Điều 52 Thông tư 32/2023/TT-BYT](https://trungtamytekhanhson.khanhhoa.gov.vn/wp-content/uploads/2024/01/Th%C3%B4ng-t%C6%B0-32-2023-TT-BYT.pdf#page=45) về ghi rõ người và thời gian ghi chép, cùng [hướng dẫn Điện châm trong Quyết định 486/QĐ-BYT](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf#page=5) về thông tin hồ sơ và chỉ định. Biên nhận nội bộ chỉ phản ánh việc người sử dụng xác nhận đã đối chiếu. Không kết luận bên ngoài đã tiếp nhận hay xác nhận thanh toán.

## Ảnh ứng dụng chạy thật

Mở tệp bàn giao cục bộ `ClinicFlow-OC07-526-review.html` trong Chrome. Chọn một trong 15 tình huống, đổi giữa 1440×900, 1024×768, 390×844 và 320×680. Đã kiểm giải mã 60 PNG, kích thước, chuyển tình huống và hiển thị ảnh điện thoại nguyên cỡ. Các ảnh chụp giao diện Hồ sơ và Hệ thống hiện hành. Trạng thái W9 được kiểm trong CSDL, không ghép vào ảnh.

| Ảnh | Thao tác và quyền | Quan sát so với mong đợi |
| --- | --- | --- |
| 1–2 | Người được giao có quyền hoàn thiện, mở lượt đã kiểm. Điều phối đính chính KTV | Đúng KTV trước và sau. Chỉ trường người thực hiện phải đối chiếu lại. |
| 3–5 | Lọc cần kiểm, xác nhận A rồi B | Hiện lần lượt hai phiếu. Chặn người không được giao, chặn phiên bản cũ. Sau khi kiểm đủ mới thấy lại nút ghi ra viện với người có quyền riêng. |
| 6 | Mở lịch sử sau khi ra viện và có đính chính mới | Có việc kiểm, giữ đầy đủ thông tin ra viện. Không sinh lần ra viện khác. |
| 7 | Đổi 00:01 ngày 19 thành 23:59 ngày 18 trong lượt thử độc lập | Hiện cả hai ngày. Ba mục đã nhập ở ngày cũ cần rà và ba mục đúng ngày mới chờ xác nhận. Đọc kỳ chỉ có một dịch vụ. |
| 8–10 | Người quản lý so hai cách tính kỳ, mở xác nhận | Ngày 07 và 08 đúng với ví dụ. Kết quả đối chiếu riêng với bản ghi PostgreSQL bên dưới. |
| 11–14 | Khai báo nghỉ, xem ảnh hưởng, thử ghi từ trạm đang giữ bản cũ và mở bù | Phiên bản cũ bị chặn. Thay lịch không thay thế dữ liệu thực hiện. |
| 15 | Mở nhật ký thay đổi kỳ | Xem được cấu hình đã thay đổi, tách khỏi xác nhận nhập liệu. |

## Thay đổi và kiểm chứng

- [Migration 089](../../../src/backend/infrastructure/database/migrations/089_legacy_entry.sql) thêm biên nhận theo lượt, ngày tại Việt Nam, phiên phục hồi, lần thực hiện, trường và phiên bản. Hai khóa ngoại ghép kiểm người với lượt và lượt với đợt. Ứng dụng kiểm lần thực hiện trong đúng lượt đã khóa. Tài khoản chạy ứng dụng chỉ được đọc và thêm. Không sao chép giá trị nguồn vào biên nhận, kết quả chống lặp hoặc nhật ký xác nhận.
- [Nguồn kỳ](../../../src/backend/infrastructure/repositories/clinical/record-facts.ts) dùng lại dữ liệu có hiệu lực ở Báo cáo ngày, gom các pha và người bàn giao theo lần thực hiện. Giữ từng buổi, tách việc khám khỏi ngày thực hiện thủ thuật. Loại lượt nhận nhầm và việc chưa hoàn tất khỏi số lần hoàn tất.
- [Nguồn nhập liệu](../../../src/backend/infrastructure/repositories/clinical/legacy-entry.ts) chỉ đưa ra trường trong phạm vi được cấp. Dùng phiên bản theo loại thay đổi từ sự kiện đính chính. Khi đổi ngày, mục từng xác nhận ở ngày cũ có giá trị trống và nhắc kiểm lại. Không chuyển xác nhận cũ sang ngày mới.
- [Ghép giao dịch](../../../src/backend/bootstrap/legacy-entry.ts) dùng PgUnitOfWork, ảnh chụp dữ liệu nhất quán khi đọc, khóa trạng thái và kiểm lại lượt khi ghi. Dùng chung cơ chế chống lặp và nhật ký với hệ thống, thông báo sau commit. Trình kiểm quyền theo trạm, vị trí và đối tượng phải do bên gọi cấp. Chưa nối vào route công khai.
- [Kiểm PostgreSQL](../../../tests/integration/period-reconciliation.ts) đạt cả hai cách tính kỳ, đọc lặp, thêm ngày nghỉ có việc thực, giữ ranh giới kỳ đã lưu, rà loại ngày 21 độc lập, hai buổi cùng ngày tách biệt. Chặn sai đợt, ngày, lần thực hiện, quyền và phiên phục hồi. Ba yêu cầu đồng thời chỉ có một biên nhận, một nhật ký và một thông báo. Lỗi ghi nhật ký hoàn tác toàn bộ. Thu hồi quyền chặn cả việc gửi lại cùng khóa.
- [Lệnh đính chính thật](../../../tests/integration/execution-corrections.test.ts) kiểm hoàn tác, sửa người, phiên bản cũ và đối chiếu lại đúng một trường. [Kịch bản Chrome](../../../scripts/demo/record-recheck.mjs) kiểm ba xác nhận ban đầu, đổi người, đổi giờ bắt đầu, đổi giờ kết thúc. Tổng sáu biên nhận. Trường hợp đổi ngày kiểm riêng giá trị gốc, kỳ và hai phía sau sửa. Bài từ chối clipboard chạy trên trang thử bị chặn quyền.

## Hiệu năng và kiểm thử lại

Chạy `node --env-file=.env scripts/bench-record-review.mjs --legacy` trên 30.000 biên nhận giả trong schema dùng một lần. EXPLAIN với ANALYZE, BUFFERS và WAL, cùng kết quả truy vấn khi có và chưa có khóa chính. Khóa chính chiếm 2.596.864 byte. Tận dụng các chỉ mục lượt theo đợt, phiên theo lượt và nhật ký theo đối tượng đang có.

| Mẫu cục bộ | Chưa có khóa chính | Có khóa chính |
| --- | --- | --- |
| Tra biên nhận mới nhất một lượt/ngày | 613 khối trúng, 0 đọc, 3,244 ms | 4 khối trúng, 0 đọc, 0,039 ms |
| Thêm 1.000 dòng | 2.044 khối trúng, 0 đọc, 193.970 byte WAL, 24,416 ms | 4.744 khối trúng, 303 đọc, 313.970 byte WAL, 27,081 ms |

Đây là một lần đo. Chi phí ghi tăng. Migration tạo bảng riêng, cần đo khóa khi áp dụng khóa ngoại trên CSDL lớn trước phát hành.

- `npm run test` đạt 495/495, 74 tệp. `npm run test:pg` đạt 170/170, 57 tệp. TypeScript, ESLint, kiểm kiến trúc 5 tầng, 3 miền và web build đạt. Vite còn cảnh báo chỉ thị use client của các thư viện.
- Chrome có cửa sổ qua `scripts/system-smoke.mjs --headed`, `scripts/oc07-clinical-smoke.mjs --record-recheck --headed` và chạy lại thêm `--midnight`, sau đó `scripts/oc07-legacy-entry-smoke.mjs --headed`. Dùng Node với `--env-file=.env` cho các bài có cơ sở dữ liệu và đặt CLINICFLOW_SHOTS riêng cho từng lượt chụp.
- Tiếp theo 6.22 nối và kiểm API, quyền từng trường và phiên bản cũ. 7.49 kiểm luồng web cuối cùng. 8.15 kiểm thiết bị và thao tác thực tế. Chưa kiểm phần mềm đích của phòng khám.
