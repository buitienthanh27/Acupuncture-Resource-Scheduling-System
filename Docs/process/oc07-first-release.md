# ClinicFlow web · Phạm vi phát hành đầu của OC-07

**Dùng để chuẩn bị G6 (9.4). Chưa có quyết định phát hành.** Mốc ổn định [fff666d](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/fff666dd1608f869563e45c3658a2b2d319db0b3) ngày 31/12/2026. [Đối chiếu G5 và gói GitHub](evidence/oc07-fff666d-local.md) · [Đo tải tại db628c4](evidence/oc07-db628c4-local.md).

Ngày 31/12/2026 đã chọn [OneDrive của tổ chức](evidence/oc07-onedrive.md) cho 8.8. Mốc fff666d đã có gửi bổ sung WAL và kiểm dung lượng ổ nhận. Kiểm khoảng WAL theo yêu cầu và giám sát hàng đợi cần đối chiếu trên mốc sạch tiếp theo nếu đưa vào gói G6.

## Phần đưa đi nghiệm thu

Dùng dữ liệu giả để diễn lại [hành trình sáu vị trí và các ngoại lệ](evidence/oc07-93-uat.md). Duyệt theo quyền thực tế từng người, không cộng quyền giữa các vị trí. Bảng này xác định chức năng cần thử, không cấp quyền, không thay API hoặc tự bật cấu hình.

| Module | Phần đưa đi thử | Điểm phải đối chiếu |
| --- | --- | --- |
| Bệnh nhân | Nhập tay, tìm và nhận lại, kiểm trùng, đo huyết áp, lịch sử, giấy dự phòng | Đúng người và đợt. Tách quyền giấy, Excel và xác minh. |
| Khám và điều trị | Bàn khám, chỉ định, rà soát, liệu trình và thực hiện | Đúng người có năng lực, đúng phiên bản, không sinh lần thực hiện theo đồng hồ. |
| Điều phối | Hàng chờ, hướng dẫn, giường, lịch, công suất và chuyển giường | Phân biệt dự kiến với thực tế. Giữ kiểm tranh chấp, bàn giao, ca không đủ chỗ và ca sự cố. |
| Hồ sơ | Bổ sung, đính chính, hoàn thiện, ra viện, W9 và tệp kỳ nội bộ | Chỉ vị trí Hồ sơ được giao dùng W9 và tệp kỳ theo từng quyền. Thử đợt qua ba kỳ, tải lại bản cũ và nhắc xuất lại. Tải xuống chưa chứng minh bên nhận đã lưu. |
| Báo cáo | Dashboard vận hành, báo cáo ngày, ra viện, nhắc xuất lại và Excel nội bộ | So tổng người với số lần làm và phần tham gia của từng nhân viên. Không đếm thêm thủ thuật vì bàn giao. |
| Danh mục | Nhóm và chi tiết bệnh, mẫu, thủ thuật, gói, quy tắc, phòng, giường, thiết bị và nhân lực | Phân biệt cấu hình với chỉ định đã duyệt. Kiểm lịch và ràng buộc nguồn lực. |
| Hệ thống | Xác thực, phiên, phân quyền, nhật ký và cấu hình | Thử mất mạng, thay đổi quyền giữa các trạm và đăng xuất ở máy chung. |

Căn cứ tùy chỉnh [tệp 5, 26:40–28:15, 30:00–32:30 và 56:10–57:30](../requirements/oc07-2026-12-22/5.md), [W2 và W5–W9](../requirements/oc07-web-review.md), [đối chiếu W9](evidence/oc07-w9-delivery.md) và [giới hạn sử dụng dữ liệu](yhct-vietnam.md). W9 hỗ trợ sao chép thủ công. Chưa xác nhận tương thích với hệ thống đích.

## Phần để sau và phần chờ kiểm

[OpenSpec](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) có 187 mục đã đánh dấu trong 260 mục. **73 mã còn mở** được phân một lần theo công việc cần làm tiếp.

| Số mã | Xử lý | Người thực hiện tiếp |
| ---: | --- | --- |
| 10 | Chốt quy trình, mẫu ẩn danh, hồ sơ tải và người ký | Đại diện cơ sở, chủ hệ thống, người duyệt G2 và G3 |
| 10 | Thiết bị thật, hai mạng, tải theo ngưỡng đã duyệt và UAT | Sáu vị trí và người phụ trách đo |
| 14 | Hạ tầng đích tách riêng, chứng thư, sao lưu, [OneDrive tổ chức](evidence/oc07-onedrive.md) và phục hồi | Vận hành và chủ giữ khóa |
| 4 | Phần áp dụng của 1.14, 8.15, 1.20, 8.20 cần mẫu thật đã ẩn danh, luồng W9, kiểm liên kỳ và đầu nhận | Người phụ trách Hồ sơ cùng cơ sở |
| 13 | Đã kiểm phần áp dụng trên local. Phần còn lại để cùng đợt tính công hoặc căn cước | Chủ dự án mở lại khi đủ điều kiện |
| 19 | Hoãn toàn mục gồm 17 về giá, tính công, phân bổ và báo cáo giá trị, 2 về QR và lưu ảnh căn cước | Chủ dự án duyệt phạm vi mới |
| 3 | 9.4 quyết định G6, 9.5 chuyển đổi có phép, 9.6 đánh giá G7 sau vận hành | Người có thẩm quyền từng mốc |

**38 mã còn cần bằng chứng cho phần áp dụng** gồm 34 mã hiện trường và 4 mã hỗn hợp. Trong [17 mục hỗn hợp](evidence/oc07-mixed-audit.md), chỉ phần hoãn của từng mã nằm ngoài đợt này. Không bỏ cả mã, không cộng lại 17 lần và không đóng mục từ kết quả cục bộ. Vật tư y tế cũng để sau, không phát sinh mã mới. Tạm hoãn thử SSD riêng trên VPS dùng chung. Vẫn phải chứng minh khả năng sao lưu và khôi phục ở hạ tầng đích.

## Kiểm lại trước 9.4

1. Chạy `npm run review:scope` từ gốc dự án để đối chiếu [sổ theo mã](evidence/oc07-local-queue.md), [sổ hiện trường](evidence/oc07-onsite-remaining.md) và bảng 17 mục với OpenSpec. Dừng nếu mã thiếu, lặp, phân loại mâu thuẫn hoặc thiếu nội dung đối chiếu. Báo cáo chỉ đọc, `releaseDecision` luôn để trống.
2. Ghi người phụ trách và kết quả theo [phiếu thử](evidence/oc07-gates-trial.md). Theo [1.2A và 1.6A](oc07-gates-local.md), đo thăm dò trên hạ tầng đích trước, duyệt ngưỡng rồi chạy lượt nghiệm thu độc lập. Không dùng máy phát triển để chốt cấu hình VPS.
3. Đối chiếu SHA, biên bản G5, danh mục gói CI và lô migration của đúng bản sẽ thử. Nếu thay bản, chạy lại kiểm tra cho bản mới. Theo [LAN-06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), ghi thiếu sót, rủi ro, chủ xử lý, khả năng hoàn tác và quyết định có thẩm quyền trước khi cho phép 9.5.
