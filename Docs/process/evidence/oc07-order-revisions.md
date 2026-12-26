# OC-07 · 5.15 và 6.12 · Lịch sử chỉ định và API theo lượt

Mốc đối chiếu 26/12/2026, sau `7d99d17` trên main. Phạm vi là dữ liệu và API. Tái dùng màn hình Điều phối, Bàn khám và Hồ sơ, giữ luồng thao tác đã duyệt. Ảnh trong báo cáo riêng là Chrome chạy với dữ liệu giả.

## Căn cứ

- [Bản trích 5](../../requirements/oc07-2026-12-22/5.md) tại 17:20–20:00, 31:20–32:30, 39:35–43:00 và 52:35–53:50. Tách kỳ xuất khỏi thay đổi nhóm bệnh, giảm gõ lại, phân biệt nháp, ký sổ và đã thực hiện.
- [Bản trích 7](../../requirements/oc07-2026-12-22/7.md) tại 01:15–05:00. Đối chiếu chỉ định trước cho lần tới, ghi đo ở lượt hiện tại. [Quyết định OC-07](../../requirements/oc07-decisions.md) Q01A, Q04A, Q06C–Q09A, Q11B–Q13B, Q15C, Q30 và quy tắc web W3A, W4B, D10.
- [Luật Khám bệnh, chữa bệnh 15/2023/QH15](https://vanban.chinhphu.vn/?docid=207396&pageid=27160), Điều 69 về lập, cập nhật và bảo mật hồ sơ. [Quyết định 486/QĐ-BYT, Điện châm mục 5.1, 5.9, 6–7](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf) hướng dẫn đối chiếu người bệnh, chỉ định và người có phạm vi phù hợp. Xem [giới hạn áp dụng](../yhct-vietnam.md). Mốc rà nhóm, phân quyền nhập nháp và cho phép để trống trị số ở bước xác nhận trên web là cấu hình và quy trình phòng khám. Việc xác nhận trên web không thay hồ sơ chuyên môn, thủ tục ký số hay quy định ghi trị số nếu áp dụng tại cơ sở.

## Duyệt từng thao tác

Chọn số mục trong báo cáo ảnh, chuyển kích thước hoặc bấm ảnh lớn để xem ở cỡ gốc. Các nhánh thử dùng dữ liệu độc lập. Ví dụ Cổ và Vai gáy chỉ phục vụ kiểm thử.

| Ảnh | Màn hình, quyền và thao tác | Kết quả mong đợi và đã kiểm |
| --- | --- | --- |
| 01 | Điều phối → Chờ khám → chọn lượt → Giao khám | Khi tiếp nhận, hệ thống tự tìm cặp bác sĩ và bàn. Chỉ Điều phối có quyền mới được can thiệp. Không đủ cặp thì lượt vẫn chờ. |
| 02–03 | Bàn khám → bác sĩ được giao có quyền đo → Xác nhận đã đo | Chỉ ghi sau khi đo thật. Lưu đúng người, nhân viên và thời điểm. Không nhập trị số thì hai giá trị đều NULL. |
| 04–05 | Bàn khám → Nhờ Hồ sơ nhập → chọn đúng người → Chuyển nháp | Đúng người nhận mới có việc. Hồ sơ của người khác không thể đọc hoặc gửi bằng ID. |
| 06–07 | Hồ sơ → Sổ chưa rõ hoặc đối chiếu và Gửi bác sĩ | Chưa rõ thì cần nêu nội dung. Khi gửi, kiểm cả lượt, lần khám, người nhận, cấu hình và phiên bản. Không được ký thay. |
| 08 | Bàn khám → Đối chiếu theo sổ | Thấy cả Cứu bị bỏ và Xoa bóp được thêm. Chưa có chỉ định mới trước khi ký. |
| 09–12 | Bác sĩ chọn phạm vi rồi ký | Chỉ buổi này giữ bản A còn hiệu lực để đối chiếu lần sau. Đến hết đợt dùng bản B. Không tự chọn A sai phiên bản, không đổi tổng 10 buổi. |
| 13–14 | Điều phối → Chờ đo và chờ rà sau đo | Cả ba cách phân đều bị chặn khi chưa đủ điều kiện. Không giữ giường, không mất thứ tự gốc. Khi cần hỏi bác sĩ, riêng việc đo chưa đủ để phân. |
| 15–16 | Bàn khám → Tiếp tục nhóm Vai gáy → ghi căn cứ, lý do và ký | Mốc ngày 21 hiện cảnh báo. Giữ gốc nếu tiếp tục. Người rà, giờ, căn cứ và kết quả được ghi cùng giao dịch. |
| 17–18 | Bác sĩ có quyền → chuyển sang Cổ theo đánh giá mới → ký | Giữ lịch sử nhóm cũ. Mốc riêng theo người, đợt và nhóm chính. Không tự đổi mã hoặc thủ thuật theo ngày. |
| 19 | Bàn khám → nhóm thiếu nguồn | Hiện yêu cầu đối chiếu và không suy ra ngày gốc. |

## Kết quả 5.15

- Tái hiện POS-11-S2/S4 trên PostgreSQL. Khi bác sĩ khác cập nhật chỉ định, bộ đọc cũ so người ký gốc với người vừa sửa nên trả ngày gốc NULL. Kiểm thử thất bại trước khi sửa, đạt sau khi đọc bản sớm nhất được lưu theo đúng người, đợt và chỉ định. Loại trừ bản sao và nhập bù. Không suy đoán các phiên bản đã mất trước nâng cấp.
- [084_order_revisions.sql](../../../src/backend/infrastructure/database/migrations/084_order_revisions.sql) chạy sau 083. Lưu bản trước thay đổi cùng phiên bản, bệnh nhân, đợt, lượt, nguồn nháp, người ký, mã bệnh, đánh giá, gói và thủ thuật. Không nhân bản chuỗi sửa tích lũy. Khóa chính theo chỉ định và phiên bản. Kiểm khóa ngoại nhiều cột, chặn đổi liên kết khi sửa, bắt buộc tăng một phiên bản. Tài khoản chạy chỉ được đọc và chèn lịch sử.
- Kiểm liên kết bản đã gửi đúng lượt, lần khám và bác sĩ khi ký. Thu hồi thì không dùng bản đã thu hồi làm nguồn. Lưu phạm vi và phiên bản đối chiếu. Kiểm đổi mã qua hai lần sửa, không xóa được lịch sử bằng vai trò chạy ứng dụng, hoàn tác trả nguyên bản. Nâng từ 083 có chỉ định cũ cho kết quả đối chiếu từng dòng không đổi và lịch sử mới ban đầu rỗng.
- Dùng [bench-order-revisions.mjs](../../../scripts/bench-order-revisions.mjs) sau build trong schema thử tự hủy. EXPLAIN ANALYZE BUFFERS trên 50.000 bản, gồm một bản cần tra và 49.999 bản giả ở chỉ định khác. Trước tải 6 khối trúng, 0 đọc, 0,216 ms. Sau tải 8 khối trúng, 0 đọc, 0,185 ms. Kết quả không đổi, dùng khóa chính. Cập nhật hoàn tác 35 khối trúng, 0 đọc, 0,710 ms gồm trigger 0,587 ms. Bảng 81.977.344 byte, chỉ mục 2.056.192 byte. Đây là phép đo cục bộ trên bộ đệm ấm, không đại diện 50.000 bệnh nhân hoặc tải đồng thời thực tế.

## Kết quả 6.12

- POS-07-S1 kiểm `CHECK_IN` của Tiếp nhận với hai bệnh nhân trùng tên. Giao lại qua `POST /api/v1/visits/:id/assign-examiner` thuộc Điều phối. Đổi URL sang lượt khác bị từ chối trước ghi. Người chỉ có Tiếp nhận không được can thiệp hoặc đổi nhiệm vụ.
- POS-08-S2 chuyển, thu hồi, gửi và trả làm rõ qua `POST /api/v1/visits/:id/drafts`. Đường chung `/flow` không nhận bốn lệnh nháp nữa. Cần cập nhật web và API cùng đợt. [API frontend](../../../src/frontend/src/apis/clinical.api.ts) dùng chung client, phiên và mã chống ghi lặp. Từ chối sai đường, đổi người nhận khi phản hồi, giả căn cứ, phiên bản cũ hoặc ký thay. Gửi lại cùng khóa không tạo phiên bản mới.
- POS-09-S2 kiểm `POST /api/v1/visits/:id/measurement`. Từ chối tự truyền người đo hoặc chèn ID lượt vào nội dung. Hai trạm cùng khóa chỉ tạo một kết quả. Bác sĩ bị đổi phân công không đọc lại được biên nhận qua lệnh cũ. Không đưa số đo lên bảng điều phối.

## Bằng chứng và giới hạn

- Lint và kiểm kiến trúc, typecheck, build web, 466/466 bài unit, HTTP và frontend, 166/166 bài PostgreSQL. Chạy lại cả 42 bài trong [oc07-web-access.test.ts](../../../tests/integration/oc07-web-access.test.ts) sau khi bổ sung đối chiếu nâng cấp và chặn nguồn sai. Build có cảnh báo chỉ thị use client trong phụ thuộc giao diện.
- Chrome 159 có cửa sổ, chạy `node --env-file=.env scripts/oc07-clinical-smoke.mjs --headed` với `--book-draft`, `--book-draft --course`, `--category-review` và lần lượt thêm `--change-category`, `--unknown-category`, `--split-review`. Kiểm thêm `--workspace-readiness --touch-dispatch` và `--verify-order`. [Kiểm bố cục](../../../scripts/oc07-board-layout.mjs) chạy riêng không cửa sổ với 10 lượt, 9 giường, 7 kích thước, cả hộp thoại và focus.
- 76 PNG đã kiểm giải mã ở 1440×900, 1024×768, 390×844 và 320×680. Bản 320 kiểm giảm chuyển động. Kịch bản bác sĩ ký dùng lượt trước và trạng thái kết thúc giả lập để kiểm truy vấn buổi kế. Chưa chạy trên điện thoại thật, chưa triển khai lên máy khách hoặc kiểm khôi phục CSDL thật.
- Chủ dự án rà các ảnh 08, 15–19 để kiểm mức dễ đọc và phân biệt hai quyết định. Đề xuất tiếp tục 3.5 và 5.23 để kiểm cổng quyết định, lịch sử nhóm và liên kết mẫu theo phiên bản. Không bao gồm tính công, vật tư, QR hoặc ảnh căn cước.
