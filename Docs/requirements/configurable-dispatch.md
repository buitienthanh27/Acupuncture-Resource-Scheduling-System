# ClinicFlow · Cấu hình và điều phối tại phòng khám

> **OC-07 · đề xuất 22/12/2026**. [Q04–05, Q47, Q83–88 và Q104–109](oc07-decisions.md) mở rộng cấu hình theo phiên bản. Lọc lịch từng pha kể cả đệm và tải trước. Khi bằng nhau về quyền ưu tiên, giờ bắt đầu, số lượt kịp và thời gian chờ, xét trọn buổi rồi ít lần đổi giữa thủ thuật, sau đó mới xét người từng phục vụ hoặc tải. Cùng hai người vẫn có thể có số lần đổi khác nhau. Kiểm cả phương án tự động, gợi ý và mô phỏng theo POS-19. Tắt mô phỏng không tắt dự báo. POS-28–29 tách tải hướng dẫn, dồn kế hoạch trong buổi và kiểm chồng pha chỉ khi được duyệt.

**17/12/2026 · Đã chốt quy tắc nghiệp vụ [90A–96A](../process/records.md#arch-review-q90-q96-20261217) và [97A–102A](../process/records.md#arch-review-q97-q102-20261217) và [103A–107A, 108B](../process/records.md#arch-review-q103-q108-20261217).** Các ví dụ dùng dữ liệu giả. Thiết kế cần kiểm chứng khi triển khai.

## 1. Những gì phòng khám tự thay đổi được

Số giường, số nhân viên, tên thủ thuật và các con số ban đầu chỉ là dữ liệu. Người có quyền thay đổi trong ClinicFlow, xem ảnh hưởng trước khi lưu, không cần sửa mã nguồn, chạy SQL hoặc cài lại. Tài khoản thông thường chỉ có các quyền đã được cấp.

| Cần thay đổi | Cách điều chỉnh | Hiệu lực |
|---|---|---|
| Giường, bàn khám, máy cố định hoặc lưu động | Owner/Admin thêm, gắn máy đúng loại, tạm ngừng, ngừng dùng hoặc mở lại khi còn phù hợp | Thêm nguồn lực hợp lệ thì tính lại. Ngừng nhận việc mới ngay khi giảm, giữ lịch sử và phần còn dùng |
| Nhân viên | Quản lý hồ sơ, đi làm/nghỉ, tạm nghỉ. Chuyên môn duyệt kỹ năng, kỳ hiệu lực và trần giám sát theo người | Không tự giao thêm cho người bận hoặc chờ nghỉ. Giữ việc tới khi kết thúc hoặc bàn giao thật |
| Thủ thuật | Khai báo thứ tự bước, thời lượng, loại máy, yêu cầu kỹ năng, giám sát, bước kết thúc và quy tắc chuyển giao | Chuyên môn duyệt phiên bản. Thêm thủ thuật không cần bổ sung nhánh theo tên hay mã |
| Gói và liệu trình | Chọn các thủ thuật, thứ tự, phạm vi được đổi, số buổi gợi ý. Chuyên môn có thể xác nhận tổng riêng | Lưu tổng riêng và phiên bản khi duyệt. Thay gói không làm đổi tổng đã xác nhận |
| Ca, thời gian và cảnh báo | Quản lý giờ làm, hạn nhận, định mức khám, chuyển việc, chuyển máy, đệm giữa bước, dọn cuối, mốc nhắc hàng chờ và quá hạn | Ca đang mở giữ lịch đã chụp. Thay định mức chuyên môn phải duyệt. Việc đang làm giữ mốc và phiên bản đã ghi |
| Giới hạn lặp lại và rà soát | OWNER/ADMIN duyệt bản có L lần, D ngày, R lượt. Mức khởi tạo 21, 7, 42 đều được phép tăng hoặc giảm | Kiểm điều kiện hiện hành ở lần xét, gán và bắt đầu mới. Thay ngưỡng không xóa lịch sử hoặc đặt lại bộ đếm |
| Cách chọn giữa hai lịch ngang nhau | Owner/Admin chọn ưu tiên người từng phục vụ hoặc cân bằng tải ngay trong ca. Lưu vết mỗi lần đổi. Chọn riêng chế độ Gợi ý hay Auto | Chỉ thay cách phân định sau các điều kiện bắt buộc, thứ tự hàng chờ, số lượt kịp và thời gian chờ |
| Dung lượng sao lưu | Phòng khám đặt ngưỡng GB trống trên ổ đích. Ví dụ 20 GB, tùy ổ thực | Cảnh báo khi dưới ngưỡng hoặc bản tiếp theo không còn đủ chỗ. Thay ngưỡng không đổi lịch điều trị |

Khi chỉnh bản đang dùng, lưu bản mới kèm người thao tác, thời điểm, lý do, nội dung trước và sau. Kiểm phiên bản hiện hành, quyền, đơn vị, thiếu bước, thời lượng không hợp lệ, phụ thuộc và xung đột. Trả chính xác mục cần sửa nếu không đạt. Xem thay đổi tác động đến những lượt nào. Muốn dùng lại thông số cũ thì tạo phiên bản mới từ bản cũ. Không âm thầm khôi phục dữ liệu mẫu khi thiếu cấu hình.

## 2. Vượt số buổi một liệu trình

Ví dụ gói gợi ý 12, bác sĩ xác nhận 10 cho P1. Tổng hiện hành của P1 là 10. Số dự kiến của lượt mới bằng số đã tính cộng một, dù buổi đó có nhiều thủ thuật, nhiều nhân viên hoặc chuyển giường.

| Trước lượt mới | Khi xem xét | Sau khi xử lý |
|---|---|---|
| 9/10 | Buổi 10 vẫn trong tổng | Nếu đủ điều kiện tính buổi thì 10/10. Không tự đóng liệu trình |
| 10/10 | **Dự kiến 11/10, vượt 1 buổi. Cần xác nhận đã xem và ghi lý do.** | Chưa xác nhận thì giữ mốc chờ, không giữ tài nguyên. Khi xác nhận hợp lệ và đủ điều kiện khác mới được xếp |
| Đã xác nhận cho buổi 11 | Cùng lượt, cùng tiến độ và cùng tổng | Kết quả được tính và chốt dọn cuối đúng một lần thì 11/10. Nếu bảo lưu thì vẫn 10/10 |
| 11/10 | Dự kiến 12/10, vượt 2, cần lý do mới | Không dùng lại xác nhận buổi 11. Không nâng tổng thành 12 |
| Nhập lịch sử 11/10 | Đối chiếu và báo số vượt, giữ bằng chứng | Ghi số thật khi đủ căn cứ. Không ghi thay một xác nhận trong quá khứ |

Lượt đang chờ xác nhận vẫn có trong tổng chờ, tách khỏi số đủ điều kiện xếp. Người có quyền phải xác nhận trực tiếp, kể cả khi Auto hoạt động. 103A giao quyền xác nhận từng lượt cho Owner/Admin/Leader. Chỉ chuyên môn có quyền xác nhận lại tổng và chỉ định. Không mở lại liệu trình đã đóng. Số buổi chưa xác định phải được bổ sung trước khi xếp.

**Kết thúc đợt theo 104A.** Người khám hoặc phụ trách chuyên môn xác nhận khi đã kết thúc điều trị, kể cả khi số thực thấp hơn hoặc vượt tổng. Nếu còn lượt, phiên tạm dừng, dọn hoặc kết quả chưa chốt, hiển thị việc cần xử lý trước. Giữ đợt cũ và số thực. Chỉ tạo đợt mới khi có nhu cầu tiếp nhận hợp lệ. Các giới hạn theo bệnh nhân vẫn tiếp tục.

**Báo cáo theo 106A và 107A.** 10/10 còn chờ buổi 11 chỉ có cảnh báo. Khi đã tính thành 11/10, danh sách vượt có đúng một dòng cho đợt này, kể cả sau khi đóng. Hai nhân viên cùng làm một thủ thuật có hai dòng trên Excel ngày. Sửa giờ qua nửa đêm sau khi xuất sẽ nhắc cả hai ngày. Lưu trọn ngày thứ nhất chưa giải quyết ngày thứ hai.

### Ba quy tắc độc lập

1. **Tổng buổi của liệu trình** dùng số buổi được tính trên đúng liệu trình. Xác nhận có lý do cho phép tiếp tục xét lượt vượt.
2. **Giới hạn L của từng thủ thuật** đếm lần hoàn tất riêng biệt theo bệnh nhân và thủ thuật xuyên các liệu trình. Khi đạt hoặc vượt L, cần hoàn tất một thủ thuật khác sau đó và chờ đủ D × 24 giờ kể từ lần thay thế hợp lệ. Chỉ lần thực tế quay lại hợp lệ mới mở chu kỳ kế. Đổi người, sửa tên hoặc nâng phiên bản không đặt lại số lần.
3. **Ngưỡng R của cùng mã bệnh chính** yêu cầu chuyên môn rà soát riêng từng lượt tiếp theo khi chuỗi liên tiếp đã đạt R. Lưu xác nhận đúng thực tế, không tự đổi mã.

Ví dụ P1 đã 10/10 và đồng thời chạm giới hạn L của thủ thuật X. Sau khi xác nhận vượt buổi, X vẫn bị chặn nếu chưa đủ điều kiện quay lại. Thông báo phải nêu từng lý do và hành động cần thiết.

## 3. Bộ xếp lịch tính phương án thế nào

1. Đọc cùng một bản dữ liệu gồm hàng chờ, chỉ định, giờ ca, phiên bản cấu hình, trạng thái tài nguyên, kỹ năng và lịch thực. Loại các bước chưa đủ điều kiện. Ghi lại lý do cụ thể để quầy xử lý.
2. Dựng từng thủ thuật từ các bước đã duyệt. Bước trực tiếp giữ người. Bước máy giữ máy, kiểm người giám sát trong toàn khoảng và bố trí người kết thúc. Chỉ cho chồng bước khi đủ các phê duyệt. Giữ cả máy và người chuyển trong cùng khoảng, tính đệm và dọn đúng một lần.
3. Xét các giường cùng lúc. Giữ người chờ lâu nhất có thể phục vụ và mốc sớm nhất của họ. Tìm lịch hoàn thành được nhiều lượt hơn, rồi giảm chi phí chờ cả người chưa được phục vụ. Không bỏ khách cần thời lượng dài chỉ để tăng số lượt.
4. Nếu vẫn ngang nhau, mặc định so lịch sử phục vụ trước tải. Khi ưu tiên cân bằng, so số phút bận sau phân công từ người nhiều việc nhất, rồi tới người kế tiếp, sau đó xét lịch sử. Cùng điều kiện thì dùng thứ tự định danh ổn định. Không chờ người cũ đang bận.
5. Kiểm độc lập phương án đã tìm, kiểm lại dưới khóa ngay trước ghi. Auto chỉ gán khi đủ điều kiện, không tự bắt đầu. Gợi ý chờ duyệt. Khi hết ngân sách tìm kiếm, nêu rõ đây là phương án tốt nhất đã tìm thấy. Dự báo và mô phỏng chỉ đọc.

**Ví dụ cân bằng.** A từng phục vụ, đã bận 40 phút. B đã bận 10 phút trong cùng khoảng xét. Cả hai trống đúng bước mới dài 15 phút. Hai lịch cho cùng số lượt và thời gian chờ. Ưu tiên lịch sử chọn A, tải sau gán là 55 và 10. Cân bằng chọn B, tải là 40 và 25. Nếu B thiếu kỹ năng, cả hai cách đều loại B.

**Ví dụ công suất khi thêm thủ thuật.** Thủ thuật mới có 3 phút thiết lập, 12 phút máy và 4 phút kết thúc, dọn cuối 2 phút. Một giường cần 21 phút mỗi lượt nếu không chờ. Với 63 phút còn lại, một giường có trần 3 lượt, hai giường có trần 6. Nếu hai giường chỉ có một máy cần giữ suốt 19 phút thì trần theo máy là 3 lượt, chưa kể di chuyển. Dự báo phải kiểm cả người, máy, đệm, hàng chờ và cửa nhận trước khi đưa ra số nhận thêm.

## 4. Thời điểm áp dụng và giới hạn

- Bản gói hoặc thời lượng mới dành cho chỉ định mới. Chỉ định đã duyệt giữ nội dung gốc. Trước bước chưa chạy, kiểm hiệu lực, ngưỡng, kỹ năng, nguồn lực và các xác nhận còn đúng. Nếu không còn đủ điều kiện, giữ phần liên quan để xử lý. Không tự thay phương pháp.
- Khi thay giường, nhân viên, máy, cấu hình hoặc dữ liệu thật, đánh dấu phương án cũ hết hiệu lực. Giữ việc đã bắt đầu và tài nguyên thực tế đang dùng. Không sửa các công việc đã chốt ngoài quy tắc thay người được duyệt. Tính lại phần chưa chạy và dự báo. Không có giường hoặc nhân viên khả dụng thì trả lý do cụ thể.
- Dữ liệu mới phải ghép được từ các kiểu bước và nguồn lực hệ thống hỗ trợ. Kiểu công việc hoàn toàn mới, giao tiếp thiết bị mới hoặc thuật toán mới có thể cần phát triển thêm. Không cho người dùng nhập mã chương trình tùy ý hoặc bỏ kiểm tra quyền, lịch trùng, tính toàn vẹn và lịch sử.
- Đối chiếu [hợp đồng kiểm chứng](verification-contracts.md), [thiết kế dữ liệu](../architecture/02-database-lld.md), [điều phối](../architecture/03-backend-lld.md) và [dự báo](shift-intake-and-capacity-forecast.md). Chưa có số đo thực tế tại phòng khám.

## Kết hợp theo loại bệnh chính

**OC-07 · Điều kiện áp dụng cho lịch web**

[Chủ dự án chốt quy tắc điều phối](../process/records.md#oc07-dispatch-20261223) cho website. Đây là yêu cầu xếp lịch, không phải hướng dẫn chuyên môn hay danh sách cặp đã được phép áp dụng. Mặc định xếp tuần tự. Việc một nhân viên thường trực một giường có sẵn máy giúp giảm đổi người, nhưng phần mềm vẫn kiểm người và thiết bị thực tế.

| Câu hỏi | Dữ liệu và cách quyết định |
| --- | --- |
| Loại nào cho kết hợp? | Danh mục lưu theo ID loại bệnh **chính đã xác nhận trên lượt**. Gắn thủ thuật nền, pha máy, thủ thuật chèn, pha trực tiếp, trạng thái, phiên bản, hiệu lực và người duyệt. Không gộp quyền từ bệnh kèm, tên vùng cơ thể hay mã bệnh. Không có bản cho phép thì chỉ xét tuần tự. Cặp đảo chiều phải được xét riêng. |
| Lượt này có được chèn? | Đúng phiên bản, chính sách và giới hạn của gói khi áp dụng, bác sĩ duyệt đúng cặp mục cho lượt này. Chọn gói chỉ giúp nhập nhanh. Đổi chỉ định, loại chính hoặc cấu hình thì kiểm lại phần chưa bắt đầu. Không tự kế thừa quyền chèn ở lượt sau. |
| Có đủ thời gian? | Toàn bộ pha chèn và đệm liên quan nằm trong pha máy. Lúc bắt đầu phải kiểm thời gian chạy thực còn lại, trạng thái máy, các việc đã giữ, khả năng giám sát và thời gian thu máy. Không dùng chung thời gian chuẩn bị hoặc kết thúc. |
| Ai làm? | Lọc năng lực và lịch trống trước. Khi cùng người bệnh, lượt, giường và kết quả phục vụ tương đương, ưu tiên người đang theo dõi nếu quy trình cho kiêm nhiệm và họ vẫn đủ khả năng giám sát liên tục. Giữ cả tải giám sát và khoảng làm trực tiếp. Cấm trùng hai việc trực tiếp. |
| Không thể kiêm nhiệm? | Nếu cặp vẫn hợp lệ, tìm người thứ hai đủ điều kiện trực tiếp trong khi người đầu tiếp tục giám sát. Kế đó thử tuần tự nếu chỉ định và giờ ca cho phép. Nếu chính cặp bị cấm thì bỏ qua cả hai phương án chồng. Chưa xếp được thì nêu thiếu gì, không tự đổi chỉ định. |
| Bước cần bác sĩ? | Cấu hình bước Kéo tại cơ sở yêu cầu bác sĩ đủ năng lực trực tiếp thực hiện. Cùng lịch nhân viên với khám. Bác sĩ đang khám thì xét bác sĩ khác đủ điều kiện hoặc chờ. Ký, giám sát hay ghi thay không thay cho người thực hiện. Không sinh thêm lượt khám. Không coi các thủ thuật còn lại đều mặc nhiên được làm. |

**Ví dụ dữ liệu giả.** Cùng gói Điện châm và Cứu, giả sử cấu hình loại chính A cho phép cặp này, loại B không cho. Lượt có B chính và A kèm vẫn xếp tuần tự. Với A chính đã được duyệt đúng lượt, giả sử 08:00–08:05 là chuẩn bị, 08:05–08:25 là pha máy. Phần chèn cần 13 phút gồm đệm có thể xét từ 08:05 nếu đủ điều kiện. Đến 08:13 chỉ còn 12 phút, phải tính lại. Không rút ngắn, dời giờ thật hoặc lấn sang bước thu máy. Các phút đều lấy từ dữ liệu, không gắn cố định vào tên thủ thuật.

**Sau khi phân công.** Máy dừng, bàn giao hoặc mất điều kiện thì kiểm lại trước phần chưa chạy. Không tự dừng hoặc tự xác nhận phần đã làm. Một giường tính theo hợp khoảng, hai thủ thuật có hai lần thực hiện và người làm thực tế, không nhân đôi số buổi. Dọn trong đệm đã quy định. Xem [POS-19, POS-25, POS-29](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [giới hạn hiện tại](oc07-dispatch-review.md#6-đối-chiếu-khả-năng-hiện-tại).
