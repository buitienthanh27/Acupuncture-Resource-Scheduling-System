# OC-07 · Chuẩn bị Hệ thống và dọn bản Windows

Ngày 23/12/2026, Windows, nhánh main tại `053ded3` kèm thay đổi cục bộ chưa commit. [Quyết định B/A/B](../current.md#oc07-system) · [Việc 0.1–0.5](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md#hệ-thống-trước-các-module-nghiệp-vụ).

| Kiểm tra | Kết quả |
|---|---|
| Kích thước AGENTS + OpenSpec config | 58.905 → 4.420 byte. Đo tệp, không ước lượng token. README và sổ hiện hành đọc riêng khi cần. |
| Lịch sử | Kiểm SHA-256 trước chuyển, đối chiếu nội dung ngoài đường dẫn sau chuyển. Sổ cũ và 9 báo cáo khớp, 170/170 mốc và 1.378/1.378 đích tệp hợp lệ. |
| `openspec validate --all --strict --json --no-interactive`, `openspec schema validate intent-driven --json`, `openspec doctor --json`, `node scripts/check-process.mjs` | 12/12 đặc tả và thay đổi, schema hợp lệ, doctor thành công, 9/9 kiểm tra quy trình. Kế hoạch 51/242, giữ mở cả năm việc mới. |
| `npm run preflight`, Vitest OC-07 | 30/30 qua ở `oc07-positions.test.ts`, `oc07-web-sessions.test.ts` và `oc07-web-access.test.ts`. PostgreSQL cục bộ, dữ liệu giả. |
| `npm run test:web` sau khi dọn | Chromium 159, 21 trang, ba vai trò quầy hiện có, 1440×900 và 1024×768. Kiểm F5, hai phiên, Excel, SSE và đăng xuất. Có cảnh báo build về chỉ thị use client. |
| Kiểm phụ thuộc | npm dry-run phân giải được jsonwebtoken 9.0.3 và @types/jsonwebtoken 9.0.10. Manifest và lockfile không đổi sau dry-run. |

Đã dọn 50 gói thử, 12 bộ cài, 10 thư mục chương trình không hoạt động, 12 hồ sơ Electron thử và 3 thư mục build Windows. Tổng kích thước tệp đã xóa 41.867.023.432 byte. Bản bảo trì tạm đã dọn riêng sau khi đối chiếu đủ 4.799 tệp với manifest.

Ứng dụng cũ đã thoát. Bộ gỡ trả mã 1. Kiểm độc lập phát hiện ca đã hết giờ nhưng cờ tiếp nhận còn OPEN, trong khi bộ gỡ yêu cầu PAUSED. Không sửa CSDL để ép qua điều kiện này. Không còn tài nguyên đang giữ hay điều trị đang chạy. Giữ nguyên lượt đang chờ. Công cụ sao lưu vật lý cục bộ đã tạo và xác minh bản mới đúng dataset và epoch, có 3 bản trong danh sách. Chưa thử phục hồi. Yêu cầu UAC cho thao tác gỡ đăng ký Windows bị hủy trước khi chạy. Dịch vụ ClinicFlowPG18 vẫn Running, còn mục khởi động và thư mục chương trình. Không xóa thư mục phục vụ dịch vụ. Giữ nguyên dữ liệu, khóa và kho sao lưu.

**Chưa kiểm** đăng nhập chung bằng JWT, xoay refresh, mẫu vai trò động, quyền theo vị trí sau thay đổi và trạng thái sau gỡ hoàn tất. Các kết quả trên chỉ xác nhận mốc trước triển khai.
