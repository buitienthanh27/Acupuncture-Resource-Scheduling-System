# ADR-0008: Owner Admin cấp hoặc reset mật khẩu tạm

## Status

Accepted

Ngày ghi 02/12/2026, Asia/Bangkok. Chủ dự án chọn “11. A”: Owner/Admin cấp hoặc reset mật khẩu tạm, người dùng phải đổi lại. Nguồn tại [ARCH-REVIEW-Q07-Q11-20261202](../../../../Docs/process/records.md#arch-review-q07-q11-20261202).

## Context and Problem Statement

MVP dùng tài khoản nội bộ. Cần chốt quy trình cấp/khôi phục mật khẩu, thay vì tự mở tích hợp email reset cho người dùng.

## Considered Options

- A: Owner/Admin cấp/reset qua quy trình nội bộ, bắt đổi mật khẩu tạm.
- B: Người dùng tự khôi phục qua liên kết email.

## Decision Outcome

Chọn A. Mật khẩu tạm chỉ hiển thị cho người được phép tại lúc cấp/reset và được lưu dạng hash; không đưa secret vào audit/log hoặc cached idempotency response. Cấp lại sau mất phản hồi phải tạo credential mới và vô hiệu hóa cái cũ.

Tài khoản phải đổi mật khẩu dùng phiên có phạm vi hạn chế: chỉ đọc trạng thái xác thực tối thiểu, đổi mật khẩu của mình và logout; chưa được đọc dữ liệu bệnh nhân/board hoặc mở các stream nghiệp vụ. Reset/đổi mật khẩu làm các phiên cũ mất hiệu lực; hoàn tất đổi mật khẩu cần xác thực lại bằng mật khẩu mới theo thiết kế Auth.

Bổ sung03/12/2026 theo câu12A: mật khẩu tạm có hạn24 giờ từ lúc cấp/reset theo server time, bắt đổi trước nghiệp vụ. Phiên hạn chế cũng không được vượt temporary_password_expires_at; tại đúng hạn từ chối và yêu cầu Owner/Admin cấp lại. Quyết định này giải quyết phần TTL để mở tại bản ngày02/12. Email cảnh báo vận hành ở câu 10 là luồng riêng, không tự bật self-service password reset.

### Consequences

- Good: Khớp quy trình tài khoản nội bộ, không phụ thuộc email khôi phục cho nhân viên.
- Bad: Owner/Admin chịu trách nhiệm cấp lại và giao credential qua quy trình phù hợp; cần guard khi chưa đổi mật khẩu.
- Follow-up: Bổ sung fields trong bảng users hiện có, Use Cases/reset/change/activity routes và UI/test; vẫn giữ 26 bảng.

Tham khảo kiểm soát phiên hạn chế/thu hồi sau khôi phục: [OWASP Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

### Bổ sung ngày 16/12/2026 theo [46A và 53A](../../../../Docs/process/records.md#arch-review-q34c-q43-q54-20261216)

Giữ quy trình mật khẩu tạm cho tài khoản không có vai trò Owner. Khi bàn giao bộ dữ liệu mới, Owner trực tiếp đặt mật khẩu và nhận mã khôi phục tài khoản dùng một lần. Không cấp qua Admin, không thể lách qua thay vai trò. Thu hồi phiên khi khôi phục, không tái dùng mã từ bản sao cũ. Mã tài khoản tách khỏi khóa giải mã. Kiểm theo SEC-05/06.

### Bổ sung 62A ngày 16/12/2026

[Chủ dự án chọn 62A](../../../../Docs/process/records.md#arch-review-q60-q66-20261216). Bộ cài cấp quyền một lần cho phiên bàn giao trên máy có bộ dữ liệu mới đã xác minh. Owner cần có mặt và tự đặt mật khẩu. Phương án 62B cho phép bàn giao sau bằng mã kích hoạt riêng nhưng phát sinh thêm bí mật cần quản lý. Giữ mã khôi phục tài khoản tách khỏi quyền khởi tạo. SEC-06 kiểm hai yêu cầu đồng thời, mất phản hồi và không phát lại sau cài lại.
