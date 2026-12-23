# ClinicFlow Web

Dùng Node.js 24.21.0, npm 12.2.2 và Docker Desktop ở chế độ Linux containers. Từ thư mục dự án, chạy PowerShell.

```powershell
npm.cmd ci
npm.cmd run web
```

Chỉ cần `npm.cmd ci` khi cài lần đầu hoặc khi thay lockfile. Lệnh web tạo hoặc giữ `.env`, khởi động PostgreSQL 18, build và in địa chỉ cùng mật khẩu thử của lần chạy. Dùng dữ liệu giả trong schema riêng của `clinicflow_test`. Nhấn Ctrl+C để dọn schema. Dừng dịch vụ kiểm thử bằng `npm.cmd run db:stop`. Giữ nguyên mật khẩu của volume đã tạo.

Mở [localhost:5173/login](http://localhost:5173/login). Dùng mật khẩu thử in trong terminal. Không nhập dữ liệu thật.

| Tài khoản | Phạm vi |
|---|---|
| `owner`, `admin`, `leader` | Chủ phòng khám, Quản trị viên, Điều phối viên quầy |
| `reception`, `dispatch`, `doctor` | Tiếp nhận, Điều phối, Bác sĩ |
| `guide`, `tech`, `records` | Hướng dẫn, Kỹ thuật viên, Hồ sơ |

Để thử hai người đồng thời, mở một cửa sổ thường và một cửa sổ riêng tư. Các tab cùng hồ sơ dùng chung phiên. Tài khoản `doctor` có thể chuyển sang Hồ sơ ngay tại danh sách công việc. [Phạm vi đã kiểm và API mẫu vai trò](Docs/process/evidence/oc07-system-web-2026-12-23.md).

## Thử Hệ thống

Đăng nhập `owner` rồi mở [Hệ thống](http://localhost:5173/users). Thử tạo một mẫu cho Hướng dẫn, gán cho `guide` đang đăng nhập ở cửa sổ riêng tư và quan sát phiên cũ bị thu hồi. [Cấu hình](http://localhost:5173/settings) có lịch tuần, ngày nghỉ và ví dụ cách tính kỳ. [Phiên đăng nhập](http://localhost:5173/sessions) dành riêng cho Chủ. Tài khoản thử và thay đổi chỉ tồn tại trong lần chạy này.

[Xem đánh giá Stitch](Docs/design/stitch/oc07-system-review.md) và [phạm vi đã kiểm](Docs/process/evidence/oc07-system-ui.md).

[Bố cục trên thiết bị hẹp và thử mất mạng](Docs/process/evidence/oc07-system-responsive.md). Cổng thử chỉ mở tại máy này. Để xem ở chiều ngang điện thoại, dùng chế độ mô phỏng thiết bị trong trình duyệt. Chọn menu Hệ thống phía trên để đổi trang.

## Kiểm tra

| Lệnh | Phạm vi |
|---|---|
| `npm run lint` và `npm run typecheck` | Kiến trúc và TypeScript |
| `npm test` | Unit, HTTP và component |
| `npm run test:pg` | PostgreSQL trong môi trường thử |
| `npm run test:web` | Trình duyệt trên web local |
| `npm run test:system` | Tài khoản, mẫu, phiên, lịch, cấu hình, nhật ký và tương tác trình duyệt |
| `npm run test:layout` | 18 trạng thái ở 21 kích thước, chạm và xoay màn hình |
| `npm run test:reconnect` | Sai đích, mất mạng, khôi phục nháp đúng phiên và xung đột |
| `npm run test:roles` | Sáu vị trí trên cùng website, đổi quyền và thu hồi phiên |
| `npm run test:flow` | Luồng nghiệp vụ OC-07 qua API |

## Tra cứu

- [Quyết định hiện hành](Docs/process/current.md) và [phạm vi website](Docs/requirements/oc07-web-review.md)
- [OpenSpec OC-07](openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md) và [kiến trúc VPS](Docs/architecture/08-web-vps.md)
- [Quy trình kiểm tra và bàn giao](Docs/process/handbook.md)

Mã Windows còn dùng để kiểm tra hồi quy. Không xóa toàn bộ `tmp` vì dịch vụ PostgreSQL của bản Windows vẫn dùng một thư mục trong đó.
