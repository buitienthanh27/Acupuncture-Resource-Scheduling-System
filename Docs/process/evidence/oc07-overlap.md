# OC-07 · Danh mục, năng lực và chồng thủ thuật 2.30

Ngày 23/12/2026, trên `main` tại `e9f2b2c` cùng thay đổi cục bộ. Windows, Node.js 24, PostgreSQL 18, Chromium 159. Dữ liệu giả, schema riêng. [Thao tác trên web](../../requirements/oc07-catalog.md#chồng-thủ-thuật) · [Đặc tả](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · [Kế hoạch](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md).

## Từ phát hiện đến kiểm chứng

Ở [mốc danh mục 0.6–0.9](oc07-catalog.md), bộ xếp lịch loại người giám sát khỏi pha trực tiếp. Chạy bộ thử mới trước sửa cho thấy 2/5 ca thất bại. Với ca đủ dài, cả hai nhánh vẫn chọn lịch tuần tự, giải phóng giường ở phút 45 thay vì 29. Sau sửa 5/5 đạt, trong đó có tình huống chỉ rảnh giữa thời gian chạy máy.

| Phạm vi | Quan sát được |
|---|---|
| Danh mục và năng lực | [Migration 067](../../../src/backend/infrastructure/database/migrations/067_condition_phase_rules.sql) tạo cấu hình có chiều và lịch sử, không tự cho phép cặp cũ. [Kiểm trên trình duyệt và API](../../../scripts/catalog-smoke.mjs) thêm, sửa, ngừng cặp, chặn cặp đảo và ghi sai quyền. Sửa, thu hồi năng lực hiện tại, thay, thu hồi rồi cấp lại cùng mốc tương lai. Xác nhận bằng cách đọc lại dữ liệu. |
| POS-25-S3, S5 | [Kiểm phiên bản](../../../src/backend/domain/clinical/phase-approval.ts) đối chiếu đúng nhóm chính, gói, chính sách, chiều và hai phiên bản. [Luồng ký](../../../tests/integration/oc07-web-access.test.ts) cùng gói, hai nhóm có cấu hình khác nhau. Từ chối khi thiếu nhóm hoặc chứng cứ, sai nhóm hoặc đảo chiều. Ngừng quy tắc sau phân công chặn bắt đầu bằng lịch cũ. Không tự nhận bệnh kèm làm bệnh chính. |
| POS-29-S8, S9, S11, S12 | [Bộ thử lịch](../../../tests/unit/oc07-overlap.test.ts) đối chiếu một giường, tải giám sát, khóa trực tiếp, đệm sau thiết lập và trước thu máy, bận trực tiếp, thiếu kỹ năng, hết tải, sai lượt hoặc giường. Trường hợp một người bận đến phút 9 vẫn chèn đủ tới phút 25 kể cả đệm. Xét người thứ hai rồi tuần tự. Không còn chỗ thì không gán. |
| POS-29-S9, S13 | [Bộ thử thực hiện](../../../tests/unit/execution.test.ts) kiểm thiếu một phút, không cho lùi giờ ghi để lách kiểm thời gian còn lại. Khi dừng, chạy lại, bàn giao hoặc mất giám sát, lịch cũ không mở pha chèn và không sửa lịch sử. |
| PostgreSQL và API | Chạy thật qua phân quyền, ký, đo, xem và chốt lịch. Trường hợp cho kiêm, cùng một tài khoản KTV phụ trách cả bốn pha. Hai ID lần thực hiện riêng, một giữ giường, một máy và một giữ trực tiếp lúc chèn. Chặn hoàn tất máy trước phần trực tiếp. Chờ hết đệm thực, kết thúc và rời giường. Trường hợp không cho kiêm, hai người riêng. Đã sửa dữ liệu dựng thử để tra phiên bản ACTIVE thực tế khi con trỏ active_version_id còn trống. |

## Lệnh và kết quả

| Lệnh | Kết quả cuối |
|---|---|
| `npm run typecheck`, `npm run lint` | Đạt. Kiểm kiến trúc 198 tệp, năm tầng, ba miền. |
| `npm test` | 386/386 trên 55 tệp. |
| `npm run test:pg` | 144/144 trên 54 tệp. |
| `npm run web:build` | Đạt. Vite báo cảnh báo chỉ thị `use client` của React Router khi đóng gói. |
| `node --env-file=.env scripts/catalog-smoke.mjs` | Đạt. Kiểm máy, nhóm, bệnh chi tiết, mẫu, phòng, trạm, cặp pha và năng lực. Đo chiều ngang hai hộp thoại mới ở 1440×900, 1024×768, 390×844 và 320×700. |
| `node --env-file=.env scripts/web-smoke.mjs` | Đạt 21 trang, đăng nhập, quyền, tải lại, Excel, SSE và đăng xuất. |
| `node --env-file=.env scripts/web-access-smoke.mjs` | Đạt sáu vị trí, hai phiên, bàn giao, mẫu quyền, thu hồi phiên và xoay cookie. |

## Giới hạn

- Đã kiểm cấu hình bằng giao diện, chỉ định chồng pha bằng API. Chưa nghiệm thu màn hình bác sĩ ký kết hợp và Điều phối xuyên suốt. Hỗ trợ đúng hai mục đã ký theo thứ tự thủ thuật máy ba pha rồi thủ thuật trực tiếp một pha. Không tự ghép gói nhiều mục hoặc tự duyệt lại bản đã sửa.
- Giữ mở 3.10, 5.27, 7.50–7.51 và 8.25. Chưa kiểm toàn bộ tranh chấp hai trạm, bước Kéo do bác sĩ trực tiếp thực hiện, thiết bị thật hoặc UAT. Không phát hành, không nhập dữ liệu thật, không mở tính công hay vật tư.
