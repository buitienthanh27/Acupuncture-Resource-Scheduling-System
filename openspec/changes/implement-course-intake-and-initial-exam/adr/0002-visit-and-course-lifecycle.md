# ADR-0002 · Tách lượt từng ca khỏi liệu trình và việc đã thực hiện

## Status

Accepted

Chủ dự án chốt nguyên tắc tại [lượt 75–82](../../../../Docs/process/records.md#arch-review-q75-q82-20261216). Chi tiết lưu trữ là thiết kế đề xuất trong [Database LLD](../../../../Docs/architecture/02-database-lld.md), chưa thực thi.

## Context and Problem Statement

Người chờ buổi sáng có thể quay lại buổi chiều. Tạm vắng trong ca cần giữ thứ tự nhưng hẹn lại không giữ chỗ. Kết thúc khám có thể xảy ra trước khi có đầy đủ chỉ định. Giờ tiếp xúc giường có thể sớm hơn giờ bắt đầu thủ thuật.

## Considered Options

- Giữ lượt và mốc chờ qua ca, cho phép mở nhiều liệu trình và yêu cầu khám lại khi thiếu thông tin.
- Đóng lượt chờ có xác minh rồi nhận lượt mới, bảo toàn một liệu trình mở và lưu riêng các mốc thực tế.

## Decision Outcome

75A–79A chọn cách thứ hai. Một người có tối đa một liệu trình mở và một lượt hoạt động. Khóa bệnh nhân và kiểm các ràng buộc duy nhất trong 030. Cùng ca giữ vị trí theo INT-09. Khác ca cần xác minh, kết thúc chờ có lý do rồi nhận lượt mới theo INT-12. Không tự nhả việc thật. Lưu tiếp xúc trên đoạn giường trong 040, có thể ghi cùng lần bắt đầu. Chưa biết tình trạng thì phải xác minh.

Y lệnh ngoài có thể chờ chuyên môn xác minh mà không giữ bàn. Kết thúc khám có thể trả bàn và người sau đệm khi chưa có gói hoặc số buổi. Lưu kết quả một lần, bổ sung có quyền và lịch sử, không tạo khám trùng. Chỉ vào hàng giường khi đủ điều kiện.

### Consequences

Cần tách điều kiện hiện diện, cửa nhận, kết quả khám và điều kiện điều trị. Kiểm đồng thời trên 030/031, 040 và hiệu lực khi chuyển ca qua INT-02/03/09/12, DSP-02/12, EXE-02/03. Lượt đã đóng vẫn truy vết được trong báo cáo.

### Đối chiếu [ngày 17/12/2026](../../../../Docs/process/records.md#arch-review-q103-q108-20261217)

103A và 104A. Tách quyền xác nhận vượt theo lượt có lý do khỏi quyền đóng đợt. Chỉ EXAMINER hoặc MEDICAL_LEAD kết thúc khi không còn lượt, dọn hoặc kết quả chờ. Giữ số thực, người đóng, thời điểm và lịch sử. Khóa cùng thứ tự với tiếp nhận và ghi nhận buổi. Thử INT-14/16.
