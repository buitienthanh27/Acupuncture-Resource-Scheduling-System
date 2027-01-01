# OC-07 · Bệnh nhân tại quầy

**23/12/2026 · Chủ dự án đã chốt BN01A–BN08A.** Mục 4 ghi kết luận và truy vết. Mục 6 rà ba màn hình, mục 7 ghi BN09A–BN16A đã được xác nhận. Phần API đã kiểm được ghi riêng trong [bằng chứng tra cứu](../process/evidence/oc07-patient-directory.md). Xem [bảy module](../process/records.md#oc07-navigation-20261222), [ĐP01–ĐP08](oc07-dispatch-review.md), [112 quyết định](oc07-decisions.md), [W1–W9](oc07-web-review.md), [D01, D07, D10, D11](oc07-brd-review.md), [POS](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [LAN-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md).

## 1. Việc cần giải quyết

Quầy làm việc chính ở **Tiếp nhận**. Khi khách đến, chọn đúng người một lần, xác nhận việc có mặt và căn cứ của lần đến. Hệ thống trả lại chính lượt vừa nhận, việc tiếp theo và nơi đang chịu trách nhiệm. Quầy không cần mở Điều phối để đẩy bệnh nhân vào hàng hoặc đi chọn giường. Mở danh sách, xem lịch sử, quét QR hoặc tìm thấy một người đều chưa phải tiếp nhận.

| Màn hình | Mục đích | Ranh giới |
| --- | --- | --- |
| Tiếp nhận | Quét hoặc tìm, đối chiếu, tạo mới nếu cần, xác nhận có mặt, chuyển khám hoặc tiếp tục đợt | Không ký thay bác sĩ, không tự cấp quyền đo, không giữ tài nguyên trước |
| Danh sách bệnh nhân | Một dòng mỗi người, lọc trên máy chủ, xem lịch sử tại dòng và vào đúng lượt hôm nay | Xem dữ liệu cá nhân theo quyền. Nhập lịch sử theo nhóm có đối chiếu, không tự tạo lượt thật |
| Lượt hôm nay | Một dòng mỗi lượt, mở lại lượt đang xử lý, tìm khách tạm vắng, đã hẹn hoặc đã xong | Không nhân số bệnh nhân theo số lượt. Trạng thái lấy từ cùng lượt với Điều phối. Quản lý hồ sơ xử lý hoàn thiện, sao chép và ra viện |

Một người có nhiều liệu trình theo thời gian, tối đa một đợt mở và một lượt hoạt động. Một lượt có thể qua nhiều vị trí. Một buổi có nhiều thủ thuật, mỗi thủ thuật có thể nhiều pha. Số lần có mặt, suất ngày, buổi tính vào đợt và lần thực hiện là bốn thông tin khác nhau.

## 2. Từng thao tác và đường đi của dữ liệu

| Tình huống | Quầy thực hiện | Hệ thống phải trả lại | Căn cứ |
| --- | --- | --- | --- |
| Tìm người | Một ô tìm mã trong hoặc ngoài, tên, ngày hoặc năm sinh, điện thoại, căn cước theo quyền. Quét lỗi vẫn nhập tay | Danh sách có mã, năm sinh, số liên hệ che bớt, đợt và trạng thái lượt. Chọn người sau khi đối chiếu. Không lưu QR thô, tự gộp hoặc ghi đè | POS-02, 17, 27 |
| Khách mới | Tìm trước, nhập phần chưa có, đối chiếu người tương tự. Chỉ nhận khi có mặt và ca còn nhận | ID bền, mã hiển thị sinh chống trùng, tách mã ngoài và nguồn. Lý do không bắt buộc cho thao tác bình thường. Không tạo chỉ định từ mẫu | POS-02, 17, 18, 27 |
| Lượt đang mở | Mở đúng lượt hiện có, kể cả khi trạm khác vừa nhận | Không thêm lượt, không mất mốc hàng. Nếu đang điều trị hoặc còn chờ vệ sinh, hiển thị công việc đang diễn ra | POS-02, 06, 13, LAN-04 |
| Cần khám thực | Chuyển chờ khám. Nếu chưa có bàn hoặc người phù hợp, quầy thấy nguyên nhân | Máy chủ tự ghép bàn sẵn sàng và bác sĩ đủ năng lực, trống lịch. Điều phối có thể can thiệp. Bàn thuộc danh mục phòng và giường, không tạo bàn giả tại quầy. Bác sĩ bắt đầu khi thực sự khám | Q01–03, POS-03, 07 |
| Quay lại, sổ khớp | Xem chỉ định còn hiệu lực, loại chính, mã, thủ thuật và tiến độ. Đối chiếu sổ ký, xác nhận đúng người và đợt | Kiểm đúng phiên bản. Lượt vào hàng một lần, có thể còn chờ đo. Không khám lại mặc định, không mang phép chèn thủ thuật của lượt cũ | Q10, POS-02, 09, 25, 29 |
| Quên sổ, thay đổi hoặc phiếu ngoài | Gửi đúng yêu cầu và nguồn cho bác sĩ. Phân biệt “Chờ bác sĩ kiểm tra” với “Chờ khám” | Không có căn cứ thì chưa phân giường. Bác sĩ có quyền đối chiếu phiếu ngoài trực tiếp, không lưu ảnh phiếu. Nếu đổi thủ thuật, bác sĩ chỉnh danh sách riêng từ gói rồi ký, không sửa gói gốc | Q06–10, Q63–65, Q98, POS-08, 10 |
| Đo và hướng dẫn | Người y tế có quyền riêng tự xác nhận đã đo trên lượt, có thể không nhập hai số. Điều phối giao hướng dẫn nếu áp dụng | Tiếp nhận chỉ ghi cho lượt chờ của ca hiện hành. Hướng dẫn hoặc bác sĩ chỉ ghi trên lượt được giao. Có thể giao hướng dẫn trước khi đo. Đã giao phải xong và đã đo mới xét phân giường. Không nhân đôi hàng, không lấy số cũ | W4B, D10–11, ĐP03A, POS-09, 28 |
| Tạm vắng và chuyển chiều | Phân biệt quay lại cùng ca với đã khám nhưng phải dời cả phần chưa điều trị. Xác nhận có mặt thật khi quay lại | Cùng ca giữ mốc theo quy tắc tạm vắng. Dời sang chiều liên kết lượt mới đúng người và đợt, giữ kết quả khám, kiểm lại sổ và đo cho lượt mới. Không giữ trước giường hoặc chia việc đang làm | D01, POS-13, 29 |
| Đã điều trị trong ngày hoặc vượt buổi | Chuyển đúng người duyệt khi thiếu căn cứ cho ngày hoặc vượt tổng. Không sửa số đã duyệt | Suất ngày theo người và ngày Việt Nam, dùng khi bắt đầu thật. Bảo lưu sau bắt đầu vẫn tiêu suất. Vượt 10 hiển thị 11/10 nếu thực làm và được tính. Không dùng đổi ca hoặc mã để đặt lại | POS-11–13, 25–26 |
| Lịch sử và theo dõi | Mở tại dòng, lọc khoảng ngày. Xem từng ngày thực tế, thời gian, người làm, thủ thuật và tiến độ theo quyền | Giữ vị trí khi quay lại. Phân biệt giờ thật với giờ nhập bù. Theo dõi đợt mở cần quyền riêng, tách chưa bắt đầu khỏi gián đoạn, không tự gọi khách, gán vắng hay đóng đợt | Q60–62, POS-16, 18, 27 |
| Đính chính và ảnh | Bổ sung số căn cước lần đầu sau đối chiếu. Thay số cần quyền riêng và lý do. Không bắt chụp | [5.14A](../process/evidence/oc07-g3-values-identity.md) tắt toàn bộ quyền ảnh đợt đầu. Chỉ trong thử nghiệm giả, xem ảnh cần cả quyền ảnh và xem đủ số. Không tự cấp quyền xuất. Dữ liệu cũ được bảo toàn khi thiếu quyền. Chép trường sang phần mềm cũ khác với xác nhận đã nhập | Q66–73, W9, POS-17–18 |

## 3. Các tình huống dễ nhầm

- **Hai người cùng tên, cùng năm sinh, chung điện thoại gia đình.** Mở so sánh tại chỗ. Không chọn ngầm dòng đầu hoặc ghi đè số đã có. Chưa đủ dữ kiện thì giữ bước đối chiếu. Không mở đồng thời nhiều hồ sơ mới cho cùng một người.
- **Ca vừa ngừng nhận khi đang nhập.** Quầy phải biết rõ hồ sơ đã lưu hay chưa và có lượt hay chưa. Nếu hồ sơ đã tạo, thử lại bước nhận trên đúng ID. Nếu không rõ kết quả, tra theo khóa lệnh và quyền hiện tại trước khi gửi lại. Không gửi lại cả hai lệnh theo phỏng đoán.
- **Khách quen có sổ 3/10 nhưng thiếu xác nhận đo.** Giữ trong hàng chờ đo. Nếu còn hướng dẫn chưa xong thì hiển thị thêm việc đó, không tính thành hai lượt. Quầy khác xác nhận xong thì tính lại từ mốc cũ.
- **Sổ khác chỉ định sau khi đã xem.** Giữ nguyên lượt, chỉ rõ phần thay đổi và chuyển kiểm tra. Quầy không tự sao chép quyền chồng pha hoặc biến gói thành căn cứ chuyên môn. Mất mạng thì che dữ liệu, không ghi ngoại tuyến.
- **Khách sáng quay lại chiều sau khi đã hoàn tất điều trị.** Phân biệt với chuyển nguyên phần chưa bắt đầu. Kiểm lượt cũ đã kết thúc, hạn mức ngày và ngoại lệ đúng ngày. Cùng một người có thể có hai dòng lượt hợp lệ nhưng danh sách bệnh nhân vẫn chỉ một dòng.

## 4. Tám quyết định đã chốt

Nguồn là lựa chọn A cho cả tám câu của chủ dự án. Cột thứ ba ghi đánh đổi so với phương án B. Xem [quyết định hiện hành](../process/current.md#oc07-patients) và [các việc cần kiểm](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md).

| Mã | Quy tắc đã chốt | Đánh đổi | Kịch bản và việc kiểm |
| --- | --- | --- | --- |
| BN01A | Mở Tiếp nhận ở ô tìm hoặc quét toàn kho theo quyền, bên dưới là lượt còn việc | Quầy thấy đúng hàng đang xử lý. Tra cứu hàng loạt ở Danh sách bệnh nhân | POS-02-S4 · 7.8, 7.9 |
| BN02A | Mã hiển thị tự tăng qua năm, ví dụ BN-000123. Giữ ID và mã cũ | Mã ngắn, muốn biết năm tạo phải xem hồ sơ. Hai quầy không được cấp trùng | POS-27-S3 · 5.28 |
| BN03A | Không cần căn cước. Biết đến ngày hoặc năm thì ghi đúng mức đó, chưa rõ thì đánh dấu cần bổ sung | Giảm tắc quầy, cần đối chiếu kỹ hơn khi thiếu năm. Không tự gán 01/01 | POS-27-S4 · 3.6, 5.28 |
| BN04A | Tên, năm sinh hoặc số liên hệ tương tự thì so sánh. Quầy được xác nhận là hai người khi đủ dữ kiện | Tránh chờ quản trị khi người nhà chung số. Chưa đủ căn cứ hoặc trùng định danh duy nhất vẫn chặn | POS-27-S1, S5–S6 · 4.38, 5.28, 6.24 |
| BN05A | Khách mới có mặt dùng “Tạo và tiếp nhận”. Muốn chỉ lưu người thì dùng Danh sách bệnh nhân | Bớt một lần bấm, phải báo riêng kết quả lưu người và mở lượt nếu bị gián đoạn | POS-02-S5–S6, POS-27-S8, LAN-04-S8 · 4.46, 6.24, 7.9 |
| BN06A | Chọn “Đối chiếu sổ” từ kết quả tìm hoặc hồ sơ. Khi người bệnh có mặt và sổ đã ký khớp cùng đợt còn hiệu lực, bấm “Tiếp nhận theo sổ” trong hộp đối chiếu | Giảm nhập lại, vẫn kiểm người, đợt, phiên bản, giới hạn, đo và hướng dẫn. Sổ khác chuyển kiểm tra | POS-02-S2–S3, S7 · 4.5, 6.24, 7.10 |
| BN07A | Mở ngay tại dòng ba ngày có hoạt động gần nhất, xem thêm theo khoảng | Dễ đọc nhiều người, rà dài hơn cần mở rộng. Giữ nguyên toàn bộ lịch sử và kỳ xuất | POS-27-S2 · 4.38, 7.43 |
| BN08A | Lượt hôm nay mở ở chưa xong, có đếm và chuyển nhanh sang đã xong, đã rời hoặc cả ngày | Ưu tiên việc còn thiếu. Cuối ngày chuyển bộ lọc để đối soát. Giữ bộ lọc và vị trí khi xem chi tiết | POS-27-S7 · 7.52 |

## 5. Đối chiếu với mã nguồn

**Cập nhật 24/12/2026.** [Bằng chứng backend](../process/evidence/oc07-patient-directory.md) bổ sung tra cứu năm, ngày, đối chiếu số, mã tự cấp, phân trang theo mã và tóm tắt ngày đến. Đã có lệnh xem trước chỉ định trước khi nhận. [Bản web cục bộ](../process/evidence/oc07-web-patient-workspace.md) đã nối ba màn hình theo các quyết định đã chốt và ghi riêng các ca còn mở. Các điểm bên dưới ghi nhận tình trạng tại mốc cũ.

Đối chiếu tĩnh trên main tại e9f2b2c. [Kết quả thử trước đây](../process/evidence/oc07-clinical-flow-2026-12-22.md) và [kiểm liên kết dữ liệu](../process/evidence/oc07-data-flow-2026-12-23.md) không xác nhận giao diện BN01A–BN08A.

- [API](../../src/backend/presentation/routers/clinical-flow.ts) yêu cầu mã và tên khi tạo. [Kho bệnh nhân](../../src/backend/infrastructure/repositories/clinical/patients.ts) tìm mã trong, mã ngoài, tên chuẩn hóa và điện thoại, tối đa 50 dòng. Chưa có tìm theo ngày sinh đầy đủ, căn cước, QR hoặc phân trang toàn kho trên đường đọc này. [Kết quả trả](../../src/backend/application/use-cases/patients/patients.ts) chỉ có đuôi điện thoại.
- [Kiểm trùng](../../src/backend/domain/clinical/intake.ts) phân biệt xung đột mã với trùng tên chuẩn hóa kèm điện thoại. Thử đồng thời hai mã khác nhau, cùng tên và điện thoại trong một phiên chỉ ghi một người. Còn phải thử hai tài khoản độc lập và người nhà dùng chung số.
- [Luồng web](../../src/backend/application/use-cases/patients/visit-workflow.ts) tách CREATE_PATIENT, CHECK_IN, REUSE_ORDER và DEFER. CHECK_IN tìm lượt đang mở trước. REUSE_ORDER cần matchedBook, nguồn và phiên bản. Hiện còn từ chối chỉ định có cặp chồng hoặc phụ thuộc. Giữ đường xác minh khi không thể dùng lại. Việc gộp thao tác ở BN05/06 phải giải quyết trường hợp thành công một phần và kiểm lại quyền, không giả định hai lệnh đã cùng một giao dịch.
- Các việc mới chưa kiểm thử. Hai mốc 062 và 063 đã dùng cho phân công lượt và truy cập web. [Thiết kế](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) dự kiến bổ sung sau 064 khi duyệt thiết kế dữ liệu.

## 6. Rà soát màn hình và ngoại lệ

Đây là phân tích thao tác trước Stitch. Các gợi ý trình bày chưa phải bản giao diện được duyệt. Mỗi tình huống dùng dữ liệu giả. Câu ghi BN09–BN16 dẫn đến lựa chọn ở mục 7.

### 6.1. Tiếp nhận

**Mục tiêu** là xác nhận đúng người có mặt và biết ngay ai cần làm gì tiếp theo. Một ô tìm, một người được chọn và một thao tác chính phù hợp với tình huống. Trong phần tóm tắt hiển thị mã, tên, ngày hoặc năm sinh, liên hệ đã che, lượt mở, đợt, tiến độ và căn cứ theo quyền.

| Điểm thao tác | Tình huống và kết quả cần phân biệt |
| --- | --- |
| Tìm và quét | Lúc mở thấy lượt còn việc. Gõ mã, tên, điện thoại, ngày sinh hoặc quét. Tách đang tìm, không tìm thấy, lỗi và thiếu quyền. Chỉ gợi ý tạo sau khi đã tra cứu. Khi đổi từ khóa bỏ kết quả đến muộn của lần trước. Một kết quả vẫn cần chọn đúng người. Quét lỗi có đường nhập tay. QR mâu thuẫn xem BN10. |
| Tạo mới và so trùng | Hiển thị thông tin đã đối chiếu, mức biết ngày sinh, điện thoại và mã ngoài kèm nguồn nếu có. Cho mở lại hồ sơ nghi trùng ngay tại chỗ, không hiển thị căn cước đầy đủ ngoài quyền. Hai người chung số có thể lập riêng theo BN04A. Hai quầy nhận cùng người chỉ mở một lượt. |
| Xác nhận đến | Kiểm lượt đang hoạt động trước. Nếu đã có, mở đúng lượt đó. Nếu chưa có, bấm theo căn cứ thực tế. Quầy thấy mã người, mã lượt và bước tiếp theo. Sau thành công xem BN09. Khi ca đóng trước lưu xem BN11. Đã tạo người nhưng chưa nhận thì hiện cả hai kết quả, chỉ thử lại bước nhận khi hợp lệ. |
| Khám tại chỗ | Bệnh nhân thực sự cần khám vào Chờ khám. Máy chủ tự ghép theo POS-07. Điều phối can thiệp khi cần. Thiếu bàn, bác sĩ hoặc cấu hình thì nêu đúng phần thiếu và nơi phụ trách. Quầy có thể nhận tiếp khách khác. Chỉ bắt đầu tính giờ khi bác sĩ thực sự khám. |
| Đối chiếu sổ | Hiện đợt, tiến độ, loại chính, mã bệnh và thủ thuật theo phiên bản. Sổ ký khớp thì nhận một thao tác. Quên sổ, phiếu ngoài, đổi thủ thuật, bản hết hiệu lực hoặc vừa đổi thì chỉ ra điểm cần kiểm và chuyển xác minh, chưa giữ giường. Tiến độ 3/10 tự nó chưa chứng minh chỉ định còn hiệu lực. |
| Đo và hướng dẫn | Hiển thị riêng hai việc trên cùng lượt. Khi một người xác nhận đo, người khác đang xem cùng lượt thấy kết quả mới. Chưa đủ điều kiện không tự phân giường. Đã đo nhưng cần hỏi bác sĩ xem BN12. Không suy ra quyết định y tế từ số nhập hoặc thời gian chờ. |

**Ca thử.** Hai quầy chọn cùng P01. Quầy A đã mở L01 thì quầy B gặp mất phản hồi. Khi B kết nối lại, đối chiếu theo quyền và mở L01 nếu được phép. Không tự tạo L02 hoặc tính thêm buổi. Nếu đã mất quyền, không hiện lại dữ liệu.

### 6.2. Danh sách bệnh nhân

**Mục tiêu** là tra đúng người, bổ sung thông tin và đọc lịch sử tại dòng. Một dòng cho mỗi người, gồm mã, tên, mức biết ngày sinh, liên hệ che bớt, tiến độ đợt và tình trạng lượt hôm nay. Ưu tiên xem lượt đang mở và lịch sử. Tạo chỉ hồ sơ là thao tác riêng.

| Điểm thao tác | Tình huống và kết quả cần phân biệt |
| --- | --- |
| Tìm và phân trang | Lọc trên máy chủ trong toàn bộ phạm vi được xem. Tách kho trống, bộ lọc không khớp và lỗi tải. Xóa lọc hoặc thử lại tại chỗ. Giữ từ khóa, trang và vị trí sau khi đóng chi tiết. |
| Thông tin người bệnh | Bổ sung phần thiếu sau đối chiếu. Ghi số căn cước lần đầu khác thay số đã có. Thay số cần quyền riêng và lý do. Thiếu năm sinh xem BN13. Khi hai người sửa đồng thời, đối chiếu thay đổi trước khi lưu, không ghi đè ngầm. Ảnh tùy chọn, quyền xem, thay, xóa và xuất tách riêng. |
| Lịch sử tại dòng | Nhóm theo ngày Việt Nam, trong ngày có thể có nhiều lượt và nhiều lần thực hiện. Hiện giờ thực tế, thủ thuật, người thực hiện, nguồn và tiến độ theo quyền. Tách lần nhập bù khỏi giờ thực hiện. Chọn ngày đưa lên tóm tắt xem BN14. |
| Lượt hôm nay và nhập lịch sử | Khi có lượt thì mở đúng mã lượt. Chỉ lưu hồ sơ không tính có mặt. Nhập Excel tùy chọn, tách xem trước, xác minh và xác nhận theo quyền, chỉ ghi nhóm đã đối chiếu. Không tự sinh lượt, giữ giường hoặc xác nhận đã chép sang hệ thống cũ. |

**Ca thử.** P01 có hoạt động ngày 10, 12, 15 và 22. Ngày 22 thực hiện ba thủ thuật. Khi cả bốn ngày đủ tiêu chí, tóm tắt vẫn là 22, 15, 12. Mở rộng để xem ngày 10, đóng lại vẫn ở P01. Không phụ thuộc kỳ xuất hồ sơ.

### 6.3. Lượt hôm nay

**Mục tiêu** là tìm người còn việc, biết đang chờ ai và tiếp tục trên đúng lượt. Mỗi dòng gồm giờ đến, mã lượt, mã và tên người, trạng thái, việc còn thiếu, vị trí chịu trách nhiệm và thao tác theo quyền. Bộ lọc trên màn hình không thay đổi ưu tiên Điều phối.

| Tình huống | Hành vi và ngoại lệ |
| --- | --- |
| Chưa xong | Phân biệt chờ khám, chờ xác minh, chờ đo, hướng dẫn, chờ giường, đang thực hiện và còn việc sau điều trị. Mở đúng bước được phép. Chờ đo đồng thời chờ hướng dẫn vẫn chỉ một dòng. Chưa xong không đồng nghĩa đang có mặt chờ giường. |
| Tạm vắng và quay lại | Tạm vắng vẫn tra được, tách khỏi người có mặt. Trở lại đủ điều kiện trong cùng ca dùng đúng lượt và mốc chờ cũ, không tiếp nhận lại. Nhận nhầm người là ngoại lệ riêng ở BN15. |
| Chuyển sang chiều | Đã khám nhưng chưa bắt đầu điều trị thì giữ kết quả, liên kết lượt nguồn khi xác nhận có mặt lại. Chưa trở lại xem BN16. Không đặt trước giường, tạo lần khám giả hay dùng lại xác nhận đo buổi sáng cho lượt mới. |
| Quay lại sau khi đã điều trị | Còn lượt mở hoặc chưa chốt vệ sinh thì mở lượt cũ. Nếu đã kết thúc, kiểm hạn mức theo người và ngày, duyệt thêm đúng ngày nếu cần, kiểm sổ và đo lại cho lượt mới. Quầy không tự tăng số buổi. |
| Kết thúc và đối soát | Xem riêng đã xong, đã rời và toàn ngày. Phân biệt hẹn lại với điều trị đã thực hiện. Hoàn thiện hồ sơ và ghi nhận ra viện vẫn cần đúng quyền. Khi danh sách đổi thứ tự, giữ lựa chọn theo ID, không theo số hàng. |

**Ca thử.** P01 có hai lượt hợp lệ sáng và chiều, P02 tạm vắng. Danh sách bệnh nhân có hai người, cả ngày có ba lượt. P02 không được tính là đang có mặt chờ. Nếu P01 mới được hẹn, chưa đến chiều, chưa có lượt chiều.

### 6.4. Điều kiện kiểm tra chung

- **Màn hình rộng và hẹp.** Kiểm 1440×900, 1024×768, 390 và 320 px, phóng to 200%. Danh sách đủ chiều cao kể cả khi ít dữ liệu, không thêm dòng giả. Khi hẹp ưu tiên mã, tên, trạng thái và thao tác chính, đưa phần còn lại vào chi tiết. Không che nút bằng bàn phím ảo.
- **Bàn phím và nháp.** Enter ở ô tìm chỉ tìm hoặc chọn để đối chiếu. Hộp xác nhận chung cho hành động có rủi ro, không hỏi thêm cho thao tác bình thường đã xác nhận. Escape hoặc bấm ngoài chỉ đóng lớp trên cùng, bảo vệ nháp, trả focus, không đóng lúc đang ghi.
- **Phản hồi.** Thành công đơn giản báo ngắn một lần. Lỗi cần xử lý và kết quả một phần ở ngay nơi thao tác đến khi được giải quyết. Mất kết nối không ghi ngoại tuyến. Hết phiên hoặc mất quyền che thông tin ngay. Trước khi tiếp tục phải kiểm lại người, ca, quyền và phiên bản.

## 7. Tám quyết định tiếp theo

Chủ dự án đã chọn phương án A cho BN09–BN16. So sánh dưới đây ghi lại các phương án đã cân nhắc.

| Câu và tình huống | A | B | Đánh đổi và khuyến nghị |
| --- | --- | --- | --- |
| BN09 · Sau khi tiếp nhận thành công và quầy không còn thao tác bắt buộc | **Tự đưa con trỏ về ô tìm trống, giữ tóm tắt vừa nhận và nút mở lượt** | Giữ nguyên người vừa nhận đến khi bấm “Khách tiếp theo” | A nhanh cho quầy đông. B thuận tiện khi cùng người tiếp tục đo. Cả hai giữ màn hình xử lý khi lỗi hoặc còn bước bắt buộc. |
| BN10 · QR trùng số căn cước nhưng khác tên hoặc ngày sinh | **Người có quyền đối chiếu và đính chính tại chỗ nếu đủ chứng cứ** | Mọi sai lệch loại này chuyển người thứ hai có quyền kiểm tra | A ít chuyển tay. B giảm rủi ro tự sửa nhầm nhưng cần đủ người trực. Chưa rõ danh tính thì dừng, không lập hồ sơ thứ hai. |
| BN11 · Hết giờ nhận khi đang nhập, máy chủ chưa lưu | **Cho chuyển nháp sang Danh sách bệnh nhân để xác nhận chỉ lưu hồ sơ** | Chỉ giữ nháp trong phiên để tiếp tục khi được nhận | A tránh nhập lại khi khách hẹn hôm khác nhưng có thể tăng hồ sơ chưa đến khám. B giảm hồ sơ đơn lẻ, có thể mất nháp khi hết phiên. Cả hai không tự mở lượt. |
| BN12 · Đã đo nhưng còn phải hỏi bác sĩ, ai kết thúc bước chờ sau quyết định chuyên môn? | **Bác sĩ phụ trách trực tiếp xác nhận kết quả xử lý** | Nhân viên y tế có quyền ghi nhận riêng nhập lại quyết định đã có, lưu bác sĩ và căn cứ | A ít nhầm trách nhiệm, có thể phải chờ bác sĩ thao tác. B nhanh hơn nếu bác sĩ chỉ ký giấy nhưng cần kiểm chứng nguồn. Quyền Đo không đủ để tự cho qua. Đây là phần còn mở ở Q14, POS-09-S3. |
| BN13 · Hồ sơ chưa rõ năm sinh | **Nhắc nhẹ khi người đó quay lại, cho tiếp tục khi đủ căn cứ nhận diện** | Chỉ hiện trong bộ lọc hồ sơ cần bổ sung | A tận dụng lúc có người bệnh, dễ bị bỏ qua nếu lặp. B ít gây nhiễu, quầy có thể phải liên hệ lại. Cả hai giữ dấu thiếu dữ liệu. |
| BN14 · Loại ngày nào đưa lên tóm tắt ba ngày? | **Ngày thực sự có mặt, kể cả chỉ khám hoặc đến rồi hẹn lại, ghi rõ kết quả** | Chỉ ngày có khám hoặc thực hiện điều trị | A giải thích được lần đến gần nhất. B tập trung chuyên môn, có thể che mất lần đến chưa được phục vụ trong tóm tắt. Toàn bộ lịch sử vẫn tra được, không tính ngày chỉ sửa dữ liệu theo giờ nhập. |
| BN15 · Nhận nhầm người khi mới mở lượt, chưa có ghi nhận y tế, phân công hay giữ tài nguyên | **Người tiếp nhận có quyền sửa nhầm được đánh dấu nhận nhầm trên lượt mình vừa tạo, có lý do và lưu vết** | Chỉ người phụ trách được phân quyền mới xử lý | A sửa sớm, cần kiểm lại chưa phát sinh việc khi ghi. B kiểm soát chặt hơn, có thể kéo dài nhầm lẫn trong hàng. Đã có nghiệp vụ thì chuyển rà soát có thẩm quyền. Không xóa lịch sử, đổi chủ lượt hoặc coi là khách tự rời. |
| BN16 · Đã hẹn chuyển chiều nhưng chưa thấy khách quay lại | **Có bộ lọc “Hẹn quay lại” trên Lượt hôm nay, tham chiếu lượt sáng** | Chỉ thấy thông tin hẹn khi tìm lại người | A giúp theo dõi chủ động, cần tách số hẹn khỏi người đang chờ. B ít mục hơn, dễ bỏ sót. Cả hai chưa tạo lượt chiều khi chưa xác nhận có mặt. |
