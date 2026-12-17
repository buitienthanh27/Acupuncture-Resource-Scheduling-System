# ADR-0004: Cho phép nhiều phiên đăng nhập của cùng tài khoản

## Status

Accepted

Ngày ghi 02/12/2026, Asia/Bangkok. Chủ dự án chọn “6. A”: một tài khoản có thể đăng nhập đồng thời trên PC và điện thoại, từng phiên được quản lý/thu hồi riêng. Nguồn tại [ARCH-REVIEW-Q02-Q08-20261202](../../../../Docs/process/records.md#arch-review-q02-q08-20261202).

## Context and Problem Statement

ClinicFlow có workspace trung tâm và Mobile tùy chọn. Cần xác định đăng nhập ở thiết bị khác có bắt buộc chấm dứt phiên cũ hay không.

## Considered Options

- A: Nhiều phiên cho cùng tài khoản, định danh/thu hồi theo từng phiên.
- B: Chỉ một phiên, đăng nhập mới kết thúc phiên cũ.

## Decision Outcome

Chọn A. Giữ một bản ghi user_sessions cho từng phiên; đăng nhập ở thiết bị mới không tự kết thúc phiên khác. Logout kết thúc phiên hiện tại. Các phiên vẫn kiểm user active/current permissions; khóa tài khoản hoặc thay đổi quyền áp dụng cho mọi phiên bị ảnh hưởng theo contract Auth/SSE.

Một danh tính có nhiều phiên không tạo nhiều hồ sơ nhân viên hay quyền chuyên môn mới. Chống gửi lặp và xác nhận cùng công đoạn vẫn dùng command identity/state/version hiện hành. Chính sách timeout được chốt ở lượt tiếp theo tại [ADR-0007](0007-server-enforced-login-expiry.md): absolute10h/idle30m; không thay lựa chọn nhiều phiên của ADR này.

### Consequences

- Good: Người dùng có thể dùng PC và Mobile mà không làm mất phiên của nhau; thu hồi đúng phiên khi cần.
- Bad: Phải kiểm thử thu hồi/logout và nhiều thiết bị, không coi logout một thiết bị là logout tất cả.
- Follow-up: NFR-03 kiểm hai phiên, logout một phiên, disable user/đổi quyền trên các stream đang mở; execution Not Run.
