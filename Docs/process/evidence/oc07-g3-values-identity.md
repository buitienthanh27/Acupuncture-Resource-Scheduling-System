# OC-07 · Sổ giá trị nội bộ và định danh đợt đầu

01/01/2027 · [Quyết định G3](../oc07-gates-local.md) trên nền 85ebce5. Chủ dự án chốt 1.17A và 5.14A. Dùng dữ liệu giả, PostgreSQL 18 tạm, web loopback và hai trạm thử bằng chứng thư. Không đổi cấu hình VPS hay quyền thật.

## Căn cứ và giới hạn

- [Tệp 1, 00:40–01:40](../../requirements/oc07-2026-12-22/1.md) và [tệp 6, 10:55–12:20](../../requirements/oc07-2026-12-22/6.md) phục vụ tra cứu nhanh, điền trước và đối chiếu tại quầy. POS-17-S1–S4 giữ nhập tay khi không có đầu đọc. Không tự tạo hồ sơ, ghi đè số đã xác minh hoặc suy ra đồng ý lưu ảnh từ lần quét.
- [Tệp 2, 03:55–05:05](../../requirements/oc07-2026-12-22/2.md) và [tệp 5, 17:20–20:00, 46:45–49:25](../../requirements/oc07-2026-12-22/5.md) là căn cứ nhu cầu giá dịch vụ, người tham gia và đối chiếu. W8A, Q107–108, POS-19-S3 và POS-21-S6 giữ riêng người thực hiện và người nhập. [ADR-0005](../../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0005-service-valuation.md) được chấp nhận cho giá trị nội bộ. Mốc bắt đầu thực tế xác định phiên bản giá và chính sách. Ngày hoàn thành xác định ngày báo cáo. Đổi giờ qua mốc giá phải xác nhận điều chỉnh riêng.
- Ảnh thẻ căn cước thuộc nhóm dữ liệu nhạy cảm. [Điều 4 khoản 1 điểm i Nghị định 356/2025/NĐ-CP](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/01/356-nd.signed.pdf#page=3). Tắt ảnh trong đợt đầu là lựa chọn của dự án. Bảo mật hồ sơ và giá dịch vụ có phạm vi riêng. [Điều 69 và 110 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm). Đợt kiểm này không duyệt lương, thu tiền hay thanh toán BHYT.

## 5.14A · Kiểm trước khi mở web

| Bài kiểm trên cụm thử | Kết quả |
| --- | --- |
| [Lược đồ](../../../scripts/oc07-schema-check.mjs) | Cài mới và nâng cấp 26 → 62 bảng cùng cấu trúc, 44 migration. Quay lui rồi chạy lại 096 → 097 vẫn giữ số định danh, không sinh ảnh. |
| [UAT qua HTTPS và chứng thư trạm](../../../scripts/web/check-uat.mjs) | 3/3 đạt. Web từ chối chính sách ảnh ngoài loopback. Giữ quyền cũ, chỉ cấp đọc cột ảnh nhỏ hoặc chỉ cấp ghi nhật ký ảnh đều chặn khởi động. Sau thu hồi, đọc trực tiếp hai bảng trả SQLSTATE 42501. Bốn đường dẫn ảnh trả 404 trong phiên đã đăng nhập. |
| [Web mặc định](../../../scripts/web.mjs) | Dữ liệu giả trong schema riêng bị thu hồi quyền ảnh. Tiếp nhận nhận `imageAccess=false`. UAT chỉ kiểm quyền hiệu lực, không tự sửa GRANT. [Cách áp dụng sau nâng cấp và khôi phục](../../../deploy/uat/README.md). |
| [API ảnh thử](../../../scripts/oc07-patient-images.mjs) và [Chrome](../../../scripts/oc07-identity-ui.mjs) | Chỉ cấp chính sách cho ca cô lập. Kiểm gửi đồng thời, sai người, phiên bản cũ, thu hồi, hết hạn, tệp sai, lỗi nhật ký, thay và xóa không đổi định danh. 28 ảnh kiểm ở chiều rộng 1440, 1024, 390 và 320 px. [Bằng chứng kỹ thuật trước quyết định](oc07-736-identity.md). |
| [Chrome mặc định](../../../scripts/oc07-identity-ui.mjs) | 8 ảnh bổ sung trên 1440×900, 1024×768, 390×844 và 320×680. Tại Tiếp nhận, mô phỏng đầu đọc với số đã có, kiểm thông báo trùng rồi đóng. Gõ BN-QR-01, mở hồ sơ và đối chiếu ngày sinh. Không có nút ảnh, ô tệp, canvas hoặc yêu cầu API ảnh, không đổi số đã lưu. Không tràn ngang. |

Không xóa dữ liệu khi hạ quyền. Muốn mở lại ảnh phải có quyết định riêng về mục đích, căn cứ xử lý, thời hạn, quyền, xóa và phục hồi từ bản sao. 1.14 và 8.15 còn cần đầu đọc thật và đối chiếu ở cơ sở.

## 1.17A · Đối soát và tranh chấp

- [Sổ dịch vụ](../../../scripts/oc07-service-values.mjs) kiểm chế độ C đồng hạng 10/10/2, không giao nhầm cho người kết thúc. Kiểm điều chỉnh từ 80.000 lên 90.000 chỉ sau xác nhận riêng, bảo toàn bản gốc. Trên 30.000 dòng giả, cùng tập kết quả, truy vấn theo ngày đọc 5 khối thay vì 7.503 và theo đối tượng đọc 6 thay vì 7.503 trong lần đo này.
- [Hai lần thực hiện](../../../scripts/demo/restore-values.mjs) bắt đầu 23:59 và 00:00 giờ Việt Nam. Tắt báo cáo khi ghi, kiểm khóa nguồn, giá, phiên bản, chế độ, người và phần của từng người. Ghi lặp không cộng thêm. A chia 81.001 thành 40.501 và 40.500. C ghi 92.000 cho người đủ điều kiện. Khi bật lại, tổng hai dòng là 173.001, từng người nhận 132.501 và 40.500 đồng.
- [Ghi và đọc đồng thời](../../../scripts/demo/write-load.mjs) dùng sáu phiên tách biệt. Người có quyền đọc đúng bản, người thiếu quyền chỉ nhận lỗi chuẩn 403 và mã yêu cầu. Đối chiếu báo cáo ngày, ra viện, KPI, giữ giường, số dòng và nhật ký. Lần đầu bộ thử đổi cấu hình khi vòng điều phối đã đọc phiên bản cũ. Đã chuyển bước tạo dữ liệu lên trước lúc mở web. Giữ kiểm tra xung đột khi hai lệnh phân giường thật sự chạy đồng thời.

## 8.11, 8.12, 8.22–8.25 · Đo thăm dò tại máy

Chạy `node scripts/oc07-restore-drill.mjs --writes` trước, sau đó [`--load`](../../../scripts/oc07-restore-drill.mjs) trên cụm mới, sao lưu thật trong thư mục tạm. Bản dựng web đã được dựng trước bằng `npm run web:build`. Máy Windows, Ryzen 7 8845HS, 16 luồng, RAM hệ thống báo 15 GiB, Node 24.21.0. Tách ba bài thử, không cộng số phiên hoặc suy ra tải tối đa của VPS.

| Bài thử | Số lần | p50 | p95 | Kết quả |
| --- | ---: | ---: | ---: | --- |
| HTTPS và SSE, lần đầu, sáu vị trí | 20 | 349 ms | 463 ms | Không lỗi |
| Đọc lặp | 120 | 126 ms | 147 ms | Không lỗi |
| Khi có tác vụ sao lưu | 420 | 141 ms | 190 ms | Không lỗi, RSS tiến trình Node tại lần lấy mẫu 203 MiB |
| Báo cáo giá trị trong bài ghi đồng thời | 15 | 67 ms | 150 ms | Đúng tổng, chi tiết và phân bổ |
| Truy vấn thiếu quyền | 14 | 49 ms | 85 ms | Cả 14 trả 403 đúng hợp đồng, không lộ giá |

- Thu hồi một trạm và ngắt stream trong 8 ms ở lần đo này. 19 phiên khác còn quyền. Bài tải cổng web riêng có 20 phiên. Đọc dự báo và báo cáo trong lúc sao lưu không đổi lịch, y lệnh hoặc giữ chỗ.
- Trong bài ghi, 9 vòng ghi và đọc trùng thời gian sao lưu. 40 yêu cầu tạo có gửi lại cho đúng 20 hồ sơ mới, 4 yêu cầu tiếp nhận, kể cả gửi lại, chỉ tạo 1 lượt cho cùng người bệnh. Hai trạm tranh cùng giường, một lần phân thành công, bên còn lại nhận `STALE_REVISION`. Gửi lại giữ nguyên cả hai kết quả. Chỉ có một phiên giữ giường và một bản ghi phân giường trong nhật ký.
- Kiểm lỗi thiếu chỗ, gói hỏng, chạy trùng và chạy bù. Giữ hai bản đã kiểm. Dựng lại bản sau ghi trên cụm khác, đối chiếu số dòng và dấu kiểm của cả 62 bảng. Dùng `SET ROLE` sang vai trò web của bản phục hồi và chạy lại cùng kiểm tra quyền ảnh như UAT. Hai bảng đều bị khóa. Hai giao dịch đang dở bị hủy khi tắt, dữ liệu đã xác nhận được bảo toàn. Không đưa bản thử lên vận hành.

## 8.20 · Một đợt qua ba kỳ sau khi có đơn giá

[Diễn tập ba kỳ](../../../scripts/demo/three-periods.mjs) dùng đợt giả CF7-12, 4 lượt, 7 pha và 5 lần thực hiện. Dữ liệu các lượt cũ đi qua cùng cơ chế ghi căn cứ của ứng dụng. [Đối chiếu từng mã thực hiện](../../../scripts/demo/period-values.mjs) giữa hồ sơ được giao và báo cáo từ tài khoản Chủ phòng khám. Không thêm tiền vào tệp Hồ sơ, không cộng tiền theo số pha. Mức 80.000 đồng cho Xoa bóp và 90.000 đồng cho Điện châm chỉ là dữ liệu thử.

| Kỳ theo ngày từ đầu đợt | Trước sửa | Sau sửa | Tệp |
| --- | ---: | ---: | --- |
| 01–07 | 80.000 | 160.000 | Xuất lại |
| 08–14 | 160.000 | 80.000 | Xuất lại |
| 15–21 | 170.000 | 170.000 | Giữ nguyên |
| Tổng | 410.000 | 410.000 | Giữ cả 3 bản gốc |

Giờ kết thúc từ 00:01 ngày 08 được đính chính về 23:59 ngày 07. Cùng mã thực hiện, giờ bắt đầu và giá. Gửi lại cùng lệnh chỉ ghi một đính chính. Ngày 03 vắng không có dịch vụ. Ba trường W9 cũ cần kiểm lại, trường mới chưa xác nhận. Đã kiểm lưu, đọc lại và đối chiếu tại đầu nhận giả. 8.20 và 1.20 còn mở để đối chiếu mẫu và phần mềm đích thực tế, chưa xác nhận đã chuyển dữ liệu ra ngoài.

## Hồi quy và điều kiện còn thiếu

- `npm run typecheck`, `npm run lint` và `npm test` đạt 673/673 ca trong 91 tệp. Hai bộ tích hợp web và KPI đạt 64/64 trên PostgreSQL tạm. OpenSpec strict 12/12, schema intent-driven, doctor, quy trình, kiểm phạm vi và `git diff --check` đạt.
- [5.14](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) hoàn tất theo phạm vi đã chốt. 1.17 vẫn mở. Để nghiệm thu theo 34C, chốt mẫu đối soát, số phiên, lưu lượng giờ cao điểm, tần suất đổi người và khung sao lưu tại đích. Đo thăm dò, duyệt ngưỡng rồi chạy lại độc lập. 20 phiên và 120 lượt/ngày chỉ là giả định. 120 lần đọc lặp trong bảng không phải số lượt khám.
- [42 mục mở](oc07-local-queue.md) gồm 34 mục cần kiểm hiện trường hoặc hạ tầng, 5 mục hỗn hợp và 3 cổng phát hành. Chưa chạy thiết bị thật, chưa nghiệm thu kho độc lập, không dùng số đo này để duyệt G6.
