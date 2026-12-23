# OC-07 · Bệnh nhân tại quầy

**23/12/2026 · Phân tích để chủ dự án quyết định trước Stitch.** BN01–BN08 ở mục 4 là phương án, chưa đưa thành yêu cầu bắt buộc. Xem [bảy module](../process/records.md#oc07-navigation-20261222), [ĐP01–ĐP08](oc07-dispatch-review.md), [112 quyết định](oc07-decisions.md), [W1–W9](oc07-web-review.md), [D01, D07, D10, D11](oc07-brd-review.md), [POS](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [LAN-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md).

## 1. Việc cần giải quyết

Đề xuất cho quầy làm việc chính ở **Tiếp nhận**. Khi khách đến, chọn đúng người một lần, xác nhận việc có mặt và căn cứ của lần đến. Hệ thống trả lại chính lượt vừa nhận, việc tiếp theo và nơi đang chịu trách nhiệm. Quầy không cần mở Điều phối để đẩy bệnh nhân vào hàng hoặc đi chọn giường. Mở danh sách, xem lịch sử, quét QR hoặc tìm thấy một người đều chưa phải tiếp nhận.

| Nơi làm việc đề xuất | Mục đích | Ranh giới |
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
| Cần khám thực | Chuyển chờ khám. Nếu chưa có bàn hoặc người phù hợp, quầy thấy nguyên nhân | Ghép một bàn khám và bác sĩ có thể nhận. Bàn thuộc danh mục phòng và giường, không tạo bàn giả tại quầy. Bác sĩ bắt đầu khi thực sự khám | Q01–03, POS-03, 07 |
| Quay lại, sổ khớp | Xem chỉ định còn hiệu lực, loại chính, mã, thủ thuật và tiến độ. Đối chiếu sổ ký, xác nhận đúng người và đợt | Kiểm đúng phiên bản. Lượt vào hàng một lần, có thể còn chờ đo. Không khám lại mặc định, không mang phép chèn thủ thuật của lượt cũ | Q10, POS-02, 09, 25, 29 |
| Quên sổ, thay đổi hoặc phiếu ngoài | Gửi đúng yêu cầu và nguồn cho bác sĩ. Phân biệt “Chờ bác sĩ kiểm tra” với “Chờ khám” | Không có căn cứ thì chưa phân giường. Bác sĩ có quyền đối chiếu phiếu ngoài trực tiếp, không lưu ảnh phiếu. Nếu đổi thủ thuật, bác sĩ chỉnh danh sách riêng từ gói rồi ký, không sửa gói gốc | Q06–10, Q63–65, Q98, POS-08, 10 |
| Đo và hướng dẫn | Người y tế có quyền riêng tự xác nhận đã đo trên lượt, có thể không nhập hai số. Điều phối giao hướng dẫn nếu áp dụng | Tiếp nhận chỉ ghi cho lượt chờ của ca hiện hành. Hướng dẫn hoặc bác sĩ chỉ ghi trên lượt được giao. Có thể giao hướng dẫn trước khi đo. Đã giao phải xong và đã đo mới xét phân giường. Không nhân đôi hàng, không lấy số cũ | W4B, D10–11, ĐP03A, POS-09, 28 |
| Tạm vắng và chuyển chiều | Phân biệt quay lại cùng ca với đã khám nhưng phải dời cả phần chưa điều trị. Xác nhận có mặt thật khi quay lại | Cùng ca giữ mốc theo quy tắc tạm vắng. Dời sang chiều liên kết lượt mới đúng người và đợt, giữ kết quả khám, kiểm lại sổ và đo cho lượt mới. Không giữ trước giường hoặc chia việc đang làm | D01, POS-13, 29 |
| Đã điều trị trong ngày hoặc vượt buổi | Chuyển đúng người duyệt khi thiếu căn cứ cho ngày hoặc vượt tổng. Không sửa số đã duyệt | Suất ngày theo người và ngày Việt Nam, dùng khi bắt đầu thật. Bảo lưu sau bắt đầu vẫn tiêu suất. Vượt 10 hiển thị 11/10 nếu thực làm và được tính. Không dùng đổi ca hoặc mã để đặt lại | POS-11–13, 25–26 |
| Lịch sử và theo dõi | Mở tại dòng, lọc khoảng ngày. Xem từng ngày thực tế, thời gian, người làm, thủ thuật và tiến độ theo quyền | Giữ vị trí khi quay lại. Phân biệt giờ thật với giờ nhập bù. Theo dõi đợt mở cần quyền riêng, tách chưa bắt đầu khỏi gián đoạn, không tự gọi khách, gán vắng hay đóng đợt | Q60–62, POS-16, 18, 27 |
| Đính chính và ảnh | Bổ sung số căn cước lần đầu sau đối chiếu. Thay số cần quyền riêng và lý do. Không bắt chụp | Xem ảnh cần cả quyền ảnh và xem đủ số. Không tự cấp quyền xuất. Dữ liệu cũ được bảo toàn khi thiếu quyền. Chép trường sang phần mềm cũ khác với xác nhận đã nhập | Q66–73, W9, POS-17–18 |

## 3. Các tình huống dễ nhầm

- **Hai người cùng tên, cùng năm sinh, chung điện thoại gia đình.** Mở so sánh tại chỗ. Không chọn ngầm dòng đầu hoặc ghi đè số đã có. Chưa đủ dữ kiện thì giữ bước đối chiếu. Không mở đồng thời nhiều hồ sơ mới cho cùng một người.
- **Ca vừa ngừng nhận khi đang nhập.** Quầy phải biết rõ hồ sơ đã lưu hay chưa và có lượt hay chưa. Nếu hồ sơ đã tạo, thử lại bước nhận trên đúng ID. Nếu không rõ kết quả, tra theo khóa lệnh và quyền hiện tại trước khi gửi lại. Không gửi lại cả hai lệnh theo phỏng đoán.
- **Khách quen có sổ 3/10 nhưng thiếu xác nhận đo.** Giữ trong hàng chờ đo. Nếu còn hướng dẫn chưa xong thì hiển thị thêm việc đó, không tính thành hai lượt. Quầy khác xác nhận xong thì tính lại từ mốc cũ.
- **Sổ khác chỉ định sau khi đã xem.** Giữ nguyên lượt, chỉ rõ phần thay đổi và chuyển kiểm tra. Quầy không tự sao chép quyền chồng pha hoặc biến gói thành căn cứ chuyên môn. Mất mạng thì che dữ liệu, không ghi ngoại tuyến.
- **Khách sáng quay lại chiều sau khi đã hoàn tất điều trị.** Phân biệt với chuyển nguyên phần chưa bắt đầu. Kiểm lượt cũ đã kết thúc, hạn mức ngày và ngoại lệ đúng ngày. Cùng một người có thể có hai dòng lượt hợp lệ nhưng danh sách bệnh nhân vẫn chỉ một dòng.

## 4. Tám lựa chọn cần chủ dự án chốt

| Mã | A | B | Khuyến nghị và phản biện |
| --- | --- | --- | --- |
| BN01 · Mở Tiếp nhận | Ô tìm sẵn sàng quét, bên dưới là lượt còn việc | Ô tìm trên danh sách toàn bộ bệnh nhân | **A** giảm nhầm người đang có mặt với hồ sơ cũ. B tiện tra cứu hàng loạt, trùng việc với Danh sách bệnh nhân. Cả hai vẫn tìm toàn kho. |
| BN02 · Mã hiển thị mới | Số tăng liên tục, ví dụ BN-000123 | Năm tạo và số trong năm, ví dụ BN-2026-0123 | **A** ngắn và dễ đọc qua điện thoại. B dễ nhận ra năm tiếp nhận đầu tiên nhưng dài hơn, phải quản lý đổi năm. Cả hai giữ mã cũ, kiểm trùng khi hai quầy cùng tạo, không dùng tên hay ngày sinh làm khóa. |
| BN03 · Không mang căn cước | Ghi ngày hoặc năm sinh nếu biết. Có lựa chọn rõ “Chưa rõ năm sinh” để đối chiếu bổ sung | Phải biết ít nhất năm sinh mới tạo được hồ sơ chính thức | **A** tránh bịa ngày, đổi lại cần đánh dấu hồ sơ thiếu và đối chiếu kỹ. B dễ phân biệt người trùng tên nhưng có thể làm tắc quầy. Không gán ngày 01/01 cho người chỉ biết năm. |
| BN04 · Chỉ giống tên, năm sinh hoặc chung số liên hệ | Quầy tự xác nhận hai người khác nhau sau khi so sánh đủ dữ kiện | Mọi trường hợp nghi trùng đều cần người có quyền rà soát | **A** nhanh hơn cho người thân dùng chung điện thoại. B chặt hơn nhưng tăng lượt chờ. Cả hai chặn xung đột định danh duy nhất, không cho tự gộp. |
| BN05 · Khách mới có mặt | “Tạo và tiếp nhận” là thao tác chính ở quầy. Tạo hồ sơ không nhận lượt ở Danh sách bệnh nhân | Lưu hồ sơ xong mới bấm Tiếp nhận | **A** giảm một bước và tránh bỏ sót lượt. B dễ phân biệt hai kết quả. A phải hiển thị rõ trường hợp chỉ lưu được hồ sơ, không tạo lại khi thử tiếp. |
| BN06 · Sổ khớp, còn hiệu lực | Hiện tóm tắt cạnh người đã chọn và một nút “Đã đối chiếu sổ và tiếp nhận” | Mở ngăn chi tiết, đánh dấu đã đối chiếu rồi xác nhận | **A** nhanh hơn với khách quen. B có thêm cơ hội đọc kỹ. Cả hai cần xác nhận chủ động và kiểm phiên bản. Không dùng nút nhanh khi chỉ định đổi hoặc còn chờ duyệt. |
| BN07 · Lịch sử ngay tại dòng | Ba ngày có hoạt động gần nhất và mở thêm theo khoảng | Bảy ngày có hoạt động gần nhất và mở thêm theo khoảng | **A** giữ được nhiều dòng bệnh nhân khi mở xem. B đỡ bấm nếu thường rà cả tuần. Mốc hiển thị không đổi kỳ xuất, quyền hoặc thời gian lưu. |
| BN08 · Lượt hôm nay | Mở ở lượt chưa xong, có bộ đếm chuyển nhanh sang đã xong và đã rời | Hiện tất cả theo giờ đến, lọc trạng thái khi cần | **A** dễ xử lý việc còn thiếu. B dễ đối soát cuối ngày nhưng danh sách dài và lẫn khách đã rời. Cả hai có tra cả ngày, giữ bộ lọc và vị trí. |

## 5. Khoảng cách với mã hiện tại

Đối chiếu tĩnh trên cây làm việc main tại 053ded3 cùng thay đổi cục bộ. [Kết quả thử trước đây](../process/evidence/oc07-clinical-flow-2026-12-22.md) và [kiểm liên kết dữ liệu](../process/evidence/oc07-data-flow-2026-12-23.md) không xác nhận giao diện BN01–08.

- [API](../../src/backend/presentation/routers/clinical-flow.ts) yêu cầu mã và tên khi tạo. [Kho bệnh nhân](../../src/backend/infrastructure/repositories/clinical/patients.ts) tìm mã trong, mã ngoài, tên chuẩn hóa và điện thoại, tối đa 50 dòng. Chưa có tìm theo ngày sinh đầy đủ, căn cước, QR hoặc phân trang toàn kho trên đường đọc này. [Kết quả trả](../../src/backend/application/use-cases/patients/patients.ts) chỉ có đuôi điện thoại.
- [Kiểm trùng](../../src/backend/domain/clinical/intake.ts) phân biệt xung đột mã với trùng tên chuẩn hóa kèm điện thoại. Thử đồng thời hai mã khác nhau, cùng tên và điện thoại trong một phiên chỉ ghi một người. Còn phải thử hai tài khoản độc lập và người nhà dùng chung số.
- [Luồng web](../../src/backend/application/use-cases/patients/visit-workflow.ts) tách CREATE_PATIENT, CHECK_IN, REUSE_ORDER và DEFER. CHECK_IN tìm lượt đang mở trước. REUSE_ORDER cần matchedBook, nguồn và phiên bản. Hiện còn từ chối chỉ định có cặp chồng hoặc phụ thuộc. Giữ đường xác minh khi không thể dùng lại. Việc gộp thao tác ở BN05/06 phải giải quyết trường hợp thành công một phần và kiểm lại quyền, không giả định hai lệnh đã cùng một giao dịch.
- Chưa mở thiết kế. Khi đã chốt, cần kiểm quầy đông, tra bằng bàn phím, dữ liệu rỗng và hàng nghìn hồ sơ, trùng tên, mất mạng, thu quyền, khôi phục focus và nháp hợp lệ. Giữ vùng danh sách đầy chiều cao ở cả hai cỡ màn hình, không tạo dòng giả.
