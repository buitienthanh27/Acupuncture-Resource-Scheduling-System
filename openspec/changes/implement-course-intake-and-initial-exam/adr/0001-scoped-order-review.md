# ADR-0001 · Duyệt lại phần chỉ định bị ảnh hưởng

## Status

Accepted

Chủ dự án chọn 71A và 72A tại [lượt 67–74](../../../../Docs/process/records.md#arch-review-q67-q74-20261216). Kết quả triển khai chưa kiểm.

## Context and Problem Statement

Một chỉ định có nhiều mục và nhiều loại xác nhận. Sau khi sửa nội dung hoặc rút thủ thuật, quyết định cũ không tự chứng minh phần mới còn hợp lệ. Lượt đang thực hiện có thể bao gồm cả phần đã làm, đang làm và chưa bắt đầu.

## Considered Options

- Cho làm tiếp theo bản cũ khi ngừng vì lý do hành chính.
- Yêu cầu duyệt lại toàn bộ mỗi khi sửa.
- Giữ phần chưa bắt đầu bị ảnh hưởng và duyệt lại theo phạm vi, mở rộng toàn chỉ định khi chưa phân định được.

## Decision Outcome

Chọn phương án cuối. Clinical-operations lưu phiên bản chỉ định và bằng chứng gắn mục, các phụ thuộc, người duyệt, nguồn, lý do và thời gian. Catalog là nguồn hiệu lực. Khi giao việc và bắt đầu phải đối chiếu lại phiên bản và phạm vi qua cổng công khai. Không tự đổi, xóa hoặc cho phép làm thủ thuật đã ngừng chỉ vì có xác nhận cũ.

### Consequences

Giảm duyệt lặp nhưng phải chứng minh phần còn giữ không bị tác động. Khi không rõ, duyệt lại toàn chỉ định trước khi cho tiếp tục phần chưa bắt đầu. Giữ nguyên thực tế đã ghi. Không tự dừng điều trị, xóa lịch sử, nhận lại giường hay giải phóng tài nguyên. Kiểm INT-11, DSP-02/06 và EXE-04.
