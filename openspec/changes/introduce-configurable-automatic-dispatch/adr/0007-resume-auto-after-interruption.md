# ADR-0007 · Xác nhận trước khi Auto tiếp tục sau khi ứng dụng dừng bất thường

## Status

Accepted

Chủ dự án xác nhận tại [lượt 60–66](../../../../Docs/process/records.md#arch-review-q60-q66-20261216) ngày 16/12/2026. Quyết định 66B áp dụng cho thiết kế. Kiểm chứng thực thi vẫn Not Run.

## Context and Problem Statement

Trong thời gian mất điện, nguồn lực thực tế có thể khác trạng thái đã ghi. Đăng xuất trong khi ứng dụng vẫn chạy đã có quyết định riêng ở câu 52.

## Considered Options

- 66A. Gán ngay khi kết nối lại.
- 66B. Giữ chế độ và công việc, chờ người trực xác nhận trước khi Auto gán mới.
- 66C. Luôn thực hiện quy trình đối chiếu như sau phục hồi backup.

## Decision Outcome

Chọn 66B. Sau lần dừng bất thường, chặn Auto gán mới tới khi người trực có quyền xác nhận. Đọc lại trạng thái và kiểm điều kiện như một lần xét mới. Giữ dữ liệu, ca và chế độ, không tự bắt đầu, kết thúc hoặc nhả trạm. Không tự thực hiện quy trình phục hồi.

### Consequences

Quầy cần một xác nhận có chủ đích. Tránh bỏ qua khi đăng xuất, đổi chế độ hoặc mở lại lần nữa. Nếu thực sự phục hồi, OPS-05 luôn ưu tiên. Xem DSP-05, EXE-08 và OPS-07.

### Bổ sung theo 67A ngày 16/12/2026

[67A](../../../../Docs/process/records.md#arch-review-q67-q74-20261216) dùng dispatch:mode của Owner, Admin và Leader. Không bổ sung quyền riêng cho Điều phối viên. Xác nhận không tự gán, chỉ cho phép xét lại.

### Đối chiếu [ngày 17/12/2026](../../../../Docs/process/records.md#arch-review-q103-q108-20261217)

Kiểm FND-13-S4 và DSP-05-S13. Dấu đóng bất thường ngoài CSDL chỉ dùng phát hiện. Khi đã xác minh dữ liệu, cờ auto_resume_required ở 010 giữ yêu cầu xác nhận qua các lần thoát sạch tiếp theo. Không dùng thao tác tiếp tục Auto để gỡ chặn phục hồi.
