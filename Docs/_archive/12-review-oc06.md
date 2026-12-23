# ClinicFlow · Review OC-06 — Quyền, báo cáo và vận hành Windows

> [Cập nhật phân quyền ngày 18/12](../process/records.md#desk-roles-20261218) thay thế các lựa chọn phân quyền trước đây trong bản review này, kể cả 104A và 105A. Dùng [ma trận hiện hành](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) khi triển khai và kiểm thử.

**17/12/2026 · trạng thái khi review trước phê duyệt.** Đối chiếu [proposal](../../openspec/changes/harden-security-rbac-reporting-and-ops/proposal.md), [21 yêu cầu và 103 kịch bản](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [thiết kế](../../openspec/changes/harden-security-rbac-reporting-and-ops/design.md), [14 ADR](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr-index.md) và [87 đầu việc](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md). Trong đó có 2 ADR đã thay thế. Đầu vào mới là [90A–96A](../process/records.md#arch-review-q90-q96-20261217) và [cấu hình 97A–102A](../requirements/configurable-dispatch.md). Chưa thực thi kiểm thử bảo mật, Excel, bản cài hoặc phục hồi.

Cập nhật sau review theo [ARCH-APPROVAL-OC01-20261217](../process/records.md#arch-approval-oc01-20261217). Kiến trúc đã duyệt, chỉ OC-01 được giao triển khai.

## 1. Kết luận sau khi chốt

**Quyền tại quầy.** 97A đã quy định phải xác nhận riêng lượt vượt, 100A cho quản lý thay tiêu chí phụ. [Ma trận quyền](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) ghi cả ba vai trò theo 103A và chỉ Owner/Admin cho 105A kể từ 18/12, lưu vết mọi thay đổi. Xác nhận vượt không đồng nghĩa được đổi số buổi chỉ định, xác nhận mã bệnh hay bỏ qua giới hạn thủ thuật. Vai trò kiêm nhiệm vẫn phải kiểm quyền cho từng hành động.

**Kết thúc liệu trình.** Theo INT-16, người khám hoặc phụ trách chuyên môn kết thúc đợt khi không còn lượt hoạt động, việc đang làm, chờ dọn hoặc phần chưa tính. Đọc lại cùng thứ tự khóa với tiếp nhận. Giữ cả lịch sử đến 11/10 và không tự chuyển buổi sang đợt khác.

**Tính đúng của báo cáo.** Excel ngày có một dòng theo lần thực hiện và nhân viên. Một lượt hai người nhận bàn giao cùng thủ thuật sinh hai dòng, bộ đếm thủ thuật và buổi không tăng theo số dòng. 106A tách danh sách lọc riêng theo liệu trình. 107A giữ nhắc sau đính chính đến khi lưu đủ bản mới nhất của từng ngày. Sửa giờ qua ngày có thể khiến một lần thực hiện rời khỏi báo cáo ngày cũ. Phải tìm được cả ngày bị thiếu và ngày mới, kể cả khi bản cũ không còn dòng nào. Giữ lịch sử xuất theo ngày, phạm vi, revision, người và mốc giờ. Không cần lưu thêm mọi tệp đã xuất trong CSDL.

## 2. Sáu lựa chọn đã chốt

Chủ dự án chọn **103A, 104A, 105A, 106A, 107A, 108B**. [Hồ sơ quyết định](../process/records.md#arch-review-q103-q108-20261217) ghi điều thay đổi và mã kiểm. Cột còn lại dùng để đối chiếu.

| Câu | A | B | Nhận định |
|---|---|---|---|
| **103A. Ai xác nhận lượt dự kiến vượt tổng?** | Owner, Admin hoặc Leader, có lý do đúng lượt | Chỉ người khám hoặc phụ trách chuyên môn | Đã chọn A để giảm thời gian chờ. Các kiểm tra chuyên môn vẫn độc lập. B phù hợp nếu phòng khám cần chuyên môn kiểm mọi lượt vượt. |
| **104A. Ai được đóng liệu trình còn mở khi đã kết thúc đợt?** | Người khám hoặc phụ trách chuyên môn xác nhận kết thúc | Owner, Admin hoặc Leader đóng theo căn cứ chuyên môn đã có, ghi lý do | Đã chọn A vì quyết định kết thúc chi phối đợt điều trị tiếp theo. B giảm thao tác của người khám nếu đã có chứng cứ. |
| **105A. Ai được đổi ưu tiên người cũ và cân bằng tải?** | Owner, Admin hoặc Leader đổi trong ca, lưu vết | Chỉ Owner hoặc Admin, Leader vận hành theo cấu hình đã đặt | Đã chọn A nếu Leader chịu trách nhiệm điều phối. B hạn chế sự thay đổi giữa các kíp. Cả hai đều giữ nguyên các điều kiện bắt buộc. |
| **106A. Quầy cần xem những bệnh nhân vượt tổng ở đâu?** | Có danh sách lọc riêng trong phần báo cáo với một dòng mỗi liệu trình. Giữ nguyên Excel thực hiện ngày | Thêm cả tiến độ và cờ vượt vào từng dòng Excel thực hiện | Đã chọn A để tránh nhầm số lần phục vụ với số buổi. B tiện lọc ngoài phần mềm nhưng tiến độ có thể lặp trên nhiều dòng. |
| **107A. Khi đính chính sau khi đã xuất Excel, cần nhắc thế nào?** | Đánh dấu ngày cần xuất lại tới khi có bản xuất đủ phạm vi theo dữ liệu mới | Báo cho người sửa ngay lúc lưu, không giữ danh sách nhắc | Đã chọn A vì người sửa và người gửi báo cáo có thể khác nhau. Tệp đã giao luôn giữ nguyên. |
| **108B. Khi sắp hết dung lượng lưu bản sao tại máy, báo vào lúc nào?** | Báo sớm theo số ngày dung lượng còn đủ dự kiến, cho chỉnh ngưỡng và có mức dung lượng dự phòng khi thiếu lịch sử | Chỉ báo khi còn dưới số GB do phòng khám đặt | Đã chọn B cho một máy vì dễ hiểu và dễ kiểm. A hữu ích khi dữ liệu tăng thất thường nhưng cần thêm dữ kiện đo. Cả hai đều phải báo khi không đủ chỗ tạo bản tiếp theo và không tự xóa bản tốt. |

## 3. Đối chiếu bao phủ và cách thử

| Nhóm | Rủi ro cần kiểm | Bằng chứng cần có |
|---|---|---|
| SEC-01/04/05/06 | Máy dùng chung, đổi người trực khi đang tải báo cáo, hết phiên lúc ẩn, đăng nhập bằng mật khẩu tạm, khôi phục Owner | Không còn dữ liệu phiên cũ hoặc stream ngoài quyền. Mã Owner dùng một lần, sau phục hồi cấp lại theo quy trình. Không dùng khóa giải mã để đăng nhập. Kiểm cả trường hợp mất mã trước bàn giao |
| SEC-02/03/07 | Bấm hộ, sửa giờ hoặc người, thay cấu hình khi đã có gợi ý | Thử từng quyền riêng và kiêm nhiệm, thiếu lý do hoặc sai phiên bản. Sai quyền không ghi nghiệp vụ. Bản gốc, bản hiệu lực và audit cùng truy vết được. Không lưu hồ sơ thô trong log |
| RPT-01..04 | Tạm dừng máy, bàn giao, dọn chậm, đính chính qua ngày và lịch sử nhập | Đối chiếu [11 KPI và Excel](../requirements/verification-contracts.md). Xem đúng ngày Việt Nam, không đếm trùng, kiểm tệp rỗng và vượt ngưỡng xuất, một dòng mỗi đợt vượt, hủy lưu và biên nhận đến muộn. Thử khi nhân viên hoặc thủ thuật đã ngừng dùng |
| OPS-01/05 | Nhập bù trùng lịch sử, mất điện giữa lúc xác nhận, phục hồi bản cũ có ca đang mở | Thử mất mạng riêng với mất máy. Kiểm epoch mới, trạng thái đối chiếu, số buổi vượt, quyền đúng và không phát lại lệnh trước phục hồi. Giữ ngừng gán tự động tới khi đủ điều kiện |
| OPS-02/04/09/10 | Sao lưu đêm thành công nhưng thiếu WAL, mất S3, laptop tắt lúc 00:00, thiếu chỗ dù còn trên ngưỡng GB hoặc sai cụm | Hai thế hệ tốt tại máy, không tự xóa theo tuổi. Diễn tập mất máy với bản nền và WAL đã xác minh. Ghi riêng mốc phục hồi tại máy và S3, không kết luận đạt RPO 15 phút chỉ từ bản đêm. Đo đủ thời gian Owner mở khóa và đối chiếu trong RTO 30 phút |
| OPS-03/06 | Lẫn nhắc quá hạn tại giường với giám sát vận hành | Ngưỡng 2 phút mặc định của EXE-12 độc lập mốc 3/15/30 phút của sự cố vận hành. Bảo trì không tắt cảnh báo mất bản sao. Mất điện toàn máy thì không thể trông cậy thông báo trên chính máy đó |
| OPS-07/08 | Cài lại, cập nhật khi còn cửa sổ ẩn, gián đoạn migration và gỡ phần mềm | [Bản cài Windows](05-windows-standalone.md) không ghi đè dữ liệu, không sinh Owner thứ hai hoặc nạp lại giá trị mẫu. Dịch vụ PostgreSQL và lịch sao lưu hoạt động độc lập Electron. Kiểm trên máy đích trước bàn giao |

## 4. Kế hoạch sau review

Giữ sáu gói. Xem [bản tổng hợp và thứ tự phụ thuộc](06-precode-review.md). Tách 020 sớm để có IAM và audit. Kiểm báo cáo trên dữ liệu thực hiện sau 040, thử đầy ổ, mất S3 và phục hồi cả quyền. Cách lưu nhắc ở [ADR-0014](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0014-daily-export-reconciliation.md) cần kiểm chứng. Phân quyền chỉnh ngưỡng GB cho Owner/Admin là đề xuất kỹ thuật. Phạm vi Apply theo quyết định ở đầu tài liệu.
