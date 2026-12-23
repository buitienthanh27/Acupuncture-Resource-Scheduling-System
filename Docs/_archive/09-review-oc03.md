# ClinicFlow · Review OC-03 trước triển khai

> [Cập nhật phân quyền ngày 18/12](../process/records.md#desk-roles-20261218) thay thế các lựa chọn phân quyền trước đây trong bản review này, kể cả 104A và 105A. Dùng [ma trận hiện hành](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) khi triển khai và kiểm thử.

**17/12/2026 · trạng thái khi review trước phê duyệt.** Đã đối chiếu 16 yêu cầu, 82 kịch bản và 65 đầu việc trong [đặc tả](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [thiết kế](../../openspec/changes/implement-course-intake-and-initial-exam/design.md), [ADR](../../openspec/changes/implement-course-intake-and-initial-exam/adr-index.md) và [kế hoạch](../../openspec/changes/implement-course-intake-and-initial-exam/tasks.md). [67A–74A](../process/records.md#arch-review-q67-q74-20261216) đã chốt. Chủ dự án chọn [75A–82A](../process/records.md#arch-review-q75-q82-20261216). [87B](10-review-oc04.md) bổ sung INT-13. [Review OC-05](11-review-oc05.md). Chưa chạy ứng dụng hoặc migration. [97A–101A](../requirements/configurable-dispatch.md) bổ sung INT-14/15. Vượt tổng có căn cứ phải báo và giữ số thật.

Cập nhật sau review theo [ARCH-APPROVAL-OC01-20261217](../process/records.md#arch-approval-oc01-20261217). Khi đó kiến trúc đã duyệt, chỉ OC-01 được giao triển khai.

**Cập nhật 17/12/2026 sau OC-02.** [Quyền tiếp tục OC-03 rồi OC-04](../process/records.md#oc02-resources-and-next-20261217). Đã chạy 030, 031 và một phần luồng quầy trong schema PostgreSQL 18 thử nghiệm. [Kết quả và phạm vi còn mở](../process/evidence/oc03-intake-2026-12-17.md).

**Kết luận.** Đã cập nhật cách xử lý người chờ qua ca, giường đã dùng, liệu trình và bằng chứng chuyên môn trước khi hoàn thiện 030/031. Điểm dễ sai nhất là người đến thật lúc sáng còn trong hàng chờ khi ca chiều mở. Khóa một lượt đang hoạt động ngăn tiếp nhận trùng nhưng không biết người đó còn có mặt hay không. Có thể xử lý bằng trạng thái, quyền và giao dịch trong các module hiện tại.

## 1. Từ lúc đến tới lúc tính buổi

| Phạm vi | Đã xác minh | Đối chiếu và phép thử khi triển khai |
|---|---|---|
| INT-01 · hồ sơ | Tìm theo mã, tên, điện thoại. Task 2.2 có xem trước CSV. | Đã thêm INT-01-S2 cho CSV. Thử hai người cùng tên hoặc số điện thoại, file trùng dòng và hồ sơ đổi sau xem trước. Cấm tự nhập nhầm lịch sử. CSV hồ sơ khác Excel lịch sử INT-10. |
| INT-02 · liệu trình | Dọn cuối phiên cộng đúng một buổi đủ điều kiện. Giữ nguyên khi bảo lưu hoặc dọn giường cũ. | Thử gửi lại đồng thời ở buổi cuối, kiểm số buổi và kết quả có đúng một lần ghi. Một liệu trình mở và một lượt hoạt động. Xem câu 77. |
| INT-14/16 · vượt tổng và đóng | [103A–107A, 108B](../process/records.md#arch-review-q103-q108-20261217). Owner/Admin/Leader xác nhận từng lượt vượt có lý do. Người khám hoặc phụ trách chuyên môn kết thúc đợt khi hết việc kể cả dọn. | Đọc lại dưới khóa khi có tiếp nhận đồng thời. Giữ số thực và lịch sử. |
| INT-03 · khám đầu | Có thể chưa biết tổng số buổi. Bàn và người khám được giữ tới xác nhận. Y lệnh ngoài đã xác minh cho phép bỏ qua bàn khám. | Đối chiếu lượt với đúng liệu trình. Thử rời khi chờ khám, đang khám và khám xong thiếu thông tin. Kiểm người xác nhận y lệnh ngoài. Câu 78–79. |
| INT-04/07/08/12 · cửa nhận | Mở thủ công, ngừng nhận 11:10, kết thúc ca 11:30. Gia hạn không kéo dài cuối ca. Khóa rồi đọc giờ máy chủ. | Thử mở ca 13:30 với người chờ từ sáng, đã vắng, đang giữ giường và có việc thật. Đổi ca không xóa dữ liệu. Câu 75. |
| INT-09 · tạm vắng | Trong ca, Leader xác nhận trước tiếp xúc, giữ mốc chờ và số lượt vượt, không giành lại giường. | Xử lý việc đã nằm trước khi bấm bắt đầu. Thử lệnh nhả chỗ và xác nhận tiếp xúc cùng phiên bản. Câu 76. |
| INT-05 · 21 lần và 168 giờ | Đếm lần hoàn tất riêng biệt theo bệnh nhân và thủ thuật. Lần đổi phải hoàn tất sau lần thứ 21. | Khi đã có 20 lần, chỉ định chứa hai lần độc lập cùng thủ thuật có thể qua hai phép kiểm rời rạc. Phải xét cả chỉ định và kiểm lại khi bắt đầu. Câu 80. |
| INT-06 · 42 lượt | Lượt 43 cần rà soát có nguồn. Vẫn giữ mã khi đúng thực tế. Phiên bản mới cùng mã không cắt chuỗi. | Lượt 44 vẫn cùng mã cần quyết định riêng. Không suy quyền lợi bảo hiểm hay tự đề nghị đổi mã. Câu 81. |
| INT-10 · nạp lịch sử | Tùy chọn. Nạp trọn từng người theo nguồn và mã, có thể ghi 95 nhóm khớp rồi sửa 5 nhóm. | Tệp cũ có căn cứ nhưng danh mục đã ngừng hoặc người xác nhận không có tài khoản hiện tại. Hệ thống đã có lượt mới khi nhập. Câu 82. |
| INT-11 · duyệt lại | 71A–72A giữ phần chưa bắt đầu bị ảnh hưởng. Mục độc lập giữ bằng chứng, mục phụ thuộc cần duyệt lại. | Thử thay đổi sau gợi ý, sau giữ giường, khi đã làm một phần và khi gửi xác nhận theo phiên bản cũ. Kiểm cả phê duyệt phối hợp. Đã chốt nguyên tắc, chưa thực thi. |
| INT-13 · người phụ trách chính | Theo 87B, từng buổi có nhiều nhân viên phải xác minh người chính trước khi ghi nhóm bệnh nhân. | Giữ nguyên v1, không mặc định người ở dòng đầu. Thử sai người, đổi tệp và không ghi dở. |

## 2. Tám quyết định đã chốt

**Đã chọn A cho cả tám câu.** Cột B giữ lại để đối chiếu lý do, không áp dụng trong MVP. Xem [hợp đồng kiểm chứng](../requirements/verification-contracts.md) và [liên kết quyết định](../process/records.md#arch-review-q75-q82-20261216).

| Câu và tình huống | A · Đã chọn | B · Không chọn |
|---|---|---|
| **75** · Khách sáng chưa điều trị, không kịp ca, chiều quay lại | Quầy xác minh và đóng lượt chờ cũ với lý do hoãn do hết ca. Khi khách có mặt, nhận lượt mới đúng ca, tính chờ lại. Giữ lịch sử sáng, không cộng buổi. Dễ áp dụng công bằng cho người đang chờ chiều. | Leader xác nhận chuyển cùng lượt sang ca mới khi có mặt, giữ mốc và số lần bị vượt. Cần tách thời gian nghỉ giữa ca trong báo cáo và kiểm lại điều kiện nhận. |
| **76** · Khách có thể đã nằm trước khi bấm bắt đầu | Ghi tiếp xúc khi nằm sớm. Nếu nằm và bắt đầu cùng lúc thì ghi chung một thao tác. Khi trả chỗ, phải xác minh chưa dùng mới nhả thẳng. Ít thao tác thường ngày. | Luôn xác nhận riêng lúc bệnh nhân lên giường trước khi bấm bắt đầu. Dễ kiểm soát hơn khi quầy thường ghi nhận trễ, thêm một thao tác mỗi lần. |
| **77** · Một người có liệu trình điều trị dở | Giữ tối đa một liệu trình đang chờ khám hoặc đang điều trị cho mỗi bệnh nhân. Đóng hoặc xử lý liệu trình cũ có căn cứ trước khi mở mới. Giảm nhầm số buổi. | Cho phép nhiều liệu trình mở. Quầy phải chọn đúng liệu trình mỗi lần và vẫn chỉ có một lượt đến đang hoạt động. Hữu ích khi phòng khám thực sự điều trị song song. |
| **78** · Khách đem y lệnh ngoài chưa được xác minh | Ghi nhận khách đến, chờ người có quyền kiểm tra tại quầy, chưa giữ bàn hoặc giường. Đủ căn cứ thì qua hàng chờ giường, thiếu thì chuyển khám đầu. Tránh một lần khám thừa. | Đưa luôn vào hàng chờ khám đầu nếu chưa có xác nhận. Quy trình đơn giản hơn nhưng có thể tăng tải bàn khám. Y lệnh đã xác minh vẫn được bỏ qua bàn. |
| **79** · Khám đã kết thúc nhưng còn thiếu gói hoặc tổng số buổi | Người khám xác nhận kết thúc thực tế, trả bàn và nhân viên sau đệm. Giữ kết quả ở trạng thái chờ bổ sung, không xếp giường. Người có quyền bổ sung sau, có ghi vết. | Nếu chưa thể hoàn tất chỉ định thì ghi rõ lần khám chưa hoàn tất, giải phóng sau xác nhận và đệm, yêu cầu khám lại trước khi xếp. Chặt hơn nhưng có thể phải khám hai lần. |
| **80** · Đã làm 20 lần, chỉ định mới ghi hai lần cùng thủ thuật | Báo ngay khi duyệt và yêu cầu chỉnh chỉ định trước khi xếp. Không tự cắt bớt. Tránh phải xử lý dở giữa buổi. | Giữ riêng lần vượt giới hạn để chuyên môn xử lý, chỉ cho xếp phần độc lập đã được xác nhận đủ điều kiện. Linh hoạt hơn nhưng cần đối chiếu lại phụ thuộc và kết quả buổi. |
| **81** · Đã rà soát ở lượt 43, lượt sau vẫn cùng mã bệnh | Yêu cầu xác nhận riêng từng lượt tiếp theo khi chuỗi vẫn trên ngưỡng. Dễ kiểm chứng, tăng thao tác. | Cho người có quyền xác định số lượt hoặc thời hạn của quyết định rà soát. Hết hạn hoặc thay đổi căn cứ thì rà soát lại. Cần quản lý phạm vi và thu hồi. |
| **82** · Hồ sơ cũ có đủ chứng cứ, mã hoặc người xác nhận đã ngừng hoạt động | Cho người có quyền chuyên môn đối chiếu và xác nhận căn cứ lịch sử ngay trong luồng nhập. Tách người ghi cũ, người xác minh hiện tại và người duyệt nhập. Không kích hoạt lại danh mục. | Tách nhóm này ra để chuyên môn đối chiếu trước, nhập lại sau khi ánh xạ xong. Ít thao tác đặc biệt trong lượt nhập, thêm vòng xử lý. Các nhóm hợp lệ vẫn được nhập ngay. |

## 3. Phản biện kỹ thuật và cách kiểm

### R02 · Khác ca và lượt còn hiệu lực

Theo [DDL](../architecture/02-database-lld.md), ux_patient_one_active_visit giữ cả WAITING_INITIAL_EXAM, QUEUED_FOR_BED, TEMPORARILY_ABSENT và ALLOCATED. Chỉ bỏ qua lượt cũ khi đọc hàng đợi vẫn khiến lần tiếp nhận mới thất bại. Cần một lệnh có lý do, phiên bản và người xử lý để giải quyết lượt cũ. Áp dụng kiểm cùng windowKey theo ngày tại [điều phối](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), khi ghi và [dự báo](../requirements/shift-intake-and-capacity-forecast.md). Lượt mới phải có thông tin ca. Dữ liệu thiếu ca cần đối chiếu riêng, lịch sử không tham gia Auto.

- 11:10 ngừng nhận thông thường. Người đã chờ vẫn có thể được xếp nếu làm và dọn xong trong ca. Không để dự báo bằng 0 tự đóng nhận.
- 11:30 không tự chuyển, hủy, nhả giường hay dừng khám và điều trị. Khi gặp lượt đang giữ chỗ, xác minh tình trạng thực tế theo R03 trước khi xử lý.
- 13:30 mở ca khác. Không tự đưa lượt cũ chưa xác minh vào danh sách có thể gán. Khi quay lại vẫn kiểm điều kiện ca và chuyên môn, không tính buổi hai lần. Tạm vắng và trở lại trong cùng ca giữ INT-09.

### R03 · Tiếp xúc giường

Gắn mốc tiếp xúc theo đoạn BED/ACTUAL trong [OC-05](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md). Khi chưa rõ có tiếp xúc hay chưa, giữ trạng thái cần xác minh. Nếu đã sử dụng, xác nhận rời và vệ sinh trước khi sẵn sàng. Kiểm phiên bản cùng đoạn giường trên cả hai đường ghi. Khi xung đột, đọc lại và báo người trực nếu có bằng chứng trái nhau. Không dùng thời điểm nhấn nút bắt đầu để phủ nhận tiếp xúc trước đó. Không tự tính buổi khi chỉ vệ sinh.

### R04 · Liệu trình và bằng chứng xác nhận

- **030.** 77A dùng ux_one_open_course_per_patient cho PENDING_INITIAL_EXAM và ACTIVE. Lịch sử đã đóng vẫn giữ nguyên. Nếu nhập liệu tạo hai liệu trình mở, báo lỗi đúng nhóm, không tự xử lý thay quầy.
- **030.** [DDL](../architecture/02-database-lld.md) bổ sung FK (visit_id, course_id) của initial_examinations tới cặp duy nhất (id, course_id) của visits. Thử lượt của C1 ghép C2 dù cả hai tồn tại. Đây là chi tiết kỹ thuật bảo vệ INT-03, độc lập với cặp thủ thuật ở 74A.
- **030/031.** Khi hủy lượt còn chờ khám, hủy bản khám WAITING và giữ chỗ chưa sử dụng trong cùng giao dịch. Nếu không, ux_course_effective_initial_exam sẽ chặn lần khám tiếp theo của cùng liệu trình. Không dùng cách này cho IN_PROGRESS. Theo 79A, cho phép bổ sung vào kết quả cũ mà không tạo lần khám hiệu lực thứ hai.
- **Quyền.** external_verified_order chỉ là tham chiếu. Thiết kế tách xác nhận y lệnh ngoài, kết quả khám, rà soát giữ nguyên mã và phê duyệt làm đồng thời thành các quyết định có thể kiểm độc lập. người trực quầy thực hiện xác nhận chuyên môn theo phạm vi được giao. Chỉ OWNER/ADMIN duyệt Scenario B theo từng ca. Xác minh người, nguồn, lý do, thời gian và phiên bản ngay khi ghi. Không cần thêm tài khoản hay dịch vụ riêng. [Ma trận quyền](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong).
- **Đếm lần.** Khóa chính (package_id, procedure_id) của service_package_items chặn lặp trong cấu hình gói hiện tại. Riêng ordered_items của chỉ định là JSON, chưa có điều kiện tương đương. Câu 80 dành cho trường hợp nhận chỉ định có hai mục riêng, không đề xuất thêm tính năng lặp trong gói. Khi đánh giá chỉ định, xét cả các lần độc lập dự kiến trong cùng lượt. Giữ số đã hoàn tất tách khỏi dự kiến. Khóa bệnh nhân và kiểm lại trước khi ghi, tính cả lần đang chạy khi kiểm bắt đầu theo [hợp đồng kiểm chứng](../requirements/verification-contracts.md). SETUP_DIRECT, MACHINE_RUN và CLOSEOUT của cùng một lần chỉ đếm một. Không cho thực hiện lần 22 trong cùng chu kỳ.

### R05 · Ghi lịch sử khi đã vận hành

[Mẫu Excel](../requirements/templates/ClinicFlow-History-v1.xlsx) có mã và căn cứ, không bảo đảm người xác nhận cũ có tài khoản ClinicFlow. Hai trường confirmed_by_employee_id và confirmed_by_user_id của patient_diagnoses đang bắt buộc. Không thể lấy thông tin người nhập thay cho người xác nhận. 82A lưu nguồn gốc riêng và người đối chiếu hiện tại qua hợp đồng ghi lịch sử sau 040. Không tự tạo người duyệt hoặc cấp quyền cho Điều phối viên. Khi nhiều bản danh mục cùng mã và không xác định được bản tại ngày thực hiện, giữ lỗi của đúng bệnh nhân. Không gắn bản đang dùng theo mặc định.

**87B.** Khi có nhiều người trong một buổi, đối chiếu đúng người chính theo căn cứ tại bước xác minh của INT-13. Thiếu căn cứ thì giữ lỗi đúng nhóm đó, không ghi tạm NULL hoặc bỏ mất người tham gia.

Trước khi ghi, khóa bệnh nhân và đối chiếu lại thay đổi từ lúc xem trước. Nếu vượt tổng buổi đã xác nhận hoặc trùng buổi với dữ kiện khác, giữ cả nhóm để xử lý, không bỏ dòng và không tự nâng tổng. Khi lịch sử bổ sung làm thay đổi 21/7/42, kiểm lại kế hoạch chưa bắt đầu, báo phần cần đối chiếu của việc đang thực hiện. Không tự dừng việc thật. Không có tệp vẫn dùng mới.

## 4. Thứ tự sau khi chốt

1. Đã cập nhật INT-01..16, đồng bộ DSP, SIM, EXE và phần quyền, báo cáo, nhập bù liên quan. [ADR-0002](../../openspec/changes/implement-course-intake-and-initial-exam/adr/0002-visit-and-course-lifecycle.md) ghi vòng đời lượt, [ADR-0003](../../openspec/changes/implement-course-intake-and-initial-exam/adr/0003-history-evidence.md) ghi bằng chứng nhập.
2. Phân định bằng chứng theo [manifest](../architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc). Khi được triển khai, kiểm giao dịch 030 và tranh chấp bàn ở 031 sau khi có 010/020. Kiểm lịch sử thực hiện, chống đếm trùng và sử dụng giường trên dữ liệu 040. Không dựng bảng giả để báo đạt.
3. Đã đối chiếu tiếp với [OC-04](10-review-oc04.md), [OC-05](11-review-oc05.md) và [OC-06](12-review-oc06.md). Xem trạng thái phê duyệt ở đầu tài liệu.

## 5. Cập nhật khi triển khai tại máy ngày 17/12/2026

[Đánh giá 42 khung Stitch](../design/stitch/08-oc03-review.md) và [bằng chứng kiểm](../process/evidence/oc03-desk-2026-12-17.md) ghi trạng thái sau review. Kiểm 030/031 rồi nâng cấp 040 trong schema thử. Trước khi ghi chỉ định, kiểm lại bệnh nhân, lượt và liệu trình trong giao dịch. Lấy gói, phiên bản, mã và thông tin thực hiện qua hợp đồng danh mục. Đối chiếu lại lịch sử, quyền và cấu hình. Kiểm tra riêng quyền xác nhận vượt, đóng liệu trình và rà soát mã. Cửa nhận chỉ chi phối lượt mới. Các bước xác minh sau khám vẫn cần đúng ca. Chưa xác nhận hoàn tất OC-03 hoặc thuật toán OC-04.

## 6. Sau khi hoàn thiện OC-03

[65 đầu việc và kết quả theo yêu cầu](../process/evidence/oc03-final-2026-12-17.md) thay trạng thái triển khai từng phần ở mục 5. Đã kiểm nhập Excel, điều chỉnh chỉ định, tranh chấp tiếp nhận và liên kết thực thi qua 040 trên schema thử. [31 ảnh](../process/evidence/oc03-final/index.html) · [Kế hoạch tích hợp OC-04](13-oc04-readiness.md). Việc thuật toán và thao tác tại giường gọi lại các điều kiện trong giao dịch phải kiểm tiếp trên luồng thật trước vận hành.
