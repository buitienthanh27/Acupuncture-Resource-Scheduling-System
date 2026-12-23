# OC-07 · Điều phối và phạm vi thiết kế web

**23/12/2026 · Chủ dự án đã chốt nghiệp vụ Điều phối.** [Cơ cấu bảy module đã chốt](../process/records.md#oc07-navigation-20261222). [Quyết định ĐP01–ĐP08](../process/records.md#oc07-dispatch-20261223) và [điều kiện chèn thủ thuật](configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính) là yêu cầu đích. Chưa duyệt thiết kế UI hoặc nghiệm thu triển khai. Các mã W15–W25 là tên tham chiếu của bản brief trước, không phải mã yêu cầu hoặc bằng chứng đã có màn hình.

## Phạm vi và cách đọc

Điều phối trả lời bốn câu hỏi trong ca. Ai có thể nhận việc ngay? Lúc nào còn đủ người, giường và máy? Tại phòng nào cần can thiệp? Nếu đổi giờ ca thì ai và lượt nào bị ảnh hưởng?

| Nơi làm việc | Việc chính | Điểm chuyển sang vị trí khác |
| --- | --- | --- |
| Bảng điều phối | Xem hàng chờ, ghép bàn, phân phòng, giao người hướng dẫn, xét phương án và xử lý vướng mắc | [Tiếp nhận](oc07-patient-review.md) xác nhận có mặt, dùng chung một lượt với Điều phối. Không yêu cầu quầy chuyển trang để đẩy vào hàng. Bác sĩ khám và ký. Hướng dẫn nhận đích danh. KTV xác nhận việc thực tế. |
| Lịch nguồn lực | Xem các khoảng theo thời gian, phát hiện xung đột, xem trước phương án dồn phần chưa chạy | Quay về đúng lượt và đề xuất, giữ bộ lọc. Không có lịch thứ hai để ghi đè dữ liệu. |
| Phòng thủ thuật | Theo dõi trực tiếp một phòng, xử lý thiếu người, sự cố, bàn giao, trả và vệ sinh giường | Cùng trạng thái giường với Bảng. Danh mục quản lý cấu hình vật lý. |
| Ca làm việc | Mở và tạm ngừng nhận, xem khả năng nhận việc, tăng ca, chuyển lượt, đối chiếu cuối ca | Nhân viên tự khai giờ. Hệ thống quản lý lịch tuần, ngày lễ và chính sách. Hồ sơ xử lý phần hành chính. |

Một tài khoản có thể kiêm nhiệm. Chỉ dùng quyền của vị trí đang chọn và quyền riêng được cấp trên đúng lượt. Không gộp quyền Tiếp nhận, Điều phối, Bác sĩ, Hướng dẫn, KTV và Hồ sơ. Chủ phòng khám và Quản trị là vai trò quản lý. Không cấp quyền mới tự động cho tài khoản cũ. Xem [POS-01/06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [ADR-0002, trạng thái Proposed](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0002-position-scope.md) và [đối chiếu BRD D01, D02, D03, D10, D11](oc07-brd-review.md).

**Nguồn đối chiếu.** [OC-07 v0.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md), [POS](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [Q01–112](oc07-decisions.md) và [W1–W9](oc07-web-review.md). Các dòng DSP và EXE dưới đây dẫn chiếu [OC-04](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md) và [OC-05](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md) cho phần chuyển tiếp. Quyền ba vai trò Windows không tự chuyển sang web. [Checklist OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) mục 1.9 còn mở.

## 1. Bảng điều phối

| Chức năng | Hành vi cần bảo toàn | Căn cứ |
| --- | --- | --- |
| 1.1 Đếm và lọc hàng | Mở tại Chờ phân giường, giữ tổng từng nhóm, số vướng và nhắc quá hạn. Năm nhóm có mặt gồm chờ khám, chờ xác minh, chờ đo, chờ phân giường, đã phân chờ bắt đầu. Mỗi lượt đúng một nhóm tại cùng mốc cập nhật. Tạm vắng riêng. “Chờ phân” vẫn có thể thiếu máy, khác số xếp ngay được. Trạng thái hướng dẫn là thông tin kèm, không cộng người lần hai. | POS-23-S2/S5, POS-28-S1 |
| 1.2 Chọn đúng lượt | Mã, tên, thời gian chờ theo đúng giai đoạn, việc kế tiếp hoặc nguyên nhân bị chặn. Thêm dữ kiện phân biệt khi trùng tên theo quyền. Khi hàng đổi thứ tự giữ đúng ID và phiên bản. Không bắt tìm lại khi chuyển giữa bảng, lịch và phòng. | POS-02-S1, POS-06-S1, LAN-04 |
| 1.3 Ghép khám | Tiếp nhận chuyển khám. Tự tìm cặp bàn sẵn sàng và bác sĩ đủ điều kiện. Điều phối can thiệp nếu cần. Thiếu người thì giữ hàng, không giữ đồng thời hai bàn cho một bác sĩ. Ghép bàn chưa tính thời gian khám. | POS-03, POS-07-S1…S4 |
| 1.4 Kiểm điều kiện | Kiểm có mặt, chỉ định, phiên bản, xác nhận đo trên lượt này, quyền duyệt và các giới hạn. Chờ đo không giữ giường hay mất mốc. Hai trị số tùy chọn. Điều phối không được xác nhận đo chỉ vì thấy lượt. Chờ bác sĩ nếu thiếu xác minh hoặc hết suất ngày. | POS-09…13, D10 |
| 1.5 Chọn phòng | Hiện giờ khả thi và tác động khi ưu tiên phòng cụ thể. Nếu phòng vừa đầy, cho chọn phòng khác đủ điều kiện hoặc đợi có ghi nhận. Chờ theo yêu cầu không giữ máy, không cho phép vượt thứ tự mặc nhiên. | POS-28-S2, DSP-16 |
| 1.6 Giao hướng dẫn | Có chỉ định hợp lệ thì Điều phối có thể giao khi còn chờ đo. Đã giao thì phải hoàn tất trước khi phân giường ở mọi chế độ. Chưa xong chỉ xem dự kiến. Không tạo việc giả khi không cần hướng dẫn. Phân biệt đã giao, đang hướng dẫn, đã xong. Chỉ người được giao nhận và hoàn tất. Tải đang làm tách khỏi việc chưa nhận. Bàn giao rút quyền người cũ. Người được giao có quyền Đo riêng có thể xử lý lượt còn thiếu xác nhận. | POS-28-S1/S3/S4, POS-09, D11 |
| 1.7 Xếp giường | Xét đồng thời các giường. Lọc trước từng pha theo giờ làm, Đi làm, nhận việc, năng lực, máy, đệm, tải trực tiếp và giám sát. Bảo vệ cơ hội bắt đầu sớm của người chờ trước, số lượt kịp và thời gian chờ. Khi ngang nhau chọn trọn buổi, ít đổi người giữa thủ thuật, rồi ưu tiên người cũ hoặc cân bằng tải theo cấu hình. Không chờ người quen đang bận. | POS-19-S1…S4, Q83–88, DSP-09/13 |
| 1.8 Chốt phân công | Gợi ý hiển thị toàn bộ N lượt có thể phân ngay. Chọn để xem, bấm “Phân N lượt” mới ghi cả nhóm. Một lượt thay đổi thì không ghi lượt nào, tính lại và duyệt lại. Không giữ chỗ tương lai. Auto chỉ gán hợp lệ, gán tay cần lý do. Đổi chế độ chung cần quyền riêng của Điều phối, khác duyệt nhóm hoặc tiếp tục sau sự cố. Không tự bắt đầu. | POS-01-S4, POS-28-S5, LAN-04-S6/S7 |
| 1.9 Chờ và cảnh báo | Giữ mốc khi tạm vắng hợp lệ rồi quay lại cùng ca. Chờ có hẹn cần lý do và mốc xét lại trong ca. Ngưỡng nhắc theo cấu hình, ban đầu 2 lần bị vượt hoặc 30 phút chờ, điều kiện nào đến trước. Thiếu máy thì được xét người sau phù hợp, lưu lý do. Không tự bỏ lượt dài để tăng số lượt. | DSP-13…16, POS-23 |
| 1.10 Dự báo | Tách tổng có mặt khỏi nhóm đưa vào dự báo. Hiện số kịp, không kịp, chưa đủ dữ kiện, nhận thêm ước tính, thời điểm và giả định gói/tỷ lệ khám đầu. Nếu chưa có giả định, dùng “Chưa ước tính”. Số 0 chỉ cảnh báo. Không tự khóa nhận. | DSP-11/12, POS-23, [quy tắc cuối ca](shift-intake-and-capacity-forecast.md) |

**Tình huống cần thử.** Có 2 chờ khám + 1 chờ xác minh + 2 chờ đo + 4 chờ phân + 1 đã phân = 10 đang chờ. Có thêm 1 tạm vắng. Đo xong cho một người đã đủ các điều kiện còn lại thì chờ phân lên 5, tổng vẫn 10. Nếu chỉ 2 người có phương án ngay thì nhãn lệnh phải ghi rõ 2. Không suy ra 5 giường sẵn sàng.

## 2. Lịch nguồn lực

| Chức năng | Hành vi cần bảo toàn | Căn cứ |
| --- | --- | --- |
| 2.1 Xem cùng lịch theo tài nguyên | Mặc định mỗi hàng một giường theo phòng, đổi sang nhân viên hoặc máy, cùng mốc giờ và cùng lượt. Phân biệt dự kiến, đã phân, thực tế, gián đoạn và đệm. Lịch giờ cá nhân không tự xác nhận Đi làm. | POS-06-S4, POS-07/19/29, DSP-07/08 |
| 2.2 Nhận diện khoảng dùng được | Cần khoảng liên tục đủ cho một phương án có thật, giao nhau giữa nguồn lực cần dùng. Ghi rõ khung giờ, giường, người, máy nếu cần, gói tham chiếu, giới hạn và trạng thái nhận. Hiện cả khe 22 phút cho gói 17 phút đã gồm đệm. Tách “Đủ gói” khỏi “Đạt mục tiêu”. 18 + 12 phút rời nhau không thành 30 phút. Đủ 30 phút không có nghĩa đủ cho mọi gói. | POS-29-S1/S4/S6 |
| 2.3 Dồn kế hoạch | Chỉ xếp lại phần chưa bắt đầu đủ điều kiện, không đổi giờ thật, sửa âm thầm phân công đã chốt hay tạo lượt giả. Tôn trọng hàng và điều kiện cứng trước mục tiêu mềm. Xem trước chênh lệch và lượt bị ảnh hưởng. Nếu không tốt hơn, giữ phương án cũ. | POS-19, POS-29-S4, DSP-13 |
| 2.4 Thủ thuật nhiều pha | [Xét loại chính, cặp pha, duyệt trên lượt](configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính). Khi được chèn, ưu tiên cùng người đủ năng lực có thể giữ giám sát trên cùng giường, tiếp đến người thứ hai hoặc tuần tự hợp lệ. Kéo cần bác sĩ trực tiếp theo cấu hình. Giường tính một lần, giữ từng lần thực hiện và đệm. | W7A, POS-19-S5, POS-25-S3…S5, POS-29-S8…S13 |
| 2.5 Phát sinh giữa lượt | Khi bác sĩ bổ sung bước cần giường chuyên dụng, chỉ tính lại phần chưa chạy. Nếu thiếu máy, hiển thị điểm nghẽn và phương án chờ. Chuyển có kiểm soát và giữ dấu vết. Không suy giường trống từ giờ kết thúc dự kiến. | POS-29-S3, EXE-07 |

**Ví dụ.** Gói cần 45 phút và thêm 2 phút đệm chưa tính trong gói. Còn đúng 45 phút thì báo thiếu ít nhất 2 phút. Nếu máy chỉ rảnh 20 phút, không hứa rằng tăng ca 2 phút là đủ.

## 3. Phòng thủ thuật

| Chức năng | Hành vi cần bảo toàn | Căn cứ |
| --- | --- | --- |
| 3.1 Xem theo phòng | Dùng chung sơ đồ của Bảng, tập trung một phòng và giữ bộ lọc, lượt khi quay lại. Tải, số sẵn sàng và tình trạng từng giường. Mỗi giường có một định danh và vị trí ổn định. Sơ đồ lấy từ Danh mục. Phân biệt sẵn sàng, đã giữ, đang dùng, đang vệ sinh và ngừng nhận. Không suy số trống từ tổng trừ số đang điều trị. | POS-06-S4, POS-23-S4, POS-28, BRD D02 |
| 3.2 Theo dõi theo giường | Biết bệnh nhân, bước, người phụ trách, máy, còn bao lâu hoặc quá hạn. Mở chi tiết để xem các pha. Người thực hiện ghi nhận phần mình. Đồng hồ chỉ nhắc. Đã tiếp xúc nhưng chưa bắt đầu cần vệ sinh, chưa tiêu suất ngày. | POS-04, POS-13-S4, EXE-02/12 |
| 3.3 Gián đoạn và bàn giao | Nghỉ đột xuất chặn việc mới. Tự thay trước tiếp xúc chỉ đúng điều kiện Auto. Đang làm thì giữ việc thực tế và bàn giao có người nhận hợp lệ, mốc, lý do. Máy tạm dừng cần đúng bác sĩ có quyền, khác người thực hiện, duyệt riêng lần dừng trước khi tiếp tục. | DSP-15, POS-04-S2/S3, POS-14-S3/S4 |
| 3.4 Dừng hẳn, vượt buổi, ghi thay | Ba quyền độc lập. Dừng chọn tính hoặc bảo lưu kèm lý do. Đã bắt đầu thì bảo lưu không hoàn suất ngày. Vượt liệu trình hiển thị dự kiến 11/10 và lý do riêng lượt, không nâng tổng duyệt. Ghi thay phải có căn cứ, người thực hiện, người nhập, giờ thực và giờ ghi. Không dùng quyền này để tự ký chỉ định. | POS-13-S3…S5, POS-14-S2/S5 |
| 3.5 Trả giường | Giữ riêng hoàn tất thủ thuật, bệnh nhân rời giường, vệ sinh và sẵn sàng trở lại. Không tự nhả vì hết giờ hoặc xác nhận đã đọc cảnh báo. Chốt vệ sinh không tự ra viện. | POS-05, POS-13-S4, EXE-03/10/12 |

## 4. Ca làm việc

| Chức năng | Hành vi cần bảo toàn | Căn cứ |
| --- | --- | --- |
| 4.1 Nhận bệnh | Mở thủ công mỗi ca theo quyền. Tạm ngừng nhận mới vẫn phục vụ hàng đã có. Phân biệt giờ ngừng nhận, giờ kết thúc ca và gia hạn nhận có thời hạn trong ca. Gia hạn cần thẩm quyền và lý do. | DSP-05/11/12, [quy tắc cuối ca](shift-intake-and-capacity-forecast.md) |
| 4.2 Nhân sự | Nhân viên tự đặt giờ của mình. Điều phối chỉnh Đi làm/Nghỉ và hai lựa chọn Nhận khám, Nhận điều trị trong năng lực được duyệt. Qua ngày giữ lựa chọn, không tự bật lại. Nhân viên mới mặc định Nghỉ. Chuyển sang Nghỉ cần lý do, giữ việc thực tế đang làm. | POS-07-S3/S4, POS-29-S4, DSP-08 |
| 4.3 Tăng ca | Điều phối thay đổi giờ kết thúc ca hiện tại, xem giờ ngừng nhận mới và người thực sự có thể làm thêm. Ghi người, thời điểm và trước/sau. Phần kéo dài cần giờ cá nhân bao phủ cả việc mới và đệm. Thiếu giờ riêng thì dừng xếp ở cuối ca gốc kể cả sau nhiều lần tăng. Không tự đổi lịch tuần, ngày nghỉ, giờ cá nhân đã khai hoặc việc đã làm. 11:40 trừ 20 phút là 11:20, chỉ là ví dụ. | POS-29-S4/S7, D01 |
| 4.4 Chuyển sang chiều | Đã khám, chưa bắt đầu điều trị và không kịp thì chuyển trọn phần điều trị. Tiếp nhận xác nhận lại có mặt, liên kết lượt gốc, kiểm sổ, chỉ định, đo và nguồn lực. Không giữ trước giường, tạo khám lần hai hoặc tự chia buổi đang chạy. | POS-29-S5, POS-13, D01 |
| 4.5 Cuối ca và cuối ngày | Lọc việc chưa có người xử lý, đã phân chưa bắt đầu, việc thật còn chạy, thiếu xác nhận, giường chờ vệ sinh. Chuyển đúng người xử lý. Phần hồ sơ do vị trí Hồ sơ hoặc bác sĩ đủ quyền thực hiện. Không tự đánh dấu xong khi hết ca. | POS-30, POS-05/15, EXE-12 |

**Quy tắc xuyên suốt.** Khi hai máy cùng thao tác, khóa đúng đối tượng và kiểm phiên bản. Thay ca, lịch, quyền hoặc người nhận phải xét lại trước ghi. Mất mạng thì che thông tin, chặn ghi. Khi có mạng, xác thực và đối chiếu trước thử lại. Không tự gửi lại nháp. Khởi động bất thường giữ công việc, Auto chờ xác nhận có quyền và kiểm lại. Xem LAN-03/04/05. Một lần xác nhận cho quyết định có hậu quả hoặc ngoại lệ, không bắt gõ lý do khi chỉ xem, lọc, nhận gợi ý bình thường hay tính thử.

## 5. Tám quyết định về Điều phối

**Đã chốt ĐP01A, ĐP02A, ĐP03A, ĐP04B, ĐP05A, ĐP06B, ĐP07A, ĐP08B.** Bảng giữ cả hai lựa chọn và phản biện để truy vết. ĐP là mã riêng của đợt này, độc lập với Q01–Q112 và mã màn hình.

| Mã | Phương án A | Phương án B | Khuyến nghị và phản biện |
| --- | --- | --- | --- |
| ĐP01 · Mở Bảng thấy ai? | Mặc định chờ phân giường. Luôn có tổng năm nhóm, số đang vướng và nhắc quá hạn. | Mặc định tất cả đang chờ, lọc khi cần xếp. | **A** giảm số dòng phải đọc khi bận. B dễ rà toàn quầy nhưng các lượt chưa đủ điều kiện chen vào danh sách thao tác. A phải cho mở nhóm vướng ngay từ số đếm. |
| ĐP02 · Ba lượt xếp được ngay, duyệt thế nào? | Xem đủ ba cặp bệnh nhân và nguồn lực, bấm “Phân 3 lượt”. Nếu một lượt đổi thì tính lại cả nhóm. | Duyệt riêng từng lượt, tính lại các lượt còn lại sau mỗi lần. | **A** ít thao tác, phù hợp lệnh hiện có. B dễ xử lý từng người nhưng tốn nhiều lần duyệt và cần hỗ trợ tính lại phía máy chủ. Chọn thẻ một bệnh nhân không bao giờ ngầm chốt cả nhóm. |
| ĐP03 · Lượt đã được giao Hướng dẫn cần xong lúc nào? | Xong hướng dẫn rồi mới phân giường. Chưa xong vẫn thấy đề xuất, không giữ chỗ. | Cho phân khi đã đủ điều kiện khác, chặn bắt đầu cho đến khi hướng dẫn xong. | **A** tránh giữ giường chờ người dẫn, có thể làm trống giường lâu nếu quên xác nhận. B cho biết đích sớm nhưng chiếm giường khi đang đón. Cả hai cho giao đích danh khi chờ đo trên lượt đủ điều kiện giao. Không bắt mọi lượt phải qua hướng dẫn. |
| ĐP04 · Ai được đổi chế độ Gợi ý và Auto? | Mọi người làm Điều phối được chủ động chuyển trong phiên có cấp quyền đổi chế độ cho cả nhóm. | Chỉ người Điều phối được cấp riêng quyền đổi chế độ. Những người khác vẫn vận hành theo quyền thường. | **B** vì đổi chế độ ảnh hưởng cả quầy. Cần có người dự phòng. A thuận tiện khi ít nhân sự nhưng dễ đổi ngoài ý định trạm khác. Không tự cấp mới cho tài khoản cũ. Sau sự cố vẫn kiểm quyền phục hồi riêng theo LAN-05. |
| ĐP05 · Trục mặc định của Lịch | Mỗi hàng một giường theo phòng, chuyển sang nhân viên hoặc máy khi cần. | Mỗi hàng một nhân viên, chuyển sang giường hoặc máy. | **A** dễ nhìn chỗ trống theo phòng. B tốt khi thiếu nhân lực. Cả hai phải chỉ rõ tài nguyên đang thiếu và kiểm lại khi thay đổi. |
| ĐP06 · Còn 22 phút dùng được cho gói 17 phút | Chỉ nhấn mạnh khoảng đạt mục tiêu 30 phút, khoảng ngắn tra cứu khi mở chi tiết. | Hiện cả khoảng ngắn có phương án phù hợp, tách nhãn “Đủ gói” và “Đạt mục tiêu”. | **B** giúp tận dụng khe ngắn. A ít nhiễu hơn nhưng dễ bỏ sót. B chỉ hiện gợi ý phù hợp, không liệt kê mọi khoảng vụn. Tất cả thời lượng ví dụ đã tính đệm. |
| ĐP07 · Mở Phòng thủ thuật | Chọn phòng để mở góc nhìn tập trung từ Bảng. Mục Phòng thủ thuật dùng lại góc nhìn này, giữ hàng và lựa chọn khi quay lại. | Trang độc lập theo phòng, tối ưu cho máy thường xuyên ở một phòng. | **A** cho quầy điều phối, ít chuyển trang và tránh lặp sơ đồ. B đáng chọn nếu có người trực cố định từng phòng. Dù theo B vẫn dùng chung nguồn dữ liệu và giới hạn quyền. |
| ĐP08 · Tăng ca khi nhân viên chưa khai giờ riêng | Người đang đi làm và chưa khai giờ riêng đi theo ca mở rộng nếu đủ các điều kiện khác. | Chỉ xếp việc mới trong phần kéo dài sau khi người đó có giờ làm bao phủ rõ ràng. | **B** tránh coi người đã về là còn trống. Tốn thêm thao tác cho người chưa khai giờ. A gần cách dự phòng hiện tại của bộ xếp điều trị. Cả hai không kéo dài giờ đã khai, không ngắt việc đang làm. |

**Truy vết kế hoạch.** Xem [tám việc bổ sung](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). ĐP01/05/06/07 cần kiểm 7.50–7.51, ĐP02/03 cần 4.45 và 5.27, ĐP04 cần 6.23, ĐP08 cần 3.10. Quy tắc theo pha đã kiểm ở [2.30](../process/evidence/oc07-overlap.md), còn kiểm xuyên suốt 8.25.

## 6. Đối chiếu khả năng hiện tại

Đọc cây làm việc trên main, HEAD 053ded3 cùng các thay đổi cục bộ. Đối chiếu tĩnh kèm [kiểm tra lại trên PostgreSQL và hai trạm thử](../process/evidence/oc07-data-flow-2026-12-23.md). Việc thử tái hiện lỗi không phải kết quả nghiệm thu.

| Đã đối chiếu | Giới hạn cần phản ánh khi duyệt |
| --- | --- |
| [Lệnh web](../../src/backend/application/contracts/clinical-flow.ts), [duyệt phương án](../../src/backend/application/use-cases/scheduling/web-plan.ts) và [cách xếp](../../src/backend/domain/scheduling/solve.ts) | ALLOCATE duyệt toàn nhóm ngay. MANUAL có bản xem trước riêng, chọn một lượt, giường và người hoặc máy theo pha, bắt buộc lý do khi ghi. Không giữ chỗ tương lai. DISPATCH_MODE đổi chế độ chung và RESUME_AUTO xác nhận tiếp tục sau sự cố. [Kiểm thử](../process/evidence/oc07-dispatch-actions.md). Xem [kiểm tra cách chọn người và số liệu tức thời](../process/evidence/oc07-operational-overview.md) cho 4.29 và 6.16. |
| [Giao hướng dẫn](../../src/backend/application/use-cases/patients/referrals.ts), [tập lượt](../../src/backend/infrastructure/repositories/clinical/referrals.ts) và [bằng chứng sáu vị trí](../process/evidence/oc07-clinical-flow-2026-12-22.md) | Đã có giao, nhận, hoàn tất, bàn giao và tính tải. WebPlan hiện kiểm hướng dẫn còn mở khi tính và khi duyệt, chặn giữ giường nếu chưa xong. Còn phải kiểm mọi chế độ, trường hợp đã giữ và phần dự kiến chưa giữ chỗ. Mục 4.39, 5.25, 6.20 chưa đóng. |
| [Ước lượng khoảng trống](../../src/backend/domain/scheduling/gaps.ts) và [bằng chứng ngoại lệ](../process/evidence/oc07-treatment-exceptions-2026-12-22.md) | Bảng giữ khoảng tốt nhất và Lịch nhận thêm danh sách khoảng khả thi trong tập đã xét, dùng một nhân viên xuyên suốt và máy cố định nếu cần. WebPlan dùng mặc định 30 phút. Không suy “không có khả năng” nếu không có kết quả. [Đã kiểm phần bổ sung và chuyển giường chuyên dụng](../process/evidence/oc07-remaining-treatment.md) ở domain và API. Chưa suy rộng sang mọi lịch đa máy hay tính đồng nhất giữa dự báo và mô phỏng. |
| [Giờ làm](../../src/backend/application/use-cases/resources/working-time.ts) và [quy tắc ca](../../src/backend/domain/resources/calendar.ts) | Có MY_HOURS và OVERTIME. Với người thiếu mốc cuối cá nhân, WebPlan dùng cuối ca khi giới hạn năng lực. Đã tái hiện API ghi phiên RESERVED vượt giờ gốc dù thiếu giờ cá nhân. Cần áp ĐP08B. INTAKE_GATE trong hợp đồng web hiện chỉ có OPEN và PAUSED. Chưa thể suy ra gia hạn nhận riêng đã dùng được trên web. |
| [Kiểm thử các vị trí](../process/evidence/oc07-web-positions-2026-12-22.md) và [tiến độ](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) | Còn phải đối chiếu bộ đếm năm nhóm và tải cùng thời điểm (2.22–2.23, 4.34, 5.22), tranh chấp nguồn lực (5.18), quyền và lỗi liên trạm. Truy vết review UX 7.5, 7.22, 7.26, 7.41–7.42, kiểm chức năng 7.28, 7.33, 7.44–7.45. Ảnh tham chiếu ngoài dự án không thay nghiệm thu. |
| [Đối chiếu pha máy 2.30](../process/evidence/oc07-overlap.md) | Đã kiểm theo nhóm bệnh chính và phiên bản, cùng người giữ tải hoặc tách người, đệm, dừng và bàn giao. Xem [kiểm trên web](../process/evidence/oc07-clinical-ui.md) cho Bàn khám, Điều phối và KTV. [Kiểm 7.51](../process/evidence/oc07-dispatch-751.md) bổ sung bác sĩ trực tiếp thực hiện, khe ngắn, tăng ca, sơ đồ giường và mười lượt. |

## 7. Tình huống cần nhìn thấy khi review bản thiết kế sau này

- **Bảng** · Hai người trùng tên, một người thiếu đo, người kia đủ điều kiện. Quầy khác đổi thứ tự khi đang duyệt. Đúng người được cập nhật, phần thay đổi được chỉ rõ. Không ghi trùng nếu mất phản hồi.
- **Lịch** · Đủ giường nhưng máy bận, hai khe rời, khe ngắn đủ gói, lịch đã thay đổi và dữ liệu chưa tính xong. Không nhầm khoảng khả thi, khả năng nhận thêm và quyền tiếp nhận.
- **Phòng** · Bản đồ có ít hoặc nhiều giường, giường gắn máy và không máy, người làm xin nghỉ trước và sau tiếp xúc, giường quá giờ, máy dừng và chờ duyệt, chuyển giường hoặc chờ vệ sinh. Vị trí giường không nhảy khi đổi trạng thái.
- **Ca** · 11:40/11:20, nhân viên đã hết giờ, tạm ngừng nhận, người đã khám chuyển chiều và người đang làm dở. Không tự mở lại nhận chỉ vì còn giường.
- **Mọi vùng** · Bảng dài, ba dòng, rỗng, mất kết nối, thiếu quyền và xung đột ở 1440×900 và 1024×768. Giữ chiều cao vùng làm việc. Nội dung phụ mở theo lựa chọn. Kiểm bàn phím, đóng lớp trên cùng, giữ nháp hợp lệ và focus đúng lượt. Chưa tạo prompt hoặc màn hình trong vòng này.
