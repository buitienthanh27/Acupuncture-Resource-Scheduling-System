# ADR-0005 · Căn cứ tính giá cho từng lần thực hiện

## Status

Accepted

01/01/2027 · [1.17A](../../../../Docs/process/oc07-gates-local.md) duyệt phương án ghi căn cứ theo từng lần. Chấp nhận kiến trúc, vẫn chờ tải, mức trễ và đối soát trên đích trước nghiệm thu. Các ghi chú bên dưới phản ánh quá trình trước quyết định này.

28/12/2026 · [Chủ dự án chọn 1.11A](../../../../Docs/process/oc07-gates-local.md). Tạm hoãn cả tính công, phân bổ và báo cáo giá trị. Bảo toàn căn cứ hiện có khi nâng cấp. Không tự mở quyền.

31/12/2026 · Sau 1.6A, mở lại [kiểm local theo hợp đồng](../../../../Docs/process/evidence/oc07-service-values.md) cho công khám, giá dịch vụ và phân bổ. Giữ Proposed đến khi G3 rà phiên bản, dữ kiện nguồn, khóa và mức tải theo 1.17.

01/01/2027 · [Đối chiếu số lần đổi người và hai phía mốc giá](../../../../Docs/process/evidence/oc07-image-restore-values.md). Đã kiểm sổ A và C khi tắt báo cáo, đọc lại sau phục hồi và giữ nguyên giá đến khi xác nhận điều chỉnh. Dữ liệu giả và phép đo local chưa thay cho G3.

OC-07 · 22/12/2026 · [Nguồn quyết định](../../../../Docs/requirements/oc07-decisions.md) · [Hợp đồng](../design.md)

## Context and Problem Statement

RPT-02 có nhiều dòng khi một thủ thuật có nhiều người. POS-20–22 cần định giá một lần, phân bổ trước lọc và tái lập kết quả khi đổi giá, người thực hiện hoặc trạng thái hiển thị.

## Considered Options

- Nhân giá hiện tại với các dòng Excel ngày. Dễ nhân đôi, mất căn cứ quá khứ và bỏ công khám.
- Tính lại mọi dữ kiện lịch sử cho mỗi lần đọc. Ít ghi hơn nhưng khó chứng minh phiên bản đã xuất và chi phí truy vấn tăng theo lịch sử.
- Ghi căn cứ theo loại và ID lần khám hoặc thực hiện, giữ phiên bản và điều chỉnh có lịch sử, tổng hợp theo kỳ khi đọc.

## Decision Outcome

Chọn phương án ba. Clinical cung cấp giờ thực, trạng thái hoàn tất và đoạn tham gia, catalog sở hữu giá và phiên bản, reporting ghi căn cứ qua cổng trong giao dịch chung. Phân biệt chưa có giá, giá 0 và chưa phân bổ. Lưu dẫn chiếu nguồn đã kiểm cùng phiên bản chính sách kể cả khi báo cáo tắt. Chi tiết theo người tính từ toàn bộ lần thực hiện trước lọc. Bổ sung hoặc sửa giá đã xác nhận tạo lịch sử mới, đánh dấu từng khoảng đã xuất bị ảnh hưởng. Không biến giá trị thành khoản thu.

W8A đã chọn tính từng lần khám thật. Theo POS-31, nếu tiền máy đã nằm trong thủ thuật thì không cộng lại. Khi định giá riêng cần ID lần dùng máy, giá theo thời điểm và nguồn xác nhận. Tách giá trị thực hiện, điều kiện tính khoản ở hệ thống ngoài và thực thu. Không sinh công khám từ xác minh giấy hay xuất hồ sơ.

### Consequences

- Đối soát Dashboard với bảy trang tính và lịch sử chỉnh. Không phụ thuộc file đã giao hoặc ngày xuất.
- Tăng dữ kiện cần bảo vệ và đối chiếu khi sửa hồi tố. Ghi theo mã nguồn và phiên bản trong giao dịch hoàn tất, khóa và kiểm lại khi sửa. Dùng giá, chế độ theo giờ bắt đầu thực, kỳ báo cáo theo ngày hoàn tất. Kiểm nguồn giá công khám, quyền, đối soát và khả năng nâng cấp trên quy mô đích. Đo truy vấn theo kỳ, thử mất phản hồi, giao dịch hỏng và phục hồi theo LAN-04/05.

31/12/2026 · G2 đã chốt riêng hai trường hợp. Khi sửa giờ sang mốc giá khác, giữ giá cũ cho đến khi đối chiếu và xác nhận riêng. Khi đồng hạng mà người hoàn tất không thuộc nhóm dẫn đầu thì giữ chưa phân bổ. [Bản thử PostgreSQL và Chrome](../../../../Docs/process/evidence/oc07-service-prices-web.md) lưu nguồn ban đầu, dữ liệu đã đính chính, thay đổi giá và phiên bản kỳ xuất. Tại thời điểm thử, ADR còn là Proposed.
