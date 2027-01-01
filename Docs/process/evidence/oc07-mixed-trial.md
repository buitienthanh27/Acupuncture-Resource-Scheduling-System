# OC-07 · Phiếu chuẩn bị nghiệm thu 5 mục hỗn hợp

Mốc chuẩn bị [d246761](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/d246761d316d88d5493bc2da92109dc4cca99042) · 01/01/2027. Thực hiện theo [5 mã hỗn hợp](oc07-mixed-audit.md) và [OC-07](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa có kết quả tại cơ sở. Không thay quyền, quy trình điều trị hoặc trạng thái phát hành.

## Phòng khám chuẩn bị

| Lúc cần | Chuẩn bị một lần | Dùng chung cho |
| --- | --- | --- |
| Trước buổi thử | Mẫu trống hoặc ảnh đã che mọi thông tin thật của các ô thủ thuật, mã người làm, giờ bắt đầu và kết thúc. Cho biết định dạng, có tách ô giờ không, có môi trường thử không. | 1.14, 8.15, 1.20, 8.20 |
| Tại quầy | PC và trình duyệt thường dùng, đầu đọc QR, cáp hoặc bộ thu. Ghi loại đầu đọc, bộ gõ, cách gửi Enter và khả năng đọc tiếng Việt. In trang 2 ở tỷ lệ 100%. | 1.14, 8.15 |
| Khi diễn tập | Đại diện sáu vị trí, có thể kiêm nhiệm đúng quyền. Bác sĩ phụ trách chuẩn bị một tình huống cho phép và một tình huống cấm chồng pha, nêu nhóm bệnh chính, cặp pha, máy và người giám sát. Xác định trường hợp được ghi hộ có căn cứ. | 1.20, 8.20 |
| Khi đối soát | Người duyệt giá, bảng giá giả theo phiên bản và giờ hiệu lực. Chỉ rõ máy đã gộp hay tính riêng, chính sách phân bổ và ví dụ bàn giao. Xác nhận cách tính kỳ, ngày nghỉ, mẫu nhận kỳ và bằng chứng lưu bên nhận. | 1.17, 1.20, 8.20 |
| Khi đo 34C | Số máy, số người đồng thời, số lượt ngày đông nhất, thời điểm tải cao, máy và mạng đích được phép dùng, người duyệt ngưỡng. Phần này hẹn riêng nếu chưa có hạ tầng. | 1.17 |

Không cần gửi thẻ, hồ sơ thật, bản sao CSDL, tài khoản, mật khẩu hoặc khóa. Nếu không có nơi nhập thử thì dùng phiếu trống, để phần xác nhận đích ở trạng thái thiếu điều kiện. Không nhập dữ liệu giả vào hệ thống đang phục vụ bệnh nhân hoặc cổng bảo hiểm.

## Phiếu và bộ thử

Gói cục bộ `tmp/ClinicFlow-OC07-nghiem-thu.zip` gồm phiếu sáu trang in được, HTML điền ngoại tuyến, ảnh thử và năm tệp Excel. Giải nén trước khi dùng. Lưu PDF trước khi đóng HTML vì phiếu không tự lưu. Giữ biên bản đã điền tại nơi được cơ sở cho phép, không đưa vào Git.

Ghi mã bản dựng thực chạy, mã phiên, người chứng kiến theo vị trí và thời gian. Đối chiếu đúng mã hồ sơ của phiên. Tên hoặc giờ trùng chưa đủ căn cứ.

### Mở phiên tại quầy

1. Chạy `npm.cmd run web:trial` theo [hướng dẫn PostgreSQL 18](../../../README.md). Hai cửa sổ Chrome cùng địa chỉ local tự đăng nhập trong hai phiên độc lập. Chỉ dùng dữ liệu giả. Web dừng sau 60 phút hoặc sớm hơn nếu đóng cả hai cửa sổ. Nếu hết phiên đăng nhập, chạy lại trên bộ giả mới.
2. Tiếp nhận dùng `reception`. Ô **Đầu đọc QR** đã mở. Thử lần lượt mã A–D ở trang 2, đóng từng lần bằng Escape, không lưu. Tìm thủ công **BN-QR-02** khi đầu đọc bị ngắt. BN-QR-01 có số khớp mã B, BN-QR-02 chưa có số. Không mở quyền ảnh.
3. Tại cửa sổ Hồ sơ của `discharge`, kiểm đúng **POS15-SEPARATE → Chỉ hoàn thiện → Xác nhận hoàn thiện**. Dừng trước **Ghi nhận ra viện**. Dùng **Sao chép dữ liệu** để đối chiếu từng trường với phiếu thử. Chỉ xác nhận đã nhập khi so khớp đúng đích thử. Nếu không có đích, bỏ qua xác nhận.
4. Vào **Đối chiếu kỳ**, xuất và tải lại. Tải thành công vẫn phải hiện **Chờ xác nhận lưu**. Tài khoản `records` không được giao hồ sơ này. Quyền thử chỉ cấp trong bộ giả của phiên.
5. POS15-SEPARATE có **hai kỳ** tính theo ngày chạy, Xoa bóp qua nửa đêm từ 23:41 đến 00:01, CF7-T1. Ghi mã và ngày thực thấy vào phiếu riêng. Bộ **ba kỳ CF7-12** trên phiếu và năm tệp Excel trong ZIP là [một bài độc lập](../../../scripts/demo/three-periods.mjs). Không xác nhận chéo giữa hai bộ.
6. Lưu phiếu tại nơi được phép rồi Ctrl+C để dọn phiên. Khởi động lại sẽ có bộ giả mới. Bài tự kiểm `npm.cmd run test:mixed-trial` dùng phiên khác tự dọn, không giữ dữ liệu chờ đầu đọc.

### Nhóm 1 · 1.14 và 8.15

- POS-17-S1/S4, 5.14A. Trước thử ghi số hồ sơ và số lượt. Tạo BN-QR-01 theo mã B, BN-QR-02 chưa có số, chưa có số của A. Trong Tiếp nhận chọn Quét QR rồi quét lần lượt A mới, B trùng, C cùng số với B nhưng khác họ tên và ngày sinh, D đọc thiếu. Kiểm nháp, trùng, hai điểm lệch và ô đọc được xóa. Không lưu. Sau D tìm thủ công BN-QR-02. Số đã xác minh và số lượt phải giữ nguyên. Không mở quyền ảnh. Kiểm thay hoặc xóa ảnh chỉ thuộc bài cô lập ở [5.14A](oc07-g3-values-identity.md).
- POS-18-S4. Dùng cùng ca W9 của nhóm 2. Ghi cách truyền, phím kết thúc, ký tự dấu và trường hợp nhập tay. Ghi riêng nếu chỉ chạy giả lập.
- Đã đọc lại 4 mã từ bản PDF kết xuất ở 180 dpi, so từng byte với chuỗi giả. Dùng chính chuỗi giải mã để giả lập bàn phím trong Chrome 1366×768 và PostgreSQL tạm. 4/4 phản hồi đúng, 3 yêu cầu đối chiếu, mã D không gọi API. Tìm đúng BN-QR-02, không đổi hồ sơ, số căn cước hoặc số lượt. Chưa thử máy quét qua cáp hoặc kết nối không dây.

### Nhóm 2 · 1.20 và 8.20

- W6B, POS-28-S1. Điều phối giao hai lượt cho A, A nhận và hoàn tất một lượt, gửi lại lệnh. Tải từ 2 còn 1, không sinh hoàn tất thủ thuật. Đổi người hoặc thiếu quyền ghi hộ phải bị chặn. Khi ghi hộ hợp lệ cần đúng căn cứ, người làm, người ghi và giờ thực tế.
- W7A, POS-29-S2/S3. Chỉ dùng tình huống giả do bác sĩ phụ trách xác nhận. Kiểm cùng giường, nhóm chính, cặp pha được duyệt, không trùng thao tác trực tiếp, đủ giám sát và đúng năng lực. Đảo từng điều kiện để kiểm chặn. Bổ sung khi máy bận chỉ tính lại phần chưa làm. Không trả giường tự động. Xem [quy tắc khách hàng](../../requirements/oc07-web-review.md).
- W8A, POS-31-S2. Kiểm công khám thật, máy tính riêng đúng phiên bản có bằng chứng, máy đã gộp, phát lại và xem tiền trái quyền. Không quy đổi thành lương hay quyết toán BHYT.
- W9, POS-18-S4, POS-26-S2. Dùng [phân quyền W9](oc07-w9-delivery.md). Chỉ vị trí Hồ sơ được giao, quyền xem và xác nhận riêng từng trường, cùng ba quyền xem kỳ, xuất và tải lại. Đổi vị trí, chuyển người, mất quyền hoặc bản cũ không được xác nhận. So từng trường nguồn với ô đích. Chỉ nhấn xác nhận sau khi kiểm khớp. Giữ chờ khi chưa có bằng chứng lưu tin cậy. Không coi tải lại tệp là biên nhận.
- Mẫu CF7-12 của lần thử 01/01/2027, chính sách 7 ngày lịch GMT+7. Ngày có mặt 12, 18, 22/12/2026 và 01/01/2027. Ngày 14/12 vắng. [Đợt diễn tập trước](oc07-three-periods.md) sử dụng ngày khác. Không ghép tệp khác lần chạy. Khi chạy mới dùng ngày và mã của chính lần đó.

| Cửa sổ của bộ mẫu | Trước sửa | Sau sửa | Kiểm nhắc |
| --- | --- | --- | --- |
| 12–18/12/2026 | 1 lần, 80.000 đồng | 2 lần, 160.000 đồng | Kỳ 1 cần xuất lại |
| 19–25/12/2026 | 2 lần, 160.000 đồng | 1 lần, 80.000 đồng | Kỳ 2 cần xuất lại |
| 26/12/2026–01/01/2027 | 2 lần, 170.000 đồng | Giữ nguyên | Dùng bản gốc kỳ 3 |

Đối chiếu mã lần thực hiện bắt đầu bằng `e75aad` ở hai phiên bản. Xoa bóp, CF7-T1, bắt đầu 23:41 ngày 18, đổi giờ kết thúc từ 00:01 ngày 19 về 23:59 ngày 18. Đối chiếu lại ngày cũ, ngày mới chờ xác nhận. Giữ 3 tệp gốc. Sau sửa dùng 2 tệp mới kèm kỳ 3 gốc. Tổng 4 lượt, 7 pha và 5 lần làm, 410.000 đồng. Đếm pha ở nhật ký và kiểm tiền trên sổ nội bộ có quyền. Tệp kỳ chỉ chứa sự kiện và thông tin kỳ. Dùng [bài thử](../../../scripts/demo/compare-periods.mjs) để đối chiếu với nguồn. Không cộng cả 5 tệp.

### Nhóm 3 · 1.17 và 34C

- Theo [ADR-0005](../../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0005-service-valuation.md) đã duyệt. POS-19-S3 kiểm hai lịch trọn ngang nhau, ưu tiên Bình–Bình–An một lần đổi trước An–Bình–An hai lần đổi. Không dùng số lần đổi để tính tiền.
- POS-21-S6 kiểm lúc 23:59 và 00:00 qua lần đổi A sang C, cùng hoàn tất sau nửa đêm. Giữ chế độ và giá lúc bắt đầu thực tế, ngày báo cáo theo hoàn tất. Đính chính qua mốc giá giữ số tiền cũ đến khi xác nhận sửa giá riêng. Hòa 10/10/2 ở C thì chờ đối chiếu.
- Dùng [phiếu đo 34C](oc07-gates-trial.md). A đo thăm dò, duyệt số mẫu tối thiểu, tỷ lệ lỗi tối đa và p95 theo từng luồng, sau đó mới đo B độc lập trên cùng gói và hồ sơ tải. Đo riêng tải nền, đọc báo cáo, ghi và sửa giá. Chưa gán ngưỡng hoặc dùng giả định 120 lượt và 20 phiên thay cho dữ liệu thực tế.

## Kiểm lại trên máy ngày 01/01/2027

Bản làm việc sau d246761. [Bài kiểm hai vị trí](../../../scripts/oc07-mixed-trial.mjs) chạy Chrome 1366 × 768, dùng [dữ liệu giả](../../../scripts/demo/trial-fixtures.mjs) và [cụm PostgreSQL 18 riêng](../../../scripts/demo/trial-database.mjs) trên loopback. Chặn clipboard hệ điều hành khi tự kiểm. Không gọi phần mềm cũ.

- A–D lần lượt đọc được tên có dấu, tìm đúng số đã có, phát hiện hai trường lệch và từ chối mã thiếu. Ba lần tra trùng. Đóng từng ca không đổi hai hồ sơ, số định danh, tổng hồ sơ hay tổng lượt. Mở được BN-QR-02 khi nhập tay, không có nút ảnh.
- POS15-SEPARATE giữ đủ ba xác nhận W9 sau tải lại. Trước từng xác nhận đã so giá trị và kiểm số biên nhận chưa tăng. Tài khoản Hồ sơ khác không thấy việc, gửi yêu cầu đọc cùng đối tượng cho W9 và danh sách kỳ đều nhận 403.
- Kỳ 18–24/12/2026 không có dịch vụ hoàn tất. Kỳ 25/12 có một thủ thuật kết thúc 00:01. Một tệp xuất, tải lại trùng từng byte, không có biên nhận lưu và chưa ghi ra viện. Ngày dịch theo lần chạy. Ảnh trong `tmp/oc07-mixed-trial` chỉ từ ca giả.
- Chạy lại bốn bài đã có về định danh, thu hồi quyền W9, đối chiếu kỳ và nhập nhanh. Cả bốn đạt. Kiểm kiểu, lint và 675 bài trong 92 tệp đạt. Chưa thay thế đầu đọc, đích thật, nghiệm thu giá, tải tại cơ sở hoặc quyết định phát hành.

## Ghi nhận và dừng

Mỗi mã ghi kết quả quan sát, người phụ trách theo mã, mốc giờ và mã bằng chứng. Nếu lệch, ghi cách tái hiện và giữ liên kết đến lần kiểm lại. Dừng nếu nhầm môi trường, sai người, sai đợt, lộ dữ liệu, quyền đã thu hồi còn dùng được, ghi lặp, trùng giường hoặc lệch tổng. Chỉ phân loại kết quả trên phiếu, không tự đánh dấu hoàn thành OpenSpec. Cả 5 mục còn mở.

## Căn cứ

- Ghi âm 22/12/2026, mốc gần đúng. [Tệp 1](../../requirements/oc07-2026-12-22/1.md) 00:40–01:40 và [tệp 6](../../requirements/oc07-2026-12-22/6.md) 10:55–12:20 về nhận diện. Tệp 6 tại 01:20–05:00 và 06:45–08:50 về đổi giường và bổ sung. [Tệp 9](../../requirements/oc07-2026-12-22/9.md) 04:20–05:55 và 08:20–10:00 về hướng dẫn, chồng pha. [Tệp 2](../../requirements/oc07-2026-12-22/2.md) 03:55–05:05 và [tệp 5](../../requirements/oc07-2026-12-22/5.md) 15:00–20:00, 46:45–52:35, 55:00–59:00 về kỳ, giá, ghi thay và trao đổi với phần mềm cũ.
- [Luật Khám bệnh, chữa bệnh, Điều 69 và 110](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm), [Nghị định 356/2025/NĐ-CP, Điều 4](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/01/356-nd.signed.pdf#page=3) và [quy trình Điện châm, phần chuẩn bị nhân lực và hồ sơ](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf#page=5). Căn cứ về bảo mật, phạm vi chuyên môn và chỉ định rõ ràng. Việc phân quyền, kỳ, giá nội bộ và chọn ca thử theo quyết định riêng của dự án. Không suy ra quyền kết hợp hai thủ thuật từ văn bản hướng dẫn hoặc từ vai trò đăng nhập.
