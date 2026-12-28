# OC-07 · Review nghiệp vụ trước triển khai

**[OC-07 · 28/12/2026](../process/oc07-gates-local.md)** · Đã chốt 14 lựa chọn A cho web local. Bảng v0.2 dưới đây giữ lịch sử. Xem [tình trạng từng mã](../process/evidence/oc07-local-queue.md) trước khi kết luận đã nghiệm thu.

> **Cập nhật v0.4 · 22/12/2026**. Đọc [quyết định web W1–W9](oc07-web-review.md) cùng [tám bản ghi theo phút](oc07-trao-doi-2026-12-22.md) trước. Bản mới chọn máy chủ ngoài, sao chép vào phần mềm cũ, lịch nghỉ và kỳ cấu hình, bổ sung hướng dẫn, đo lượt mới, mẫu loại bệnh, kỳ xuất 7 ngày và cảnh báo ngày 21. Không dùng khóa mã 7 ngày trong bản đích. Các số liệu và kết luận v0.2 bên dưới là lịch sử.

> Xem [bổ sung cho Điều phối](oc07-dispatch-review.md), [cấu hình kết hợp theo loại chính](configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính) và [Bệnh nhân BN01A–BN08A và ngoại lệ chờ chốt](oc07-patient-review.md) cho đợt review theo module. Không dùng kết luận cũ thay các điều kiện này.

**Bản 0.2 · 22/12/2026 · Mốc trước quyết định A.** Có đủ hồ sơ để rà quyết định. Chưa nghiệm thu quy trình tại cơ sở, chưa phê duyệt triển khai. Bản Windows một máy vẫn là mốc hiện hành của OC-01–06.

[112 mục có nguồn và ca kiểm](oc07-decisions.md) · [Phạm vi](../../openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md) · [Quy trình](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · [LAN](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) · [Thiết kế](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) · [5 ADR đề xuất](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr-index.md) · [Kế hoạch](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md)

## 1. Kết luận cho người duyệt

**Ưu tiên thử một lượt qua hai máy trước khi mở rộng giao diện.** Máy A chuyển khám, máy B tiếp nhận đúng lượt. Rút mạng ngay sau khi xác nhận, kết nối lại và kiểm chỉ có một kết quả. Nếu chưa chứng minh được danh tính và chống ghi trùng, mọi bước về hồ sơ, tiền và báo cáo đều có thể sai theo.

- Phòng khám vận hành qua một máy chủ tại cơ sở. Năm vị trí có thể dùng chung máy Windows nhưng đăng nhập cá nhân. Tiếp nhận xử lý lượt, Điều phối xử lý tài nguyên, Bàn khám xác nhận chuyên môn, Kỹ thuật viên ghi phần việc, Phòng hồ sơ kiểm sai lệch và tổng kết. Quản lý cấu hình riêng. Quyền và người thực hiện phải truy về đúng tài khoản và việc cụ thể.
- Đọc mục 2 để kiểm một ngày tại quầy, mục 3 để kiểm những chỗ dễ hiểu nhầm. Mục 4 chỉ ra căn cứ trong hai tệp. Mục 5 dành cho buổi đối chiếu ngắn với từng vị trí. Không cần hỏi lại 112 câu.
- **Phạm vi đã tăng.** Kế hoạch 20/12 có 100 việc và 37 tình huống. Bản này có 188 việc, 30 yêu cầu và 116 tình huống. Theo cùng giả định cũ, 282–394,8 giờ tương ứng 47–66 ngày làm việc ở 6 giờ/ngày, chưa tính chờ. 15 ngày là mốc báo cáo tiến độ. Số liệu này là dự báo từ checklist, chưa phải báo giá.
- **Ba phương án**. Giữ bản một máy rẻ nhất để tiếp tục đối chiếu, thiếu tự xác nhận ở vị trí khác. Làm đồng loạt mọi màn hình có độ phủ lớn, chi phí sửa tăng nếu thay hợp đồng LAN hoặc quyền. Đề nghị chứng minh luồng tối thiểu trên hai máy rồi hoàn thành toàn bộ gói theo phụ thuộc, vì phát hiện sai người và ghi lặp sớm nhất. Không loại phần giá, QR hay báo cáo khỏi OC-07.

## 2. Quy trình tại phòng khám

| Bước | Ai làm và thao tác thường ngày | Khi cần xử lý khác |
|---|---|---|
| Mở ca | Quầy mở ca thủ công. Giữ Đi làm/Nghỉ, Nhận khám, Nhận điều trị đến khi đổi. Điều phối sửa ngoại lệ theo năng lực. | Nghỉ cần lý do, tạo nhân viên không yêu cầu lý do. Tắt hai nhiệm vụ không đồng nghĩa nghỉ. Không giao mới khi người đó bận, tạm nghỉ hoặc chờ bàn giao. |
| Nhận người | Tiếp nhận tìm theo hồ sơ, QR hoặc nhập tay. Đối chiếu đúng người trước khi tạo. Giữ một lượt mở và một đợt mở. | Không đọc được QR vẫn tiếp nhận. Mã ngoài đến sau phải so khớp. Không dùng ảnh làm điều kiện, không tự lưu chuỗi QR. |
| Cần khám | Chọn chuyển khám một lần. Máy chủ tìm cặp bàn và bác sĩ. Bác sĩ bấm bắt đầu khi thực sự khám. | Chưa có cặp thì chờ. Có thể bàn giao đúng thẩm quyền. Khám thực xong thiếu chỉ định vẫn trả bàn và người sau đệm, bổ sung trên kết quả đó. |
| Ghi chỉ định | Bác sĩ nhập trực tiếp hoặc chuyển cho Hồ sơ nhập nháp theo sổ ký. Dùng gói chọn nhanh rồi chỉnh đúng nội dung sổ, cho bác sĩ so chênh lệch và ký. | Sửa bản chưa ký có dấu vết. Thay chỉ buổi này hoặc từ buổi này đến hết đợt. Không đổi gói chung, hồ sơ cũ hoặc tự tăng tổng. |
| Tái điều trị | Sổ ký khớp, còn hiệu lực, cùng đợt và đủ điều kiện thì Tiếp nhận đưa vào hàng một lần, đo trong khi chờ. Người có quyền xác nhận Đã đo, hai số tùy chọn. | Quên sổ hoặc khác chỉ định thì chờ bác sĩ trên chính lượt. Phiếu ngoài phải có bác sĩ được cấp riêng trực tiếp đối chiếu giấy. Chưa đủ thì chưa giữ giường. |
| Phân công | So mọi lịch khả thi với đủ năng lực, khoảng trống, đệm, máy, tải và điều kiện người bệnh. Auto chỉ gán. | Ưu tiên người chờ được bảo vệ, thời điểm bắt đầu và kết quả phục vụ. Chỉ so người phụ trách, số lần đổi và ưu tiên cấu hình ở các lịch tương đương. |
| Thực hiện | Kỹ thuật viên xác nhận việc của mình, có thể xác nhận rồi đăng xuất. Lưu thời gian thực tế và thời điểm nhập. | Ghi thay cần quyền Điều phối riêng, nguồn và lý do. Sau dừng bắt buộc duyệt, bác sĩ khác người làm thực xác nhận đúng lần rồi người được giao mới tiếp tục. |
| Kết buổi | Vệ sinh nằm trong đệm, chốt vệ sinh cuối mới tính tiến độ đủ điều kiện. Theo dõi ngày chưa điều trị từ lần thực sự bắt đầu gần nhất. | Dừng hẳn cần quyền riêng để tính hoặc bảo lưu có lý do. Chưa từng bắt đầu dùng ngày xác nhận chỉ định làm nhãn riêng. Không tự đóng đợt vì vắng. |
| Kết đợt | Bác sĩ quyết định khi hết việc mở. Điều phối được phép ghi theo giấy đã ký. Hồ sơ rà dữ liệu và đối chiếu giấy trước ghi ra viện. | Đóng sớm giữ số thực và lý do, gồm chuyển viện. Sửa sai sau ra viện đưa lại mục cần kiểm, giữ dấu mốc gốc. Hướng thao tác 17C/19A cần diễn lại. |
| Xem kết quả | Báo cáo mở bằng lượt tiếp nhận, người riêng biệt, buổi hoàn tất, năm nhóm chờ, thời gian và sử dụng giường. | Giá trị dịch vụ là báo cáo riêng của Chủ và Quản trị. Giữ Excel vận hành theo ngày. Không suy số thu, công nợ, lương hoặc hoa hồng từ giá trị thực hiện. |

**Giảm thao tác**. Tìm đúng bệnh nhân một lần, giữ mã lượt giữa các vị trí. Không tự sinh khám đầu khi quay lại. Không buộc xác nhận từng buổi đủ hồ sơ, nhập giá tại giường, chọn người được phân tiền hoặc điền lý do cho thao tác thông thường. Dùng một modal chung khi cần xác nhận, nêu rõ số việc và hệ quả. Lý do vẫn cần ở sự kiện có giải trình như nghỉ, vượt tổng, ghi thay, quyết định ngoại lệ, trả hồ sơ, đính chính và xóa ảnh. Không bỏ các yêu cầu đã chốt về gia hạn, hẹn lại hoặc ưu tiên ngoại lệ. Xem [quy tắc UI](../architecture/07-desktop-ui-review.md).

## 3. Những điểm cần đọc theo quyết định mới nhất

| Vấn đề | Cách áp dụng sau đối chiếu | Ca kiểm |
|---|---|---|
| Gộp quyền quầy | Q01 tách Tiếp nhận và Điều phối. Theo Q74, cùng người có thể làm nhiều bước nếu đủ quyền. Không cộng quyền từ vị trí không hoạt động. Giao quyền ghi theo giấy khác quyền quyết định. | POS-07-S1, POS-18-S2/S3 |
| Sổ ghi khác gói | Q06–09, 15, 63–65. Sổ dùng đối chiếu, chọn mẫu để chỉnh nháp. Hồ sơ hỗ trợ khi được chuyển. Bác sĩ xác nhận phạm vi. | POS-08, POS-10 |
| Hồ sơ mỗi lượt hay cuối đợt | Q17 và 19 ghi hướng ưu tiên. Q18, 20–25, 54–58 phân biệt sai lệch từng buổi, kết thúc y khoa và ra viện hành chính. Không ép 15 lần bấm nếu 15 buổi đủ dữ kiện. | POS-05, POS-15 |
| Hai khoảng 7 ngày | Q28–35, 47. Chu kỳ mặt bệnh tính ngày lịch từ khám thật hoặc mở lại, kể cả vắng. Thời gian trở lại thủ thuật tính đủ khoảng sau khi hoàn tất thủ thuật khác. Số ngày chưa quay lại theo Q60 là chỉ báo riêng. | POS-11, POS-16 |
| Chế độ và rà soát | Theo mặt bệnh là mặc định khách này. Theo thủ thuật dùng INT-05. Kết hợp yêu cầu cả hai. Cả ba giữ INT-06 theo lượt khi chuỗi đạt ngưỡng, không tự thay mã. Có thể bấm chung nếu có đủ quyền, lưu quyết định riêng. | POS-11-S3, POS-12 |
| Trọn buổi và người quen | Q86–88 làm rõ Q84. Không chờ người bận. Khi ngang nhau, trọn buổi gồm giám sát trước, nếu chia thì ít đổi trước, sau đó lịch sử hoặc tải. Bình–Bình–An có 1 lần đổi, An–Bình–An có 2 dù cùng 2 người. | POS-19 |
| Ba cách đếm | 6/15, đã bắt đầu, làm xong X rồi dừng Y và được bảo lưu. Còn 6/15 sau vệ sinh, tiêu 1 suất trong ngày, chỉ X góp giá trị nếu có giá. Lượt sau cần hạn ngày và điều kiện riêng. | POS-13, POS-20 |
| Công khám và gói | Q98 loại giả định công khám nằm trong gói ở Q96. Khám thật kết thúc có kết quả tính một lần kể cả còn chờ chỉ định, thuộc bác sĩ thực sự hoàn tất. | POS-20-S4, POS-21-S5 |
| A và C | Q78 đưa cả hai vào phạm vi. A chia đều người thực làm kể cả giám sát, mỗi người một phần. C theo pha chính, không dùng người chính cả buổi. Đổi chế độ từ 00 giờ ngày kế. | POS-21 |
| Hai Excel | X có 2 người, giá 80.000, Y có 1 người, giá 70.000. Tệp ngày 3 dòng. Tệp giá trị 2 dòng chi tiết, tổng 150.000. Lọc một người không chia lại. Sửa riêng giá chỉ nhắc các kỳ tiền đã xuất bị ảnh hưởng. | POS-22 |
| Tắt chức năng | Q106–109 thay ví dụ ban đầu ở Q104. Cả sáu bật cho cơ sở mới. Chặn tạo mới, giữ việc dở đúng quyền. Tắt tiền ẩn cả phân bổ, tắt phân bổ riêng vẫn còn tổng. Giữ căn cứ ngay cả khi tắt. | POS-24 |
| Tức thời và trong ngày | 2 chờ khám + 1 chờ xác minh + 2 chờ đo + 4 đủ điều kiện chờ phân + 1 đã gán chờ bắt đầu = 10 đang chờ, chỉ 4 sẵn sàng phân. 675/45 = 15 phút trung bình, chờ giường lâu nhất hiện tại 38 phút. 1.476/1.800 = 82% thời gian trong ngày, khác 7/9 giường đang điều trị. | POS-23 |

Các số trên dùng để thử bằng dữ liệu giả. Tham số 7 ngày lịch, 21 lần, 7 × 24 giờ và 42 lượt có nguồn, mốc và phiên bản riêng. Không diễn giải thành quy định bảo hiểm hoặc y khoa. Không gợi ý chuyển mã để qua kiểm tra. Khi chưa đủ căn cứ phải trả về đúng người có thẩm quyền.

## 4. Nghe và đối chiếu nguồn

Nghe theo từng đoạn liên tiếp có chồng biên một giây, từ đầu đến hết hai tệp trong `Docs/GhiAm`. Mốc dưới đây xấp xỉ. Tệp có nhạc nền, người nói chồng tiếng và gián đoạn được nhắc lúc đầu bản 2. Chỉ tóm tắt phần liên quan, không đăng lại âm thanh hoặc thông tin cá nhân. Không coi giả định trong câu hỏi của người phỏng vấn là lời xác nhận của phòng khám.

| Tệp và thời gian | Nội dung nghe được | Đối chiếu với nhật ký |
|---|---|---|
| 1 · 00:00–00:42 | Trao đổi nối các máy trên LAN và người điều phối | CR-OC07 và Q01–05. Cấu trúc dịch vụ, chứng thư, quyền cụ thể là thiết kế đề nghị |
| 1 · 00:43–02:23 | Giảm nhập tay bằng đọc căn cước, thảo luận ảnh, thiết bị và máy chủ | Q66–71 chọn QR, nhập tay, ảnh tùy chọn. Chưa kiểm máy đọc, định dạng, tốc độ hoặc chính sách ảnh. Không cam kết nhận dạng ảnh |
| 1 · 02:24–03:06 | Xem danh mục, gói, bệnh án và giới hạn có thể cấu hình | Q28–36, 47, 98. Không nghe đủ căn cứ xác định ngưỡng và công thức |
| 1 · 03:07–03:32 | Quy trình giấy tờ và phần mềm bệnh án hiện dùng | Q72–74. Có hệ thống khác chưa chứng minh định dạng tệp, API hoặc liên thông |
| 1 · 03:33–04:13,76 | Chuyển người mới qua bàn khám, màn hình điều phối, sổ mang khi trở lại | Q02–03, 06–16, 37–39, 63–65. Không đủ để tự đặt điều kiện đo, thời hạn hay quyền ký |
| 2 · 00:00–00:59 | Nhắc đoạn trước bị gián đoạn. Mới vào, đang khám, thủ thuật, hồ sơ trước ra viện | Q17–25, 54–62. Có căn cứ cần người hoàn thiện, chưa kết luận bắt bấm mỗi buổi hoặc đúng một thao tác ra viện |
| 2 · 01:00–01:52 | Người làm hồ sơ riêng, khả năng hỗ trợ bác sĩ và bàn làm việc | Q01, 06–09, 26–27. Không đủ để cấp quyền xác nhận thay bác sĩ hoặc chốt số máy |
| 2 · 01:53–02:41 | Nhân viên xác nhận phần việc, rút gọn thao tác, nhu cầu bật tắt | Q26–27, 40–46, 104–109. Danh sách sáu chức năng và quyền ngoại lệ do chủ dự án chọn |
| 2 · 02:42–03:59 | Khác biệt quy trình, máy chủ cục bộ, mạng, chi phí, ví dụ hai máy | CR-OC07, LAN-01–06. Số máy nói ở các đoạn khác nhau là giả định, chưa có kiểm kê tải thật |
| 2 · 04:00–04:40 | Nhu cầu đơn giá thủ thuật, công khám và tổng theo ngày, có nhắc doanh thu | Q75–82, 89–103, 110–112. Chưa có chứng từ thu tiền. Cách chia, giá thực, bộ KPI và tệp là quyết định thiết kế hoặc việc cần kiểm |
| 2 · 04:41–07:35,74 | Trao đổi lấy thêm thông tin, lịch làm việc và nội dung ngoài phạm vi | Không bổ sung yêu cầu ứng dụng từ trao đổi cá nhân |

**Độ chắc chắn**. Q28–53 về chu kỳ, số buổi và thẩm quyền, Q83–88 về thứ tự tối ưu, Q89–112 về công thức và thiết lập chi tiết dựa trên nhật ký chủ dự án. Phần 7 ngày được bổ sung [sau đoạn bị gián đoạn](../process/records.md#oc07-wait-7d-20261221). Hai tệp chưa chứng minh quy trình này đang chạy tại cơ sở. Đối chiếu quyết định đến từng ca tại [bảng truy vết](oc07-decisions.md).

Định danh SHA-256 của đầu vào, theo thứ tự bản 1 và 2.

- Bản 1 · 4.265.189 byte · `6B459F9B046DFC1B09C2B1013DCE82E18F4DD68A2D103627E4943AD359C0B05C`
- Bản 2 · 7.673.688 byte · `5CA2E056CB93659EFDF6C7F6C8C3F4199960FE29E48064CB1BAE747DC9066A15`

## 5. Các ca cần kiểm trước khi chốt phạm vi

Các phương án tạm thời dưới đây là khuyến nghị để review. Chỉ chặn phần phụ thuộc, không đặt lại câu hỏi đã có câu trả lời.

| Việc và chủ xác minh | Ca diễn lại và điều còn thiếu | Đề nghị và điều kiện đạt |
|---|---|---|
| G2 · Chuyên môn và Tiếp nhận · 1.4, 1.13 | Sổ ký đã đổi thủ thuật, người bệnh quên sổ hoặc cần hỏi bác sĩ sau đo. Ai kết thúc bước chờ, áp dụng đo thế nào khi khám mới hoặc phiếu ngoài lần đầu? | Giữ chờ khi chưa được xác nhận đủ điều kiện, không tự dùng thời gian hoặc ngưỡng đo. Chốt người thao tác, dữ kiện và các loại lượt áp dụng |
| G2/G3 · Bác sĩ · 1.13, 1.17 | Nguồn ngoài thiếu ngày khám đầu cho mã, mã mới trong đợt cũ hoặc đổi D giữa chu kỳ. Kiểm thêm ngày khóa trong lúc đã bắt đầu | Đề xuất yêu cầu đối chiếu nguồn còn thiếu, lưu phiên bản chu kỳ, bảo toàn việc đang làm. Chốt quy tắc hiệu lực, thời điểm ghi và nguồn có thẩm quyền trước dùng |
| G2 · Hồ sơ, bác sĩ và Điều phối · 1.3–1.5 | Đợt 6/15 chuyển viện có một sai lệch giấy, sau ra viện mới phát hiện nhập sai. Đối chiếu cả giấy và bản điện tử nếu mâu thuẫn | Diễn lại 17C/19A, danh sách trường bắt buộc, người chịu trách nhiệm, danh sách lý do ghi thay và căn cứ đủ. Không coi việc đủ trường là đã đối chiếu giấy |
| G2 · Tiếp nhận và chủ cơ sở · 1.14 | Máy đọc hỏng, hai hồ sơ trùng thông tin, ảnh đã xóa sau mốc backup. Tạo hồ sơ hệ thống nào trước? | Dùng dữ liệu giả, chốt thiết bị, quyền lưu, thời hạn và xử lý khi restore. Cần tên phần mềm, quy cách mã và mẫu Excel đã bỏ định danh trước cam kết trao đổi. Duy trì nhập tay độc lập |
| G2 · Chủ và quản trị · 1.15 | Đối soát bảng giá có hiệu lực, giờ công khám, sửa giờ qua mốc giá, hai người hòa cao nhất nhưng người kết thúc đứng thứ ba, lịch sử A thiếu thứ tự chia đồng dư | Chốt mốc công khám, xử lý kỳ bị đổi và cách phân xử. Đề xuất giữ phần chưa đủ căn cứ ở mục cần đối chiếu, không chọn tùy ý. Tách thiếu giá khỏi chưa phân bổ |
| G2/G3 · Quản lý và kỹ thuật · 1.16–1.17 | Tắt báo cáo trong lúc tạo tệp, quyền bị thu hồi, nâng cấp cơ sở chưa có cấu hình. Kiểm cách so số lần đổi với ca nhiều người cùng một thủ thuật | Đề xuất chặn giao tệp khi mất quyền, giữ dấu cần xuất. Chốt cách chuyển dữ liệu cũ, ranh giới giữa thủ thuật và biểu diễn khi không có người duy nhất. Không tự áp mặc định mới vào lịch sử |
| G1/G3 · Kỹ thuật và chủ dự án · 1.2, 1.6, 1.11 | Kiểm kê máy, số người đồng thời, chứng thư, kết nối, sao lưu và lịch vận hành | Chốt tải và ngưỡng đo trước thử. Cần hai máy độc lập để chứng minh LAN. Giữ riêng 5 đầu việc OC-06 còn mở và việc thử Cloudinary thật đang hoãn |

## 6. Tác động tới phần đã có

| Gói | Bằng chứng đọc tĩnh | Hệ quả đối với OC-07 |
|---|---|---|
| OC-01 | [Startup](../../src/backend/bootstrap/startup.ts), [Electron](../../src/desktop/isolated.ts) gắn HTTPS với loopback | Cần dịch vụ độc lập, xác minh trạm và phiên bản. Đổi địa chỉ lắng nghe đơn thuần không giải quyết vòng đời và tin cậy |
| OC-02 | [010](../../src/backend/infrastructure/database/migrations/010_resources_catalog.sql) có nhân viên, năng lực và chính sách | Tách nhận việc khỏi năng lực và trạng thái. Thêm cấu hình, công đoạn chính và giá có phiên bản |
| OC-03 | [030](../../src/backend/infrastructure/database/migrations/030_intake_diagnoses.sql) giới hạn khám đầu theo đợt và một chẩn đoán hiện hành. [Bộ kiểm](../../src/backend/domain/clinical/history.ts) tính thời gian sau thủ thuật thay thế | Duy trì nguồn chu kỳ riêng theo mã logic, quyền bác sĩ, chờ đo, đơn vị người/ngày và hồ sơ. Không đổi tham số cũ thành ngày lịch |
| OC-04 | [Bộ giải](../../src/backend/domain/scheduling/solve.ts) ưu tiên lịch sử trước cohesion. Số người phân biệt không phản ánh số lần đổi | Đổi thứ tự so lịch và kiểm cả mô phỏng, dự báo, hồi quy Q88. Giữ khóa chống trùng và kiểm tải |
| OC-05 | [040](../../src/backend/infrastructure/database/migrations/040_treatment_execution.sql) tách buổi, bước và lần thực hiện. [Vệ sinh](../../src/backend/domain/clinical/execution.ts) chốt độc lập | Kiểm nhân viên thật và phạm vi lệnh trước mọi thao tác. Không dùng người chính của buổi thay cho pha chính của thủ thuật |
| OC-06 | [Quyền](../../src/backend/domain/identity/permissions.ts) dùng tập ba vai trò cho nhiều hành động. [KPI](../../src/backend/application/use-cases/reporting/operational-kpis.ts) chưa xác định giường sẵn sàng từ khoảng hoạt động | Cấp quyền riêng, lấy trạng thái thật tại cùng mốc, bảo vệ dữ liệu nhạy cảm, thử hai loại cài đặt và phục hồi trạm. [Truy vấn Excel ngày](../../src/backend/infrastructure/repositories/clinical/reporting.ts) chọn ngày theo kết thúc, Q90 chọn giá theo giờ bắt đầu |

**Điểm dừng**. Khi G2 đã có kết luận, rà thiết kế, chủ bảng, hợp đồng và từng ADR tại G3. G4 kiểm quyền, revision tài liệu, kế hoạch thử và quay lui. Chưa chuyển sang Apply, chưa tạo bản Stitch hay mã ứng dụng. Chưa chạy thử LAN, UAT, bộ cài hoặc phục hồi cho OC-07. Trạng thái các ca là **Not Run**.
