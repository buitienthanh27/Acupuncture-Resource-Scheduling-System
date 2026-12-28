# OC-07 v0.4 · Website cho một phòng khám

> **OC-07 · Hệ thống**. Mọi vị trí vào cùng trang đăng nhập. Một người có nhiều vị trí chọn ngữ cảnh được phép. Quản trị tùy chỉnh mẫu theo từng vị trí. Xem [quyết định B/A/B](../process/current.md#oc07-system).

**Bổ sung sau W1–W9.** Xem [10 xác nhận sau BRD](oc07-brd-review.md), [phạm vi thay thế](../process/records.md#oc07-brd-positions-20261222) và [bằng chứng](../process/evidence/oc07-web-positions-2026-12-22.md). D01 cập nhật ca và chuyển chiều, D10 giới hạn quyền đo, D11 giao hướng dẫn đích danh, D07 tách quyền ra viện và giới hạn hàng Hồ sơ. Tạm dừng tính công và vật tư y tế để chốt luồng chính. Giữ số thứ tự và nội dung gốc để truy vết.

**Review theo bảy module.** [Điều phối đã chốt nghiệp vụ](oc07-dispatch-review.md) · [Bệnh nhân đã chốt BN01A–BN08A, còn ngoại lệ BN09–BN16](oc07-patient-review.md). Giữ sáu vị trí. Tách quyền đổi chế độ chung khỏi duyệt nhóm tức thời. Lịch mở theo giường, dùng chung sơ đồ phòng, chỉ xếp tăng ca khi giờ cá nhân đủ và vẫn chỉ ra khoảng ngắn khả thi.

**Quyết định nghiệp vụ W1–W9 · 22/12/2026**

[8 bản trích theo phút](oc07-trao-doi-2026-12-22.md) · [112 quyết định gốc](oc07-decisions.md) · [OpenSpec](../../openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md) · [Quyết định mới](#quyết-định-w1w9)

**Điều thay đổi lớn nhất** là vòng đời của một lượt, một đợt điều trị, một kỳ hồ sơ và thời gian theo dõi một loại bệnh có thể kết thúc ở bốn ngày khác nhau. Phải giữ được một đợt đang điều trị qua nhiều lần xuất. Người vận hành có thể trả giường sau khi xử lý xong thực tế trong khi hồ sơ vẫn còn việc.

**Cách đọc**. “Tệp 5” trỏ đến [bản trích 5](oc07-2026-12-22/5.md), tương tự cho các tệp còn lại. Ý kiến khách, người giới thiệu demo và câu hỏi được tách ở bản trích. Phần dưới ghi hướng sản phẩm theo hai tin nhắn mới, sau đó nêu cách áp dụng đề nghị. Các mốc 7 và 21 là yêu cầu vận hành do chủ dự án đính chính. Chưa có văn bản hay xác nhận của hệ thống nhận để coi là quy định bảo hiểm. Các ví dụ bệnh và thủ thuật phục vụ kiểm tra phần mềm. Nội dung mẫu thực tế do cơ sở duyệt.

## 1. Kiến trúc và tùy biến

**Hạ tầng dự kiến.** [Một tên miền, một VPS, cron hằng ngày và hai phiên bản](../architecture/08-web-vps.md). Chạy lúc 00:00 giờ Việt Nam ngay cả ngày nghỉ. Giữ hai bản thành công mới nhất tại VPS và bảo toàn lịch sử bệnh nhân. Thiếu bản độc lập vẫn còn rủi ro mất cả máy.

| Nhu cầu và nguồn | Điều chỉnh đề nghị | Cách phát hiện làm sai |
|---|---|---|
| Nhiều người, cả điện thoại. Tệp 1, 2, 5 phút 25–28 và 36–38, 6 phút 5–7 | W1B chọn website trên máy chủ ngoài, truy cập từ xa theo quyền qua HTTPS. Một nguồn ghi, dữ liệu chỉ qua ứng dụng. | Mất Internet thì không xác nhận được việc mới. Quầy dùng phương án giấy dự phòng, đối chiếu khi kết nối lại. Đóng tab không dừng máy chủ. |
| Thay Excel theo dõi hằng ngày. Tệp 5 phút 22–25, 26–29, 50–54 và đính chính W9 | Xem từng người khi vào hoặc mở danh sách cuối ngày, kiểm đúng người/ngày, sao chép theo trường để dán vào phần mềm cũ. Nhân viên xác nhận sau khi đối chiếu. | Bên nhận không có chức năng nhập tệp. Sao chép chưa chứng minh đã dán hoặc lưu thành công. |
| Có bác sĩ kiêm hồ sơ. Tệp 2 phút 1–3 | Giữ sáu tùy chọn Q104–109. Thêm cách giao việc cuối đợt cho phòng riêng hoặc bác sĩ có quyền. Đổi cấu hình phải thấy số việc còn dở và người tiếp nhận. | Tắt phòng riêng khi chưa có ai nhận việc phải bị chặn. Người cũ không tự được thêm quyền. |
| Cấu hình linh hoạt | Chỉ bật/tắt các bước đã định nghĩa và có đường xử lý thay thế. Quét có nhập tay, hỗ trợ nháp có bác sĩ tự nhập, hướng dẫn có thể giao kiêm nhiệm. | Không được tắt kiểm quyền, xác nhận thực tế, chỉ định, kiểm giường, nhật ký hoặc tự động ký. |

## 2. Tiếp nhận và hồ sơ

| Nhu cầu và nguồn | Hành vi quầy | Điều cần giữ |
|---|---|---|
| Mã và tìm người. Tệp 5 phút 33–37, 6 phút 11–12, 7 phút 0–2 | Một ô tìm mã trong/ngoài, họ tên, ngày hoặc năm sinh, căn cước theo quyền, điện thoại như hiện hành. Quét QR hoặc nhập tay để tra trước khi tạo. Chọn đúng người mới điền lại. | ID nội bộ ổn định. Tên + ngày sinh dễ trùng và dễ lộ nên chỉ dùng gợi tìm. Chủ dự án chốt BN02A, mã hiển thị mới tăng qua năm, chống trùng và giữ mã cũ. Mã bên ngoài gắn nguồn. Không lưu QR thô hoặc tự gộp. |
| Hàng nghìn hồ sơ. Tệp 7 phút 3–8 | Danh sách gốc lọc tại máy chủ. Mỗi dòng có Lịch sử mở ngay các ngày gần nhất và Thực hiện cho lượt hôm nay. Mở thêm theo khoảng ngày, xem giờ thật, người, loại, chỉ định, thực làm và trạng thái hồ sơ. | Người đã xong rời hàng đang làm, vẫn tra được. Nhấn hai lần hay hai quầy cùng tiếp nhận chỉ có một lượt mở. |
| Huyết áp cho cả mới và cũ. Tệp 7 phút 4–5, W4B | Nhân viên có quyền xác nhận đã đo riêng từng lượt. Hai số tùy ghi theo Q13. | Chưa xác nhận vẫn chờ, giữ mốc. Không chép số cũ, mặc định 0 hay suy diễn bình thường. Khi cần bác sĩ vẫn chờ kết luận. |
| Khởi tạo. Tệp 9 phút 0–2 | Có thể nhập danh mục trước, chạy mới nếu không có lịch sử hoặc nhập theo nhóm đã kiểm. | Đối chiếu lượt dở, mốc theo dõi và đợt mở. Thiếu dữ liệu phải hiện chưa rõ, không mặc nhiên tính về 0. |

## 3. Khám, điều phối và thực hiện

```mermaid
flowchart TD
  A["Tìm hoặc tạo người bệnh · ghi có mặt"] --> B{"Cần khám thực tế?"}
  B -->|Có| C["Chờ bàn → khám → xác nhận chỉ định"]
  B -->|Còn hiệu lực| D["Đối chiếu sổ và chỉ định"]
  D -->|Quên sổ, khác hoặc phiếu ngoài| V["Bác sĩ xác minh đúng nguồn và quyền"]
  V -->|Cần khám| C
  V -->|Đã xác minh đủ| E
  C --> E["Đúng chỉ định và lượt, chọn phòng khi phù hợp"]
  D -->|Khớp| E
  E --> M["Xác nhận đã đo cho lượt này"]
  E --> N["Hoàn tất hướng dẫn nếu đã giao"]
  M --> F{"Đủ cả điều kiện đo, hướng dẫn và kiểm tra hiện hành?"}
  N --> F
  F -->|Chưa| X["Giữ mốc chờ, không giữ giường"]
  F -->|Đủ| G["Xếp giường, máy và người khả thi → thực hiện"]
  G --> H["Xác nhận phần thực làm → vệ sinh và trả giường"]
  H --> I["Đối chiếu ngày, xử lý thiếu sót"]
  I -->|Còn đợt| J["Lần đến sau tiếp tục cùng đợt"]
  I -->|Đã kết thúc chuyên môn| K["Hồ sơ hoặc bác sĩ có quyền hoàn thiện → người có quyền riêng ghi ra viện theo căn cứ"]
  I -.-> L["Danh sách đến kỳ xuất theo cấu hình, khởi tạo 7 ngày"]
```

- **Bác sĩ** chọn loại, xem mẫu, một mã chính và các mã kèm nếu có, chỉnh danh sách, số buổi, ghi chú và xác nhận phạm vi cho lượt này hoặc từ đây về sau. Hồ sơ chỉ nhập nháp khi có yêu cầu. Sổ thiếu hay chỉ định ngoài cần xác minh theo Q16, Q63–65. Không tạo công khám chỉ vì đối chiếu.
- **Điều phối** thấy tải từng phòng, chỗ trống và giờ có thể bắt đầu. Bấm Thực hiện có nghĩa chọn đích và vào quy trình. Bắt đầu tính thời gian và dùng suất ngày khi bắt đầu làm thật. Ưu tiên phòng theo mong muốn nếu phù hợp, chọn đợi phải hiển thị tác động. Không tạo “giường ảo” để vượt giới hạn. Tệp 5 phút 43–48, 7 phút 7–11.
- **Hướng dẫn** nhận người, xem đúng danh sách đã ký, chuyển Chờ → Đang hướng dẫn → Đã hướng dẫn. Quầy thấy số đang phụ trách của từng người. Bàn giao chuyển trách nhiệm đúng một lần. Không tự trở thành người điều trị, không lấy dấu hướng dẫn làm hoàn tất thủ thuật. Tệp 7 cuối, 8 đầu, 9 phút 4–6. Theo ĐP03A có thể giao khi chưa đo. Nếu đã giao thì chưa hoàn tất chưa được phân giường, kể cả gán tay và tự động. Không phát sinh bước giả ở lượt không áp dụng.
- **Người thực hiện** xem việc được giao trên web, xác nhận nhanh khi xong, bỏ chọn mục không thực hiện và đối chiếu phần thiếu. Một thao tác cuối chỉ xác nhận phần có căn cứ thuộc người đó. Không dựng thời gian hoặc phần việc người trước. Nếu quên, nhắc đúng người, ghi thời gian thực và thời điểm nhập bù, ghi hộ theo W6B và Q41. Tệp 5 phút 36–43, 54–59.
- **Hồ sơ** có hai hàng công việc riêng. Cuối ngày xem ai còn thiếu xác nhận, còn sai lệch hoặc đã đủ điều kiện ra viện nhưng chưa hoàn thiện. Đến kỳ xem danh sách xuất. Khách vắng, dừng sớm hoặc chuyển viện chỉ ghi sự kiện có thật, giữ đầy đủ lý do và tiến độ theo Q20–25, Q54–62.

## 4. Danh mục, thời gian và cảnh báo

### Mẫu chi tiết cho từng loại bệnh

[Cập nhật danh mục theo chủ dự án](oc07-catalog.md). Mỗi bệnh chi tiết thuộc đúng một nhóm. Không tự coi tên bệnh chi tiết là bệnh kèm hay một mã chẩn đoán.

Mỗi loại có mã nội bộ ổn định, tên, trạng thái, một mẫu hiện hành có phiên bản và ngày hiệu lực. Cơ sở tự thêm, sửa, ngừng dùng, xem lịch sử. Mẫu chứa mô tả cần bổ sung, mục ghi nhận riêng, gợi ý mã chính và mã kèm, bộ thủ thuật hoặc gói, thứ tự, số buổi dự kiến và ghi chú bác sĩ. Bác sĩ kiểm lại trước ký. Chọn mẫu không tự kết luận bệnh, sinh lượt, tạo tiền hoặc tự cho làm đồng thời. Gói chỉ chọn nhanh theo Q98. Mẫu thay đổi không ghi đè chỉ định đã ký.

| Loại ví dụ | Nhãn riêng để cơ sở duyệt cho mẫu | Dữ liệu chỉ ghi trên hồ sơ người bệnh |
|---|---|---|
| Cổ | Vùng cổ, ghi nhận vận động | Vị trí thực tế, diễn biến và ghi chú |
| Vai | Bên vai, vận động | Bên được bác sĩ xác nhận và thay đổi trong đợt |
| Gáy | Vùng gáy, vị trí kèm | Mô tả của lượt và ghi chú bác sĩ |
| Lưng | Vùng lưng, vị trí liên quan | Vùng ghi nhận thực tế và diễn biến |
| Chân | Bên chân, vùng ghi nhận | Bên được xác nhận và ghi chú |
| Tai biến | Mốc bệnh sử, bên ảnh hưởng, chức năng theo dõi | Thông tin do người có chuyên môn xác nhận |

Đây là sáu khung điền minh họa, chưa có danh mục lâm sàng được bàn giao. Cổ, vai, gáy có thể dùng chung bộ thủ thuật mà vẫn giữ định danh loại độc lập. Cần đối chiếu mẫu thật trước nhập liệu. Tệp 5 phút 31–33, 6 phút 9–11, 7 phút 1–3 và 9 phút 10–11.

### Kỳ xuất và rà soát loại bệnh

| Mốc | Tác động trong hồ sơ đích | Điều không được suy ra |
|---|---|---|
| Cuối mỗi ngày | Nhắc việc còn thiếu theo trạng thái thật | Không yêu cầu ra viện khi đợt còn mở |
| Mỗi 7 ngày | Tự lập danh sách đến hạn, kiểm thiếu, tổng hợp ngày có mặt và dịch vụ thực, cho người đủ quyền xuất và ghi nhận đối chiếu | Xuất không đổi loại, khóa mã, kết thúc đợt, ký thay hoặc chứng minh hệ thống ngoài đã nhận |
| Ngày thứ 21 của loại đang theo dõi | Hiện loại, ngày gốc, số ngày, lịch sử và yêu cầu bác sĩ đánh giá tiếp tục hoặc thay đổi theo thực tế | Không tự xoay mã, ép đổi bệnh hoặc thay thủ thuật vì mục đích thanh toán |
| Khi điều chỉnh sau xuất | Tạo phiên bản mới, đánh dấu từng kỳ bị ảnh hưởng và giữ bản cũ | Không tự sửa file đã gửi hoặc làm biến mất lần ra viện cũ |

**Ví dụ theo chế độ ngày lịch và W3A**. Ngày 01 là mốc bắt đầu Vai. Ngày 07 và 14 có kỳ đến hạn, kể cả có ngày vắng. Ngày 21 vừa có kỳ thứ ba vừa có cảnh báo riêng. Nếu còn Vai, bác sĩ ghi nhận kết quả đánh giá, giữ nguyên gốc. Nếu khám xác nhận Lưng là vấn đề chính mới, lưu mốc hiệu lực, chỉ định mới và lịch sử Vai. Thêm Lưng là bệnh kèm, xuất lại hoặc chỉ đổi kỹ thuật không làm mất mốc Vai. Không có căn cứ thì chờ xác minh. Tệp 5 phút 17–23, 31–33 và 49–50 có nhiều cách hiểu. Ưu tiên đính chính trực tiếp so với ví dụ cũ trong nhóm 4.

### Xếp lịch khả thi

1. Đọc ca, nghỉ, lễ, thời điểm nhận, thời lượng từng pha, năng lực, giường thích hợp, máy cố định hoặc di động, người chuyển và khoảng đệm cấu hình. Kiểm trần kỹ thuật áp dụng cho chỉ định theo đơn vị đã duyệt. Không cộng vệ sinh lần hai.
2. Giữ công việc thực, các ràng buộc hàng chờ, lịch trống trước lịch sử. So số phục vụ, thời gian chờ, khả năng một người xuyên suốt rồi ít bàn giao và người từng phục vụ theo Q83–88. Dồn phần kế hoạch khả thi về đầu **từng buổi**, hiển thị người bị ảnh hưởng và thời gian còn đủ. Không dịch giờ thực, kéo qua nghỉ trưa hoặc tự đẩy người chưa đến vào hàng.
3. Nêu thời gian bắt đầu, kết thúc, phòng, tài nguyên thiếu và ca nào có thể lấp. Ví dụ 45 phút trống không đủ nếu kỹ thuật cần 45 phút cộng 2 phút đệm. Kiểm lại trước khi ghi, giữ việc đang chạy khi thay người hoặc máy.
4. Tệp 6 phút 1–5 nêu chuyển sang giường chuyên dụng ở pha cuối. Tệp 9 phút 6–11 nêu hai pha có thể chồng. Mặc định tuần tự. Nếu W7 cho phép, chỉ tối ưu ở pha và cặp đã được duyệt, đúng chỉ định, đủ giám sát và không trùng tài nguyên độc quyền. Thời gian chiếm giường tính theo hợp khoảng. Mỗi lần thực hiện giữ thời lượng và người riêng. Bổ sung sau khi đã bắt đầu cần phiên bản mới và tính lại phần còn lại. Bổ sung của chủ dự án sau đối chiếu ghi âm áp dụng [quy tắc theo loại chính](configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính). Không nhân đôi giường, số buổi hay giả định hai người bắt buộc.

## 5. Phân quyền và báo cáo

| Người dùng | Công việc chính | Giới hạn |
|---|---|---|
| Lễ tân | Tìm, tiếp nhận, theo dõi có mặt | Không xác nhận chuyên môn bằng quyền tiếp nhận |
| Điều phối | Xem tải, phân phòng, quản lý hàng chờ | Tách khỏi tiếp nhận theo Q01, có thể kiêm nhiệm |
| Bác sĩ | Khám, chỉ định, đánh giá loại và thay đổi có căn cứ | Kiêm hồ sơ khi được cấp quyền |
| Hướng dẫn | Đón, theo dõi danh sách được giao | Chỉ ghi thay khi được cấp quyền riêng và có căn cứ, không tự hưởng công |
| Kỹ thuật viên | Bắt đầu, cập nhật và hoàn tất phần mình làm | Không xác nhận phần người khác |
| Hồ sơ | Kiểm, trả sai lệch, lập kỳ, hoàn thiện và ra viện đúng quyền | Không tự sửa kết quả, ký chỉ định hoặc xem tiền |
| Chủ và quản trị | Tài khoản, cấu hình, đơn giá và báo cáo giá trị | Chỉ Chủ giữ quyền phục hồi Owner và khóa sao lưu. Mọi quyền nghiệp vụ cấp tường minh |

**Báo cáo ngày** gồm người thực đến, chưa quay lại hoặc vắng có căn cứ, lượt tiếp nhận, chờ, thời gian chờ, công suất giường, tải hướng dẫn, kỹ thuật đã làm theo người, hồ sơ tồn theo loại. Một kỹ thuật nhiều người vẫn là một lần thực hiện khi tính tổng. Không cộng số đang hướng dẫn vào số đang chờ lần nữa. Có thể mở đến chi tiết theo quyền.

**Giá trị dịch vụ** dùng đơn giá phiên bản và thời điểm thực. Tách khám, thủ thuật, máy, thiếu giá, phân bổ và đính chính. Khi máy đã trong giá thủ thuật thì phần máy cộng thêm bằng 0. Tệp 2 phút 4 và 5 phút 17–22 chưa xác lập lúc nào tính công khám lặp hay máy riêng. Chỉ gọi là thực thu khi có nguồn tiền đã thu và hoàn trả đối chiếu được. Giữ báo cáo vận hành, Excel giá trị và kỳ hồ sơ ba đầu ra riêng.

## Đối chiếu 112 quyết định với thay đổi mới

| Quyết định | Giữ, thay đổi hoặc cần xác minh | Yêu cầu đích |
|---|---|---|
| Q01–10, Q15–16, Q63–65 | Giữ kiêm nhiệm có quyền và bác sĩ xác nhận. Bổ sung mẫu, một bệnh chính và nhiều bệnh kèm. | POS-01–03, 07–08, 10, 25 |
| Q11–14, Q26–27 | Mở rộng yêu cầu đo cho cả lượt mới. Đổi thiết bị làm việc sang trình duyệt được phép. | LAN-01–03, POS-09, 14 |
| Q17–25, Q54–62 | Bổ sung kỳ xuất và người thay phòng riêng. Giữ tách kết thúc đợt, hoàn thiện, ra viện, sửa sai. Q17, Q19 vẫn cần đối chiếu tại cơ sở. | POS-05, 15–16, 26, 30 |
| Q28–36, Q47–52 | Thay khóa mã định kỳ bằng cảnh báo loại cho khách này. Q30 giữ nguyên. Q36 còn một mã **chính**. Q47 giữ ba chế độ cấu hình, đổi ý nghĩa nhánh loại. Tách rà chuỗi mã và quyết định chuyên môn. | POS-11–12, 25–26 |
| Q37–46, Q53 | Giữ một suất ngày thông thường, ngoại lệ riêng, không cộng suất vì có nhiều thủ thuật. | POS-13–14 |
| Q66–74 | Giữ QR, nhập tay, quyền dữ liệu và lịch sử. Bổ sung tra nhiều trường và sao chép sang phần mềm cũ theo W9. | POS-17–18, 26–27 |
| Q75–82, Q89–103 | Bảo toàn nguyên tắc phân bổ và giá. Cần chốt khoản máy và khám lặp. Không tự tính công cho hướng dẫn. | POS-20–22, 31 |
| Q83–88 | Duy trì thứ tự ưu tiên, thêm tải theo phòng, khoảng trống và chồng pha có điều kiện. | POS-19, 28–29 |
| Q104–112 | Giữ sáu lựa chọn và chỉ số. Thêm cách phân trách nhiệm, việc tồn, tải hướng dẫn và giá theo nguồn. | POS-23–24, 28, 30–31 |

Quy tắc 21 lần thủ thuật, chờ 7 × 24 giờ sau thay thế thuộc chế độ thủ thuật cũ. Rà chuỗi mã chính theo ngưỡng riêng khởi tạo 42 vẫn độc lập. Không kích hoạt chế độ thủ thuật cho khách này vì đọc thấy con số 21. Tài liệu bản một máy giữ đúng mốc trước thay đổi.

## Quyết định W1–W9

Chủ dự án đã trả lời cho bản website. Các nội dung triển khai chi tiết và kiểm thử thực địa vẫn cần bằng chứng riêng.

| Mã | Quyết định | Ảnh hưởng | Trường hợp phải kiểm |
|---|---|---|---|
| W1B | Máy chủ ngoài, truy cập từ xa | Web HTTPS, không truy cập trực tiếp CSDL. Mã LAN giữ cho truy vết. | Hai mạng khác nhau, mất Internet, hết phiên, thu hồi thiết bị. |
| W2 | Cấu hình cách tính kỳ, có trang lịch ngày lễ và ngày nghỉ | Chọn ngày lịch hoặc ngày thực điều trị. [1.19A](../process/oc07-gates-local.md) khởi tạo 7 ngày lịch, giữ cấu hình cũ khi nâng cấp. Lịch quản lý mở cửa và kế hoạch. | Nghỉ xen kẽ, điều trị thật ngày nghỉ, thay cấu hình khi còn kỳ mở, kỳ lẻ. |
| W3A | Ngày lịch thứ 21 kể từ xác nhận loại chính | Ngày xác nhận là ngày 1, tính cả lễ, vắng và ngày nghỉ. | Thay kỳ xuất hoặc sửa lịch không dịch cảnh báo. |
| W4B | Xác nhận đã đo bắt buộc, hai số tùy chọn | Áp dụng cho cả mới và cũ. | Có số mà chưa xác nhận vẫn chờ. |
| W5A | Cho bác sĩ có quyền thay phòng riêng | Giữ công việc dở và trách nhiệm cuối đợt. | Tắt phòng riêng khi chưa có người nhận. |
| W6B | Cấp riêng quyền cho Hướng dẫn xác nhận hộ có căn cứ | Mở rộng Q40. Giữ Q41, phân biệt người nhập, người làm thật và giờ. | Thiếu quyền hoặc căn cứ, xác nhận trùng với kỹ thuật viên. |
| W7A | Tuần tự mặc định. Chỉ chồng khi loại chính cho phép đúng cặp, chính sách phù hợp và bác sĩ duyệt trên lượt | Ưu tiên một người đủ điều kiện giám sát khi kiêm nhiệm cùng giường, kế đến người thứ hai hoặc tuần tự hợp lệ. Kéo cần bác sĩ trực tiếp theo cấu hình. | Chặn hai việc trực tiếp trùng người, không dùng quyền từ loại kèm. |
| W8A | Tính từng lần khám thật, chỉ cộng máy khi có giá riêng ngoài thủ thuật | Giữ giá và phiên bản theo thời điểm thực. | Không tính công từ đối chiếu giấy, không cộng trùng giá máy. |
| W9 | ClinicFlow thay Excel làm nguồn nhập tay vào phần mềm cũ | Sao chép từng trường theo người/ngày, theo dõi việc còn thiếu cuối ngày. | Từ chối clipboard, sai phiên bản và sửa sau đối chiếu. |

### Lịch nghỉ và kỳ hồ sơ

Đề nghị quản lý cấu hình lịch làm hằng tuần và ngoại lệ theo ngày như nghỉ lễ hoặc mở bù. Trước lưu hiển thị các ca bị tác động. Không âm thầm xóa giờ làm thật, chuyển lịch qua buổi khác hay đóng một lượt đang chạy. Khi sửa kỳ, lưu phiên bản từ kỳ kế tiếp để tái hiện được báo cáo cũ.

Ví dụ đầu đợt ngày 01, nghỉ ngày 03, bệnh nhân đến các ngày 01, 02, 04–08. Kỳ 7 ngày lịch đến hạn ngày 07. Kỳ 7 ngày điều trị đến hạn ngày 08, nhiều buổi cùng ngày tính một ngày. Cả hai đều chỉ liệt kê dịch vụ có thật. Ngày nghỉ vẫn thuộc bộ đếm 21 ngày lịch. Hai cách đếm này xuất phát từ W2. Nếu cơ sở muốn thêm cách đếm ngày làm việc dù người bệnh không đến thì cần quy tắc riêng.

### Nhập vào hệ thống cũ

Từ lượt đang xử lý hoặc danh sách cuối ngày, chọn đúng hồ sơ và ngày → xem trường đã đối chiếu → sao chép từng trường → dán và kiểm tại phần mềm cũ → người có quyền đánh dấu đã nhập. Cho phép thao tác chọn và sao chép thủ công khi trình duyệt từ chối clipboard. Đối chiếu bước này độc lập với xuất kỳ 7 ngày và ra viện. Nếu dữ liệu nguồn thay đổi, nhắc kiểm lại đúng ngày và trường ảnh hưởng. Không ghi nội dung clipboard vào nhật ký, không đánh dấu đã nhập chỉ vì bấm chép. Chưa biết chính xác thứ tự và định dạng trường ở phần mềm đích. Cần mẫu đã ẩn danh trước khi khẳng định khớp.

## Thứ tự chứng minh sau khi duyệt

1. Dùng dữ liệu giả cho ba đường xuyên suốt. Người mới có tên trùng, người cũ có sổ còn hiệu lực và đợt có ngày vắng qua mốc 7, 14, 21. So từng sự kiện nguồn, đầu ra và quyền.
2. Thử hai trình duyệt khác máy cùng nhận việc, mất Internet ngay sau ghi, quay lại trang cũ, đổi tài khoản, tắt phòng riêng khi còn việc, phục hồi với phiên cũ và tải lại tệp sau sửa. Đo trễ, tìm kiếm trên hàng nghìn hồ sơ, số thao tác và thời gian tiếp nhận trước/sau. Mốc 1–2 phút là lời kể, chưa phải số đo.
3. Kiểm lịch sáng và chiều có khoảng ngắn, máy bận, người quen bận, chuyển giường chuyên dụng, pha song song, quên bấm và đính chính sau xuất. Đối chiếu giá trị tổng với chi tiết và quyền xem.
4. Đối chiếu với đại diện từng vị trí và phần mềm nhận. Chưa có mẫu thật, số máy, tải, nội dung y khoa được duyệt hoặc bằng chứng thử trên web. G2–G4, review UX, triển khai và UAT còn chờ. Không suy lịch phát hành từ kế hoạch cũ.
