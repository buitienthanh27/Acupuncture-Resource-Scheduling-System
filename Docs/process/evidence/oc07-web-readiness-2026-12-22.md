# OC-07 · Kiểm tra trước khi triển khai web, 22/12/2026

**Mốc kiểm 1.1 · LAN-06-S1**. Thư mục dự án trên Windows, múi giờ Việt Nam. Đầu phiên có một worktree, nhánh main, HEAD và main cùng `834a93d9c45b12795e3bc5b769adba7155fb3cb7`, trước origin/main 7 commit theo dữ liệu Git cục bộ. Không fetch. Node 24.21.0, npm 12.2.2, OpenSpec 2.0.0.

## 1. Phân định thay đổi

Lệnh kiểm tra là `git status -sb --untracked-files=all`, `git worktree list`, `git rev-parse main`, `git diff --cached --name-only`, `git diff --numstat main` và `git ls-tree -r main -- openspec/changes/enable-multi-workstation-clinic-workflow`.

| Mốc trước sửa | Kết quả | Xử lý |
|---|---|---|
| Git | 84 tệp đã sửa, 48 tệp chưa track, index trống. Main có 0/12 tệp trong thư mục change. | Chưa có revision kế hoạch trên main lúc kiểm. CLI đọc được change từ thư mục làm việc. |
| Công việc có sẵn | 26 tệp src, 7 tests, 14 scripts, một tệp packaging, hai tệp npm. Tài liệu cũ lẫn trong records, một số tệp OC-01–06 và AGENTS. | Giữ nguyên việc của phiên trước. Git không xác định người đang giữ thay đổi chưa commit. Không kết luận chỉ có một người làm từ số worktree. |
| Tệp ngoài kế hoạch | 10 bản ghi âm gốc và một video hướng dẫn đang chưa track. | Không đưa vào mốc tài liệu, không chuyển ra ngoài. Chỉ dùng bản trích đã lược thông tin cá nhân. |
| Phạm vi phiên này | [Bảng W1–W9](../../requirements/oc07-web-review.md), [VPS](../../architecture/08-web-vps.md), phạm vi web trong tài liệu, OpenSpec, truy vết và kiểm chứng. | Codex chịu trách nhiệm sửa phần này theo yêu cầu. Giữ mốc OC-01–06 khi chạy một máy. |

## 2. Kiểm tra nền cục bộ trước thay đổi mã

| Lệnh | Kỳ vọng | Kết quả |
|---|---|---|
| `npm.cmd run typecheck` | TypeScript hợp lệ | Exit 0 |
| `npm.cmd run lint` | Giữ 5 tầng và 3 chủ sở hữu | Exit 0, 139 tệp theo kiểm tra kiến trúc |
| `npm.cmd test` | Hồi quy unit, HTTP và frontend | Exit 0, 39 tệp, 311 bài đạt |

Đây là kiểm tra working tree có thay đổi trước phiên. Không có bằng chứng phát hành mới, cơ sở dữ liệu thật, hai mạng, cron, sao lưu từ VPS, khôi phục hoặc UAT. Các kết quả đó vẫn **Not Run**.

## 3. Dữ kiện cần giữ khi chuyển đổi

| Dữ kiện từ mã hiện hành | Hành động và tiêu chí |
|---|---|
| [Quyền](../../../src/backend/domain/identity/permissions.ts) có 44 quyền dùng toàn bộ danh sách roles và 11 quyền quản lý. | Tách quyền của ba vai trò quầy trước khi thêm vị trí. Kiểm 55 quyền cho từng vai trò cũ, lần lượt từ chối vai trò mới chưa được cấp. Thử quyền ghi hộ có căn cứ theo W6B. |
| [Vòng đời](../../../src/backend/main.ts) dừng theo tín hiệu của Electron khi khởi động bằng IPC. | Web từ xa phải độc lập với từng tab và không mở khóa khôi phục từ API người dùng. |
| [Lịch hiện tại](../../../src/backend/domain/resources/calendar.ts) có múi giờ, mốc ngừng nhận và khung giờ. [Use case](../../../src/backend/application/use-cases/resources/catalog.ts) đã có lệnh quản lý lịch, quyền và phiên bản. | Mở rộng lịch hiện có với ngoại lệ theo ngày. Tách cách tính kỳ khỏi ngày được xếp lịch, giữ ca đã mở và lịch sử. Không tạo thêm nguồn lịch độc lập. |
| [Backup Windows](../../../scripts/windows/backup.mjs) có phần gọi công cụ PostgreSQL phụ thuộc Windows. | Tái dùng quy tắc kiểm dữ liệu và khóa phù hợp, thay bộ lập lịch trên VPS theo [LAN-05](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md). |

## 4. Đầu vào cho G2–G4

| Ca giả định | Kết quả cần có khi được phép kiểm thử |
|---|---|
| Lượt đầu có hai số nhưng chưa xác nhận, lượt sau đã xác nhận không số | Lượt đầu chờ, lượt sau không bị chặn riêng vì thiếu số. Không lấy dữ liệu lần trước. |
| Nghỉ ngày 03, một người đến 01, 02, 04–08, có hai buổi ngày 02 | Hai chế độ cho ngày 07 và 08. Cảnh báo loại ngày 21 theo ngày lịch. Nghỉ lễ không bỏ sao lưu. |
| Hướng dẫn báo hoàn thành khi kỹ thuật viên đang ghi | Thiếu quyền hoặc căn cứ phải từ chối. Có quyền thì chỉ một kết quả và một lần tính, đúng người làm. |
| Đã sao chép nhưng chưa dán hoặc sửa nguồn | Chưa xác nhận nhập ở hệ thống cũ. Sau khi nguồn thay đổi, báo đúng phần cần đối chiếu lại. |
| Bản sao 03 hỏng | Còn 01 và 02. Chỉ luân phiên sau khi bản bù hợp lệ. Kiểm lại khi mất cả VPS bằng nguồn độc lập. |

**Thứ tự phần đầu**. Cô lập quyền, lịch và bộ đếm theo W2–W4 trước ghép API. Giữ hành vi triển khai cũ trong lúc thử. Cần quyết định G3 cho triển khai máy chủ, thiết bị và phiên, dữ liệu chuyển đổi, thử phục hồi. Chỉ mở ghi thật sau khi đã kiểm rollback và đúng quyền. Việc review này chưa phải kết quả UAT của đại diện phòng khám.

## 5. Kiểm lại kế hoạch v0.4

- `openspec validate --all --strict --json --no-interactive` đạt 12/12 mục gồm 7 change và 5 spec nền. `openspec schema validate intent-driven --json`, `openspec doctor --json` và `git diff --check` trả mã 0. Kiểm riêng khoảng trắng trong hồ sơ OC-07 chưa track.
- Lần đầu kiểm liên kết thấy thiếu chính tệp kết quả. Sau khi tạo tệp, `node scripts/check-process.mjs --report Docs/process/evidence/oc07-remote-2026-12-22.json` đạt [9/9 kiểm tra](oc07-remote-2026-12-22.json).
- Đối chiếu mã trong hai spec, bảng 112 quyết định và danh sách việc. Có 37 yêu cầu, 141 kịch bản khác mã, 229 đầu việc khác mã. Mọi kịch bản có việc tương ứng, không có tham chiếu kịch bản bị thiếu. Chỉ 1.1 hoàn tất. Các việc 8.21–8.24 về tên miền, cron, luân phiên và phục hồi hai bản còn **Not Run**.
