# OC-07 · Bàn khám và Hồ sơ · Nhập nháp theo sổ

## Căn cứ

- [Bản trích 5](../../requirements/oc07-2026-12-22/5.md), 39:35–43:00 và 52:35–53:50. Giảm gõ lại, đối chiếu sổ và phân biệt nháp với phần đã làm. [Bản trích 7](../../requirements/oc07-2026-12-22/7.md), 01:15–03:30. Buổi sau đối chiếu chỉ định trước. Không coi ngày vắng là buổi đã làm.
- [Q06C, Q07A, Q08A, Q09A, Q15C](../../requirements/oc07-decisions.md) và POS-08-S1 đến S4 quy định cách chuyển, người nhận, cách so sánh và phạm vi áp dụng tại phòng khám.
- [Luật 15/2023/QH15](https://vanban.chinhphu.vn/?docid=207396&pageid=27160), Điều 69 về lập, cập nhật và bảo mật hồ sơ. [Quyết định 486/QĐ-BYT, quy trình Điện châm](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf), mục 5.1, 5.9, 6–7 về người thực hiện, đối chiếu người bệnh, chẩn đoán, chỉ định và ghi nhận. Xem [giới hạn áp dụng](../yhct-vietnam.md). Hai lựa chọn phạm vi là quy trình khách chốt. Ký trong bản thử là xác nhận nghiệp vụ nội bộ. Không xác thực chữ ký số hoặc tính hợp lệ pháp lý của sổ giấy.

## Duyệt trên web

Dùng hai phiên độc lập. Chọn đúng vị trí và lượt được giao. Bật nhập nháp trong cấu hình. Mẫu tùy chỉnh cần quyền đọc chi tiết và các quyền tương ứng bên dưới. Quản trị không được ký thay. Trong báo cáo ảnh riêng, chọn số tình huống và kích thước, bấm ảnh để xem ở cỡ gốc.

| Ảnh | Màn hình và thao tác | Kết quả cần thấy và đã kiểm |
| --- | --- | --- |
| 01 | Bác sĩ phụ trách → Bàn khám → Nhờ Hồ sơ nhập → gõ tên không dấu, chọn người → Chuyển nháp | Có quyền ký và chuyển nháp. Khi chờ phản hồi, nút ký bị khóa. Vẫn có thể tự nhập nếu chưa nhờ. |
| 02 | Hồ sơ → Hồ sơ được giao → Nhập nháp theo sổ | Đúng tài khoản có quyền nhập thấy yêu cầu. Không phát sinh nhiệm vụ rà cuối đợt. Người khác không đọc được bằng mã lượt. |
| 03 | Sổ chưa rõ → nhập mục cần hỏi | Không cho gửi lý do trống. Về nháp giữ phần đã nhập. Khi trả, bác sĩ thấy lý do. Có thể chuyển lại hoặc thu hồi. |
| 04 | Hồ sơ đối chiếu đúng sổ đã ký → bỏ Cứu, thêm Xoa bóp → Gửi bác sĩ | Giữ Điện châm, khóa tổng 10 buổi. Buộc xác nhận sau lần sửa cuối. Gửi xong mất quyền xem nháp, chưa có chỉ định để điều phối. |
| 05 | Bác sĩ → Đối chiếu theo sổ → Dùng bản nháp | Cột trước và sau hiện cả phần thêm và bỏ. Xem cả mục giữ nguyên bằng cách bỏ lọc. Bác sĩ kiểm tra nội dung trên cùng biểu mẫu. Không ký tự động. |
| 06–07 | Chỉ buổi này → xem lại và ký | Buổi đang xử lý dùng B. Buổi kế tiếp đối chiếu A đúng phiên bản nếu còn hiệu lực. Đổi phiên bản A sau đó thì không trả bản sai. |
| 08–09 | Từ buổi này đến hết đợt → xem lại và ký | Lần sau đối chiếu B. Cả hai nhánh giữ lịch sử và tổng buổi. Khi đã có A, bác sĩ phải chủ động chọn phạm vi. |

## Ràng buộc và giới hạn

- Migration `083_order_drafts.sql` thêm bảng `visit_order_drafts`. Mỗi lần ghi tạo phiên bản mới gắn đúng lượt, lần khám, tài khoản bác sĩ, người nhận và người thao tác. Chỉ cập nhật cờ bản hiện hành ở dòng trước. Nhật ký và chống gửi lặp theo giao dịch hiện hữu. Bản chỉ định giữ phiên bản nháp và tham chiếu trở lại A khi chỉ áp dụng một buổi. Không cập nhật gói dùng chung.
- Chỉ tiếp nhận yêu cầu mới khi bật cấu hình. Kiểm quyền, người nhận, trạng thái, phiên bản lượt, khám, nháp và cấu hình khi ghi. Đổi danh mục sau khi gửi phải đối chiếu lại. Chọn một buổi để thay đổi thủ thuật khi giữ chẩn đoán hiện hành. Nếu thay đổi bệnh hoặc nhóm chính, không tự khôi phục chẩn đoán cũ. Không suy ra quyền chuyên môn từ chức danh.
- Môi trường thử PostgreSQL và Chrome riêng, chỉ có dữ liệu giả. Lượt trước và trạng thái hoàn tất sau khi ký được dựng trong CSDL thử để đọc lại bằng truy vấn thật của buổi kế. Không chạy trọn một đợt điều trị hoặc ra viện trong hai kịch bản này. Trả làm rõ và thu hồi được kiểm qua API. Chrome mở form làm rõ rồi quay lại. Không có ảnh căn cước, bản quét sổ hoặc dữ liệu thật.

## Kiểm thử và hiệu năng


- `npm run lint`, `npm run typecheck`, `npm test` (466/466), `npm run test:pg` (166/166) và `npm run web:build`. Build có cảnh báo chỉ thị `use client` ở thư viện giao diện. Chưa phát hành.
- Kiểm HTTP với hai nhân viên Hồ sơ, người nhận không hợp lệ, trả sổ chưa rõ, thu hồi, gửi lại, hai lần cùng khóa, phiên bản cũ, ký thay, trình tự sáu phiên bản và thử sửa sau ký. Khi tắt hỗ trợ, lệnh còn mang cấu hình cũ bị từ chối 409 trước bước quyền. Sau khi đọc lại, danh sách đích trống và lệnh mới bị từ chối 403. Bài thử được tách để kiểm đúng cả hai mốc.
- Chạy Chrome 159 có cửa sổ bằng `node --env-file=.env scripts/oc07-clinical-smoke.mjs --headed` lần lượt với `--book-draft`, `--book-draft --course`, `--verify-order`, `--category-review --split-review` và `--workspace-readiness`. Hai kịch bản mới kiểm tìm không dấu, phím Enter, chạm, xác nhận, chống ký nhầm và bản đối chiếu buổi kế. Ba kịch bản cũ bao phủ quên sổ, xác minh, chia quyền, điều phối, huyết áp, ca ngày kế và nhật ký.
- 36 ảnh chụp thật, 9 tình huống ở 1440×900, 1024×768, 390×844 và 320×680. Kiểm chiều ngang, hộp thoại và giảm chuyển động tại 320 px. Đã giải mã 36 PNG, kiểm chuyển lựa chọn trong báo cáo và kích thước gốc. Đây là mô phỏng kích thước trên Chrome máy tính, chưa thử thiết bị cầm tay thật.
- `node --env-file=.env scripts/bench-order-drafts.mjs` sau khi build, chỉ trong schema thử tự tạo. Đo `EXPLAIN (ANALYZE, BUFFERS)` trên 50.000 phiên bản của **một lượt**, một bản hiện hành. Kết quả trả về giống nhau. Bộ đệm đã ấm, số khối đọc từ đĩa đều bằng 0.

| Phép đo | Không có hai chỉ mục bổ sung, khối trúng / ms | Có hai chỉ mục, khối trúng / ms |
| --- | --- | --- |
| Bản hiện hành | 1.565 / 12,399 | 6 / 0,096 |
| Hàng chờ | 1.566 / 13,068 | 5 / 0,158 |
| Bỏ cờ hiện hành, hoàn tác | 8 / 0,165 | 52 / 0,685 |

Mỗi chỉ mục riêng phần chiếm 16 KiB. Dữ liệu thử chỉ có một yêu cầu đang chờ nên cả hai đường đọc đều dùng `ux_current_order_draft`. Chưa kết luận mức lợi của `ix_assigned_order_draft` khi có nhiều người nhận. Truy vấn chỉ định gốc dùng các chỉ mục sẵn có, 10 khối trúng, 0,276 ms. Số đo tại máy thử có tác động ghi và tải đồng thời, không phải cam kết hiệu năng thực tế.

## Điểm cần duyệt tiếp

Kiểm độ rõ của phần thêm và bỏ, tên hai phạm vi, vị trí nút trên điện thoại. Tiếp theo là 5.15 (bản nháp, chỉ định, chu kỳ sau đổi mã) và 6.12 (chuyển khám, nhập nháp, đo và chặn đổi đích qua HTTP). Chưa đánh dấu hai mục này.
