# ADR-0006: Dự báo cuối ca read-only theo profile

## Status

Accepted

Ngày ghi03/12/2026, Asia/Bangkok; DEC-PRODUCT-042 và câu21–24 tại [records](../../../../Docs/process/records.md#arch-review-q12-q27-20261203). Chấp thuận hành vi/cách tách kết quả; thuật toán, ngân sách và cache là chi tiết cần review/đo.

## Context and Problem Statement

Điều phối cần biết khả năng phục vụ thêm trước hết ca, nhưng chưa biết bệnh nhân mới làm gói nào. Tổng giường chia thời lượng trung bình bỏ qua khám, máy, kỹ năng, giám sát và người đã chờ.

## Considered Options

- Một con số cố định hoặc thời lượng trung bình: dễ hiểu nhưng không phản ánh constraints.
- Ước tính theo profile gói/cơ cấu và tỷ lệ khám, snapshot thật, validator và assumptions: có căn cứ, cần tính toán/hiển thị độ bất định.
- Tự giữ chỗ hoặc đóng nhận khi dự báo0: thay đổi vận hành trái câu24A.

## Decision Outcome

Chọn profile read-only trên toàn thời gian còn lại của ca. Giữ việc hiện có, xét queue trước và tách waiting/feasible/unserved/additional; thiếu dữ liệu có nhãn riêng. Điều phối chọn mix/tỷ lệ khám, giả định hiển thị; dùng worker qua port và không ghi DB. Dự báo0 trước cutoff chỉ cảnh báo. Kết quả mang asOf/epoch/revision/config/profile; chỉ nói tối đa đã chứng minh khi có cận trên hợp lệ trùng nghiệm. Không gọi best-found là tối ưu toàn cục hoặc thêm BKPI thứ12.

### Consequences

- Good: Tránh đếm người đang chờ thành khách nhận thêm, phản ánh khám/đệm/vệ sinh và guard thật.
- Bad: Kết quả thay đổi theo thời gian/nguồn lực; unknown release hoặc chỉ định thiếu làm độ tin cậy giảm.
- Follow-up: DSP-11/12, Dashboard và [fixtures](../../../../Docs/requirements/shift-intake-and-capacity-forecast.md#5-ví-dụ-và-kiểm-tra-biên); không có runtime proof.
