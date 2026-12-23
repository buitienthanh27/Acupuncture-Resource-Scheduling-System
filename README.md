# ClinicFlow Web

Dùng Node.js 24.21.0, npm 12.2.2 và Docker Desktop ở chế độ Linux containers. Từ thư mục dự án, chạy PowerShell.

```powershell
npm.cmd ci
npm.cmd run web
```

Chỉ cần `npm.cmd ci` khi cài lần đầu hoặc khi thay lockfile. Lệnh web tạo hoặc giữ `.env`, khởi động PostgreSQL 18, build và in địa chỉ cùng mật khẩu thử của lần chạy. Dùng dữ liệu giả trong schema riêng của `clinicflow_test`. Nhấn Ctrl+C để dọn schema. Dừng dịch vụ kiểm thử bằng `npm.cmd run db:stop`. Giữ nguyên mật khẩu của volume đã tạo.

**Chuyển đổi OC-07** · Đích là [một trang đăng nhập](http://localhost:5173/login) cho mọi vai trò. Trong thời gian chuyển đổi, dùng địa chỉ và tài khoản thực tế in trong terminal. Xem [trạng thái triển khai](openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Không nhập dữ liệu thật.

## Kiểm tra

| Lệnh | Phạm vi |
|---|---|
| `npm run lint` và `npm run typecheck` | Kiến trúc và TypeScript |
| `npm test` | Unit, HTTP và component |
| `npm run test:pg` | PostgreSQL trong môi trường thử |
| `npm run test:web` | Trình duyệt trên web local |
| `npm run test:flow` | Luồng nghiệp vụ OC-07 qua API |

## Tra cứu

- [Quyết định hiện hành](Docs/process/current.md) và [phạm vi website](Docs/requirements/oc07-web-review.md)
- [OpenSpec OC-07](openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md) và [kiến trúc VPS](Docs/architecture/08-web-vps.md)
- [Quy trình kiểm tra và bàn giao](Docs/process/handbook.md)

Ứng dụng Windows và các bản thử nhiều cổng là tài liệu lịch sử. Chỉ mở khi cần đối chiếu hồi quy.
