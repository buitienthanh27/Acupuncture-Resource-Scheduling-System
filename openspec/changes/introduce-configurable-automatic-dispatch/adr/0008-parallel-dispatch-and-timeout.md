# ADR-0008 · Xét lịch đồng thời và giới hạn tìm kiếm

## Status

Accepted

Theo [quyết định 83–89](../../../../Docs/process/records.md#arch-review-q83-q89-20261216). Phạm vi chấp thuận là quy tắc nghiệp vụ. Kiểm chứng thực thi vẫn Not Run.

## Context and Problem Statement

Nếu chốt ngay người quen cho khách đầu thì có thể chặn khách thứ hai dù cả hai có thể bắt đầu ngay. Worker giới hạn thời gian có thể trả về một lịch hợp lệ trước khi duyệt hết ứng viên.

## Considered Options

- Xếp từng người theo lịch sử trước khi xét các giường khác.
- Xét nhiều giường, bảo vệ người trước và ưu tiên lịch sử giữa các lịch tương đương.
- Khi hết thời gian có thể chốt lịch đã kiểm hoặc yêu cầu duyệt.

## Decision Outcome

83A chọn xét chung. Không được làm người tới trước chậm hơn hoặc tự bỏ qua người chưa xét đủ. 88A+B được diễn giải theo chế độ đang áp dụng. Auto chốt sau kiểm tra lại, Gợi ý chờ người có quyền duyệt. Không phát hai lệnh. Khi chế độ hoặc dữ liệu thay đổi thì tính lại. Dự báo theo 89A và mô phỏng chỉ đọc.

### Consequences

Giữ cả người mới đủ điều kiện trong tập ứng viên. Kiểm thứ tự, chi phí chờ, bằng chứng khả thi, ghi nguyên tử khi bắt đầu cùng giờ và thử hết thời gian. Không coi kết quả tốt nhất tìm được là tối ưu. Kiểm DSP-06/10/11/13/17, SIM-02/04/05.
