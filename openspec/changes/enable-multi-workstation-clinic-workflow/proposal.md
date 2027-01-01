# OC-07 · Website nhiều vị trí trong một phòng khám

**Đang triển khai local · 28/12/2026** · [14 quyết định A, phạm vi G1–G4 và phần chờ cơ sở](../../../Docs/process/oc07-gates-local.md)

**Đề xuất gốc · v0.4 · 22/12/2026** · [Yêu cầu và W1–W9](../../../Docs/requirements/oc07-web-review.md) · [Tám bản ghi](../../../Docs/requirements/oc07-trao-doi-2026-12-22.md) · [112 mục gốc](../../../Docs/requirements/oc07-decisions.md) · [Nhật ký thay đổi](../../../Docs/process/records.md#cr-oc07-web-20261222). Chủ dự án đã quyết định W1–W9. Phạm vi duyệt kỹ thuật và triển khai thực tế theo từng mốc.

## Why

[Phạm vi một máy](../../../Docs/requirements/mvp-scope-baseline-v1.md#6-bản-cài-windows-một-máy-ngày-16122026) và [ba vai trò](../../../Docs/process/records.md#desk-roles-20261218) buộc quầy ghi nhận thay các vị trí khác. Phòng khám cần quầy, bác sĩ, kỹ thuật viên và người hoàn thiện hồ sơ cùng xử lý đúng một lượt qua trình duyệt trên các thiết bị được phép.

## What Changes

- POS-27-S9 · Dùng chung tóm tắt tiến trình theo lượt cho sáu vị trí web, ưu tiên tra tại Tiếp nhận. Giữ nguyên quyền xử lý, luồng nghiệp vụ và dữ liệu gốc.

- POS-25-S9 thử Drizzle ORM trong CRUD Nhóm bệnh, Bệnh chi tiết và Phòng. Đối chiếu SQL thuần trên cùng PostgreSQL, giữ nguyên hành vi API, dữ liệu và phân quyền.

**Trải nghiệm web dùng chung.** Áp dụng [chuẩn frontend](../../../Docs/design/frontend.md) cho bảy module. Tái sử dụng component, thống nhất chuyển động và cách báo kết quả. Review theo tác vụ, quyền và khả năng truy cập. Stitch là nguồn tham khảo tùy chọn. Giữ nguyên phạm vi đã giao và tiêu chí nghiệp vụ.

**Ưu tiên Hệ thống** · [Quyết định hiện hành](../../../Docs/process/current.md#oc07-system). Một lệnh `npm run web`, một địa chỉ `http://localhost:5173` và cùng trang đăng nhập cho mọi vị trí. Thay các cổng thử riêng, giữ kiểm thử nhiều trình duyệt độc lập. Chọn `jsonwebtoken`, hai cookie HttpOnly, PostgreSQL thu hồi phiên và mẫu vai trò tùy chỉnh. Tách gỡ ứng dụng Windows khỏi xóa dữ liệu.

**G3 · 01/01/2027 · [1.17A và 5.14A](../../../Docs/process/oc07-gates-local.md).** Chấp nhận [ADR-0005](adr/0005-service-valuation.md) cho giá trị nội bộ. Tải đích và đối soát thực tế vẫn phải nghiệm thu. Đợt đầu chỉ nhận thông tin định danh đã đối chiếu qua QR hoặc nhập tay. Mọi quyền ảnh thật đều tắt, kể cả sau khi khôi phục. Chỉ kiểm ảnh giả trong môi trường thử cô lập.

**Ưu tiên sau khi chốt 1.6A trên máy thử ngày 31/12/2026.** Mở lại các nhóm từng hoãn trong [đối chiếu BRD](../../../Docs/requirements/oc07-brd-review.md). Làm trước giá dịch vụ và phân bổ giá trị nội bộ theo POS-20–22, POS-24, POS-31 và W8. Giữ tách quyền, báo cáo hoạt động và căn cứ gốc. QR, ảnh căn cước và vật tư cần kiểm riêng đầu vào, phạm vi và quyền. Chỉ triển khai local bằng dữ liệu giả. [Tiến độ và giới hạn](../../../Docs/process/evidence/oc07-service-values.md).

D01 giữ trọn điều trị trong một buổi. Nhân viên tự đặt ca của mình, Điều phối chỉnh tăng ca. D10 giới hạn xác nhận đo ở lượt chờ hiện hành hoặc đúng việc được giao. D11 giao hướng dẫn đích danh. D07 giới hạn hồ sơ theo người nhận và tách quyền ghi ra viện khỏi quyền hoàn thiện. Không tự cấp thêm quyền từ vai trò cũ.

**Quyết định Điều phối 23/12.** [ĐP01A, 02A, 03A, 04B, 05A, 06B, 07A, 08B](../../../Docs/requirements/oc07-dispatch-review.md) áp dụng cho bốn chức năng trong bảy nhóm điều hướng web. Ưu tiên hàng chờ phân giường, duyệt nhóm tức thời nguyên tử, chờ hoàn tất hướng dẫn nếu có giao và kiểm quyền riêng đổi chế độ. Lịch mặc định theo giường, hiển thị cả khe ngắn đủ việc, dùng chung sơ đồ và chỉ tính giờ tăng thêm khi có giờ cá nhân bao phủ rõ ràng.

**Bệnh nhân · 23/12/2026.** Chủ dự án chốt [BN01A–BN08A](../../../Docs/requirements/oc07-patient-review.md). Tiếp nhận ưu tiên tìm hoặc quét và việc còn mở. Danh sách bệnh nhân tách tạo hồ sơ khỏi nhận lượt, cho xem ba ngày hoạt động gần nhất. Lượt hôm nay mở ở việc chưa xong. Mã hiển thị tăng xuyên năm, giữ mã cũ. Cho ghi rõ chưa biết năm sinh, phân biệt người sau đối chiếu và chặn xung đột định danh duy nhất. Quầy có một thao tác cho khách mới có mặt và một thao tác đối chiếu sổ khớp cho khách quay lại. Phân biệt kết quả từng bước nếu gián đoạn. POS-02, POS-27 và LAN-04 giữ quyền theo vị trí, mốc hàng, điều kiện đo và quyết định chuyên môn hiện hành. Những câu hỏi tiếp theo về từng màn hình còn chờ chốt.

**Ưu tiên danh mục.** Theo chủ dự án, hoàn thiện thao tác thêm, xem, sửa và xóa dữ liệu thử trước khi nối các luồng. [Phạm vi](../../../Docs/requirements/oc07-catalog.md) gồm nhóm bệnh → bệnh chi tiết, mẫu theo nhóm, phòng và các thao tác còn thiếu của máy. Giữ các danh mục đã có. Phân loại chính hoặc kèm do bác sĩ xác nhận riêng trên lượt. Không tự gán mã, suy ra chỉ định, thay logic điều phối hay mở tính công và vật tư.

**Bổ sung W7A.** Cho cấu hình chỉ theo loại bệnh chính của lượt, đúng cặp thủ thuật, pha, phiên bản. Loại kèm không mở quyền. Ưu tiên cùng một người đủ năng lực khi quy trình cho phép vừa giám sát máy vừa làm pha chèn trên cùng người bệnh, cùng giường. Nếu không, tìm người thứ hai hoặc xếp tuần tự hợp lệ. Bước Kéo ở cơ sở này cấu hình bác sĩ đủ năng lực làm trực tiếp. Mặc định tuần tự. Chỉ xét kết hợp khi chỉ định của bác sĩ cho phép trên đúng lượt và đủ điều kiện hiện hành. Thông thường một người phụ trách một giường có thiết bị là mô tả vận hành. Không gán cứng người với giường hoặc suy thiết bị luôn rảnh. [Quy tắc và ví dụ giả định](../../../Docs/requirements/configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính).

- **BREAKING** Đặt một dịch vụ ứng dụng trên máy chủ ngoài phòng khám, dùng chung một nguồn dữ liệu. Máy tính và điện thoại được duyệt dùng trình duyệt qua HTTPS. Truy cập từ xa theo W1B. Khi mất Internet, dừng ghi trên thiết bị mất kết nối và đối chiếu sau khi kết nối lại. Việc đóng một máy trạm không dừng quầy khác, điều phối hay nhắc việc. PostgreSQL chỉ nhận kết nối tại máy chủ. Dự kiến một tên miền và một VPS. [Phương án dung lượng và sao lưu](../../../Docs/architecture/08-web-vps.md) gồm cron lúc 00:00 giờ Việt Nam, giữ hai thế hệ định kỳ đã kiểm gần nhất trên VPS.
- **BREAKING** Cấp tài khoản cá nhân theo công việc. Duy trì quyền quản trị, bảo vệ Owner và truy vết riêng người ghi, người làm, căn cứ chuyên môn. Bác sĩ làm việc trên ca được giao, kỹ thuật viên tự xác nhận phần việc được giao, người phụ trách hồ sơ có danh sách riêng. Không tự cấp vai trò mới cho tài khoản cũ.
- Giữ đúng lượt khi tiếp nhận, chuyển khám và chuyển thủ thuật. Đối chiếu sổ đã ký và kiểm lại chỉ định trước khi đưa vào hàng chờ. [Rà soát quầy](../../../Docs/process/records.md#desk-workflow-review-20261220) là đầu vào về vấn đề thao tác. Không dùng số buổi đã làm để suy ra hiệu lực chỉ định.
- **BREAKING** Tách Tiếp nhận và Điều phối. Ghép bàn và bác sĩ tự động, duy trì lựa chọn nhận việc. Bác sĩ có thể nhờ hồ sơ nhập nháp theo sổ ký. Cho quay lại đúng lượt, xác nhận đã đo bắt buộc cho cả người mới và cũ, số đo tùy ghi, xử lý chỉ định ngoài và các phê duyệt riêng. Tách hạn mức ngày, tiến độ đợt và giá trị thực hiện.
- **BREAKING** Phiên bản chính sách theo cơ sở chọn mặt bệnh, thủ thuật hoặc kết hợp. Giữ rà soát chuỗi mã riêng. Chỉ so tính liên tục của nhân viên sau lịch trống, ưu tiên hàng chờ và kết quả phục vụ. Tách xác nhận điều trị, trả giường, yêu cầu bổ sung và hoàn thiện cuối đợt.
- **BREAKING** Thay khóa mã sau 7 ngày của bản dự thảo bằng kỳ xuất cấu hình theo ngày lịch hoặc ngày điều trị thực (khởi tạo 7 ngày), trang lịch nghỉ lễ và cảnh báo rà loại bệnh ngày 21. Mỗi loại có mẫu riêng, tách mã chính, bệnh kèm và chỉ định thật. Không tự đổi mã, chốt ra viện hoặc ghi việc ngày vắng.
- Bổ sung tra cứu lịch sử tại dòng, tải người hướng dẫn và quyền ghi thay riêng có căn cứ, chọn phòng, lấp khoảng trống, điều kiện chồng pha, kiểm cuối ngày và kiêm nhiệm Hồ sơ. Tách phần giá máy khỏi giá đã gồm máy. Chưa có cơ sở kết luận nhập ngược được vào phần mềm ngoài.
- Thêm tìm bằng QR hoặc nhập tay, giữ ảnh căn cước ngoài phạm vi vận hành theo 5.14A. Cho phép hai thứ tự tạo hồ sơ. Thay bảng Excel theo dõi bằng danh sách để sao chép từng trường vào phần mềm cũ, có xác nhận đã nhập riêng. Giữ quy trình nhập lịch sử hiện có với quyền tách riêng.
- Bổ sung sáu tùy chọn quy trình, tổng quan vận hành, bảng giá có phiên bản, công khám và giá trị thủ thuật, phân bổ A/C, tệp Excel giá trị riêng và nhắc xuất lại theo kỳ. Excel thực hiện ngày giữ nguyên đơn vị dòng.
- Kiểm tra đồng thời, mất phản hồi, mất mạng, thu hồi phiên, cập nhật đồng bộ và phục hồi trên các máy tách biệt. Cài đặt, dữ liệu và quyền cũ phải có đường phục hồi đã diễn tập.

## Capabilities

### New Capabilities

- `clinic-lan-runtime` (mã lịch sử cho web từ xa) — máy chủ và máy trạm, danh tính thiết bị, phiên, tính nhất quán, vận hành và phục hồi.
- `position-based-visit-workflow` — phân quyền theo vị trí và đối tượng, bàn giao một lượt từ quầy đến hồ sơ, sửa sai có truy vết, cấu hình và báo cáo từ lần thực hiện. Các nhóm POS-07–31 bổ sung vào cùng luồng.

### Modified Capabilities

Không có delta cho năm đặc tả quy trình trong `openspec/specs/`. Sáu năng lực sản phẩm thuộc các change chưa archive. [Thiết kế](design.md) và [kế hoạch](tasks.md) liệt kê các hợp đồng OC-01–06 cần đối chiếu trước Apply. Không nhân đôi ID yêu cầu của gói cũ.

## Impact

- `identity-audit-reporting` sở hữu tài khoản, thiết bị, phiên, phân quyền, nhật ký và báo cáo. `clinical-operations` sở hữu lượt, khám, chỉ định, phân công, thực hiện và hoàn thiện hồ sơ. `resources-catalog` sở hữu nhân viên, năng lực, nguồn lực, chính sách, công tắc và đơn giá.
- Tách máy chủ khỏi Electron, rà Express, REST/SSE, chứng thư, bộ cài, lược đồ, phiên bản máy trạm, xuất Excel và sao lưu trên máy chủ. Phải rà soát G2–G4 cho phần thay đổi, G5–G7 theo bản phát hành. [ADR-0012](../harden-security-rbac-reporting-and-ops/adr/0012-windows-standalone.md) mô tả bản một máy hiện hành đến khi quyết định thay thế được duyệt.
- Phạm vi v0.4 thay phần tương ứng của v0.3. Chưa có cơ sở cam kết 15 ngày. Chưa bao gồm API liên thông, tự đồng bộ bệnh án, OCR, thu ngân, công nợ, lương, ứng dụng di động riêng hay nhiều cơ sở. Không dùng các mốc ví dụ làm chính sách cố định. Không tự đổi mã bệnh, ký thay hoặc bỏ kiểm tra bằng công tắc.
