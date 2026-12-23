# OC-07 · Hệ thống web · 23/12/2026

Mốc tài liệu trên main `9750a49`. Kết quả dưới đây chạy trên cây làm việc sau mốc đó, gồm cả mã OC-07 chưa commit. Windows x64, Node 24.21.0, npm 12.2.2, PostgreSQL 18 thử nghiệm, Chromium 159.0.8154.113. Dữ liệu giả trong schema riêng. Chưa phát hành.

| Lệnh | Kết quả quan sát |
|---|---|
| `npm run lint` và `npm run typecheck` | Kiểm tra phụ thuộc năm tầng và TypeScript đạt. |
| `npm test -- --reporter=dot` | 371/371, 54 tệp. Kiểm riêng JWT đúng và sai khóa, thuật toán, issuer, audience, subject, sid, thời hạn. |
| `npm run test:pg` | 142/142, 54 tệp. Trong đó 25 ca trong [oc07-web-access](../../../tests/integration/oc07-web-access.test.ts). |
| `npm run test:web` | [21 trang quầy](../../../scripts/web-smoke.mjs), ba vai trò, kiểm đường dẫn trực tiếp, F5, tạo nhân viên, tiếp nhận, SSE, Excel và đăng xuất. |
| `$env:CLINICFLOW_SMOKE_PORT='5173'` rồi `npm run test:roles` | [Hai ngữ cảnh Chromium độc lập](../../../scripts/web-access-smoke.mjs) dùng localhost:5173 ở 1440×900 và 1024×768. Sáu vị trí, thao tác đổi vị trí, F5, mất quyền, mẫu phân quyền và nhật ký đạt. Vite cảnh báo về chỉ thị use client khi build. |

Kiểm tài liệu bằng `openspec validate --all --strict --json --no-interactive` đạt 7 change và 5 spec. `openspec schema validate intent-driven --json` và `openspec doctor --json` đạt. `node scripts/check-process.mjs` đạt 9/9 sau khi cập nhật đường dẫn bộ thử trong hai báo cáo ngày 22/12. OpenSpec ghi 54/242 việc đã kiểm. Chưa đóng toàn gói.

## Truy vết

- **0.1 · LAN-03-S7**. Cùng một biểu mẫu. Vị trí được cấp dẫn tới `/worklist`, tài khoản quầy tiếp tục vào không gian quầy. Người dùng không cần chọn cổng. Khi tài khoản được cấp hai vị trí, thử Bác sĩ chuyển sang Hồ sơ, không cộng quyền. Kiểm riêng lượt khám, đo, hướng dẫn, bàn giao, pha điều trị và phân công qua API. Trang công việc chỉ hiển thị danh sách thuộc phạm vi. Chưa nghiệm thu các trang thao tác nghiệp vụ đầy đủ của sáu vị trí.
- **0.2 · LAN-03-S8/S9**. [Migration 063](../../../src/backend/infrastructure/database/migrations/063_browser_access.sql) sau 060–062. JWT có hạn tối đa 15 phút. Refresh ngẫu nhiên chỉ lưu dấu băm. Kiểm CSRF, nguồn và trạm, đồng hồ giả lập qua hạn JWT, hai lệnh đổi đồng thời chỉ một lệnh thành công, phát lại làm mất cả chuỗi. Thử được F5 sau khi mất cookie access. Làm mới giữ mốc nhàn rỗi và hạn tuyệt đối. Phiên nhàn rỗi 30 phút, đăng xuất hoặc đổi quyền không được cấp lại. Kiểm Secure trên bộ thử HTTPS có chứng thư. Chỉ demo loopback dùng HTTP với trạm mô phỏng.
- **0.3 · POS-01-S5/S6**. API cùng nguồn dưới `/api/v1/role-templates`. GET danh sách, vị trí hợp lệ và người đủ điều kiện. POST tạo, PATCH và DELETE theo id để sửa hoặc ngừng, POST theo id và hậu tố `/assign` để gán. Mỗi mẫu giới hạn quyền trong một vị trí đã được cấp, giữ danh sách cơ bản và kiểm thêm quyền riêng, năng lực, phạm vi. Ngừng mẫu khóa liên kết đó. Đổi sang mẫu mới cần phiên bản hiện tại. Kiểm Owner/Admin, từ chối Leader, tự gán, quyền sai vị trí, cấp Owner và phiên bản cũ. Hai lệnh sửa cùng phiên bản trả 200 và 409. Kiểm API nhật ký có đúng bốn lần ghi thành công, có tài khoản sửa, quyền trước/sau và người được gán. Phiên chịu tác động mất quyền đọc, đổi token và nhận SSE. Phiên khác vẫn đọc được.
- **0.4 còn mở**. Đã dùng lại biểu mẫu đăng nhập và màn hình công việc theo phạm vi đã có. Chờ thiết kế Stitch cho tạo, sửa, gán, ngừng mẫu và trạng thái lỗi. Chưa triển khai giao diện này.
- **0.5 còn mở**. [Kiểm tra trước triển khai](oc07-system-preflight-2026-12-23.md) ghi rõ phần Windows còn lại. Dịch vụ ClinicFlowPG18 vẫn trỏ vào thư mục pc-acceptance trong tmp. Không xóa toàn bộ tmp, không dùng git clean, không sửa trạng thái ca thật để ép gỡ. Chưa xác nhận Windows hết tự chạy. Chưa thử trên VPS.

## Dọn dự án

Sau mốc tài liệu đã bỏ hai script thử nhiều cổng, 36 cụm kiểm thử hiệu năng đã dừng, 15 thư mục ảnh thử, 260 log cũ, bộ nhớ đệm Python, bản chạy ClinicFlowQA, 5 thư mục mô phỏng truyền tệp và 14 thư mục kiểm thử bộ cài có dấu nhận diện trùng khớp. Tổng dung lượng tệp dọn trong đợt này ước khoảng 9,2 GB, tính theo kích thước trước xóa. Giữ các thư mục có bằng chứng hoặc chưa xác định chắc nguồn, CSDL, khóa, bản sao lưu của máy, tài liệu, bản thu và video. Giữ mã Windows cần cho hồi quy. Lần chạy web tiếp theo tự tạo lại dữ liệu thử. Không gỡ hay dừng PostgreSQL hệ thống.
