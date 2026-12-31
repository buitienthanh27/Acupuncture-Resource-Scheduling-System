# OC-07 · Công khám, giá dịch vụ và phân bổ nội bộ

31/12/2026 · Bản làm việc local sau [fc2c93f](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/fc2c93f9b6ffb6805e769c28869a8d1abc1f9134). Dữ liệu giả, Windows, Node.js và PostgreSQL 18 cô lập. Chỉ kiểm các tầng ghi trong bảng. Chưa kết nối đường ghi khám và điều trị đang chạy, chưa cấp quyền, triển khai VPS hoặc thay đổi dữ liệu thật.

## Căn cứ

- [Trao đổi 2, 03:55–05:05](../../requirements/oc07-2026-12-22/2.md) yêu cầu tổng hợp ngày cho công khám, thủ thuật và máy. [Trao đổi 5, 17:20–20:00 và 21:35–22:45](../../requirements/oc07-2026-12-22/5.md) đặt vấn đề về khám lại. Khách chưa đưa bảng giá thật.
- [Q75–82, Q89–103, Q107–108](../../requirements/oc07-decisions.md), [W8A](../../requirements/oc07-web-review.md) và [POS-20–22, POS-24, POS-31](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) chi phối số liệu. Khi có khác biệt ưu tiên W8A. Chỉ tính công khám thật đã ghi kết quả. Đối chiếu sổ, chỉnh giấy, nháp, kế hoạch và chọn gói không sinh dịch vụ.
- [Điều 110 Luật Khám bệnh, chữa bệnh 15/2023/QH15](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) là căn cứ phân biệt giá dịch vụ với cách chia giá trị nội bộ. Các chế độ A và C do phòng khám chọn. Không dùng số liệu này để xác nhận thu, chi trả lương, hoa hồng hay quyền lợi BHYT.

## Kết quả so với phạm vi từng đầu việc

| Mã | Kiểm tra và kết quả local | Mức kiểm |
| --- | --- | --- |
| 2.19 | Dùng giờ bắt đầu thật để lấy giá theo khoảng gồm đầu, loại cuối. Báo cáo theo ngày hoàn thành. Chỉ tính lần hoàn tất. Giá 0 và chưa có giá khác nhau. | [Miền tính toán](../../../src/backend/domain/reporting/valuation.ts) |
| 2.20 | Chế độ A mặc định chia nguyên đồng trước khi lọc. Tham gia nhiều đoạn vẫn một người. Phần dư theo lúc tham gia, đồng giờ theo ID. Chuyển chế độ từ 00 giờ hôm sau theo giờ Việt Nam. | Unit |
| 2.21 | C cộng các đoạn pha chính, loại phần giao nhau và tạm dừng. 8 + 6 phút thắng 12 phút. Nếu bớt 2 phút, hai người bằng nhau, người hoàn tất thuộc nhóm dẫn đầu nhận toàn bộ. Thiếu căn cứ để trống người nhận. | Unit |
| 3.7, 4.30 | Cổng ghi nhận cùng giao dịch, kiểm đúng ID lần, loại, giờ và người trực tiếp. Khám do BS01 bàn giao cho BS02, BS02 hoàn tất nhận một công. Vẫn giữ BS01 trong lịch sử, không cộng thêm cho bổ sung hoặc gửi lại. | [Sự kiện và cổng](../../../src/backend/application/use-cases/reporting/service-completion.ts), kho ghi thay thế trong test |
| 4.31 | Tính cả phần chưa phân bổ, truyền giá cùng phiên bản chính sách và căn cứ vào kho. Lỗi nhật ký hủy giao dịch thử. | Unit giao dịch, chưa có bảng ghi căn cứ thật |
| 3.8, 4.32 | Xem trước 10 lần từ 80.000 xuống 70.000 đồng mỗi lần, chênh lệch −100.000. Từ chối đổi đích, mất quyền quản lý sau xem trước, chỉnh thiếu lý do và sai nguồn. Điền thiếu giữ giá 0. Lỗi ghi nhắc hủy cả nhóm. | [Ứng dụng](../../../src/backend/application/use-cases/reporting/service-adjustments.ts) với kho giả lập |
| 4.33 | Chỉ gỡ nhắc ngày tương ứng khi có chứng cứ lưu đủ và đúng phiên bản. Tải xuống, tệp thiếu và bản cũ không gỡ. Nhắc tháng giữ nguyên. | Unit, đầu nhận giả |
| 4.35 | Bốn tổ hợp hiển thị và hai lần kiểm quyền trước đọc và ngay trước giao tệp. Chặn khi đổi quyền, đổi phiên, phục hồi, đổi công tắc, dữ liệu thay đổi hoặc hủy. Tệp còn thiếu giá được ghi nhận chưa đủ. Không gỡ nhắc khi giao. | [Kiểm lệnh](../../../tests/unit/oc07-valuation.test.ts) và [công tắc](../../../tests/unit/workflow-switches.test.ts) |
| 4.42 | Tiếp nối [đếm theo người](oc07-442-reporting.md). Máy đã gộp không cộng lại. Dòng có giá riêng kiểm phiên bản và ID lần sử dụng. Thiếu giá không thêm tiền. Tiền máy nằm ngoài phần nhân viên. | [Nguồn máy](../../../src/backend/application/use-cases/reporting/machine-values.ts) và [báo cáo](../../../src/backend/application/use-cases/reporting/service-report.ts) |
| 5.21 | XLSX đủ bảy trang. Khi tắt phân bổ còn sáu trang, bỏ tên và tiền theo người. Tắt báo cáo chặn cả hai tổ hợp. Kiểm chuỗi giống công thức, số vượt 15 chữ số, giới hạn và hủy. | [Bộ xuất](../../../src/backend/infrastructure/excel/daily-workbook.ts) và kiểm nội dung XML |

## Kiểm lại

- `npm test` chạy 90 tệp, 656/656 đạt, gồm [bộ thử giá trị](../../../tests/unit/oc07-valuation.test.ts) và các ca HTTP, frontend cũ. `npm run typecheck`, `npm run lint` và kiểm ranh giới đạt.
- [Bài PG](../../../tests/integration/oc07-web-access.test.ts) trên cụm dùng riêng. Chạy `node node_modules/vitest/vitest.mjs run --exclude=tmp/** tests/integration/oc07-web-access.test.ts` trên PostgreSQL thử, 59/59 đạt. Lỗi nhật ký giả hủy luôn các dòng giá thử trong giao dịch thật. Ba ca về khoảng giá, công khám, thủ thuật và máy kiểm cận 0,5 ms, số lớn hơn giới hạn số nguyên an toàn JS, 0, không chồng giá và quyền. Dùng giao dịch của người ghi. Không thêm chỉ mục hay migration. Chưa đo chi phí ghi, truy vấn kỳ lớn hoặc cạnh tranh sửa giá trên bảng mới.
- `npm run review:scope` đạt 12/12. [Hàng việc](oc07-local-queue.md) và [sổ hiện trường](oc07-onsite-remaining.md) khớp 200/260 đã kiểm gồm [quyền ảnh](oc07-427-identity-image.md), 60 còn mở gồm 34 mục hiện trường, 3 cổng phát hành, 8 mục mở lại toàn phần và 15 mục còn một phần. Bốn trong 15 mục còn cần đầu nhận hoặc mẫu ở cơ sở.
- Tệp thử ngày 20–21/12/2026 được xuất từ hàm báo cáo trên nguồn giả. Đọc độc lập ZIP và XML, đối chiếu 7 trang, không có công thức. Công khám 60.000, X giá 100.001 chia A, Y giá 80.000 theo C, Z giá 0, T thiếu giá, máy riêng 12.000. Tổng đã biết 252.001 = BS02 60.000 + NV01 130.001 + NV02 50.000 + máy 12.000. Chưa kiểm bằng ứng dụng Microsoft Excel.

## Còn mở tại mốc dbb3844

Cập nhật sau mốc này nằm trong [nghiệm thu báo cáo giá trị](oc07-service-prices-web.md).

1. 1.15 cần chốt hai ca G2. Sửa giờ từ trước sang sau mốc 80.000 → 90.000 có tự thay giá sau khi đối chiếu hay giữ 80.000 chờ đính chính riêng. Nếu A và B cùng 10 phút, C chỉ 2 phút nhưng kết thúc pha, cần chốt cách phân xử. Hiện chưa tự định giá lại, trường hợp hòa thiếu người kết thúc trong nhóm dẫn đầu nằm ở chưa phân bổ.
2. 1.17 và [ADR-0005](../../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0005-service-valuation.md) còn Proposed. Rà nguồn giá công khám, lịch sử chính sách, đoạn bàn giao thật, khóa và đo tải trước khi chốt lưu trữ. 5.19 và 5.20 cần đối soát PG, hai lệnh sửa đồng thời và nhắc đúng phiên bản. Chưa gắn các cổng vào đường ghi thật.
3. 6.17, 7.27, 7.37, 7.38 còn API, quyền thật, màn hình xem trước, xuất và tải lại, kiểm thu hồi cùng các công tắc. Không có màn hình mới trong đợt này. Không thay báo cáo ngày.
4. Mở lại QR, ảnh và vật tư cho bước rà phạm vi. Chưa có căn cứ tự lưu ảnh thật, chọn hạn lưu hoặc cấp quyền kho. Giữ lựa chọn OneDrive Microsoft 365 của tổ chức thay Cloudinary.
