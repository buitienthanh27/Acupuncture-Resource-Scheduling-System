# OC-07 · Lịch chung giữa Bàn khám và Điều phối

Ngày 23/12/2026 · `main` tại `90dd046` và thay đổi sau mốc Dashboard. Chỉ dùng người và lượt giả. Kiểm trên Windows, Node.js 24, PostgreSQL 18 cục bộ và Chromium 159. Mỗi lần diễn tập tạo schema riêng trong `clinicflow_test`, xóa schema đó khi kết thúc.

## Đối chiếu giả định với kết quả

| Mục | Trước khi sửa | Đã kiểm sau khi sửa |
|---|---|---|
| 3.2 · POS-01-S3, POS-04-S2 | Sau bàn giao, truy vấn tải của người nhận dùng thời điểm máy bắt đầu chạy. | Kiểm liên kết nhân viên, quyền trên đúng pha, mốc kết thúc của người trước bằng mốc nhận của người sau. Cổng tải và cổng lịch trả cùng thời điểm. Người trước không thể ghi hoàn tất pha đã bàn giao. Giờ bắt đầu và hạn máy giữ nguyên. |
| 3.10 · POS-19-S5, POS-25-S4, POS-29-S7 | Dự báo loại bác sĩ chỉ khám và bỏ qua lựa chọn tắt nhận khám ở người kiêm nhiệm. | Bác sĩ có thể chỉ nhận khám. Người nhận điều trị được làm bước cần bác sĩ khi đủ năng lực và có cả hai liên kết phù hợp. Thiếu hoặc thu hồi quy tắc kết hợp không mở chồng pha. Tăng ca hai lần vẫn giữ mốc gốc. Thiếu giờ cho đệm thì không ghi phiên, sau khi khai đủ giờ mới phân được. |
| 5.18 · POS-07-S2, POS-19-S2 | Khi giao khám, hai ID giữ chỗ dự kiến bị đảo. Chiều kiểm giám sát sau khám còn thiếu. | Đối chiếu trực tiếp ID và loại của cả hai khoảng giữ. Hai bàn cùng chọn một bác sĩ chỉ một lệnh thành công. Khi khám trước, không phân trực tiếp hay giám sát trùng. Khi điều trị trước, từ chối giao khám trùng. Cùng một nhân viên vẫn có thể kiêm nhiệm trong quy trình cho phép. |
| 5.27 · LAN-04-S6, POS-19-S5, POS-25-S4, POS-29-S11 | Khóa nguồn chuyển buổi chỉ kiểm cùng người. ID đa hình có thể trỏ sai loại. | Kiểm chuyển sai liệu trình, sai loại bàn/giường, sai hoặc thiếu nhân viên và xung đột khác chủ. Hai quầy thấy ba lượt phân ngay và hai lượt dự kiến. B giữ một giường, A nhận 409 khi duyệt nhóm cũ. Chỉ có một phiên của B kể cả khi gửi lại. Kiểm cả tranh chấp từ hai giao dịch và tải giám sát. |

## Nâng cấp

[Migration 069](../../../src/backend/infrastructure/database/migrations/069_reservation_identity.sql) thêm khóa nguồn chuyển cùng liệu trình và tham chiếu theo loại trên các khoảng giữ còn hiệu lực. Cặp dự kiến đang chờ bị đảo chỉ được sửa khi cả hai ID khớp ngược với cùng lần khám. Ghi hai dòng `EXAM_HOLD_REPAIRED` với ID trước và sau. Giữ nguyên khoảng thời gian, lịch sử đã nhả và dữ liệu thực hiện. Nếu gặp mã không khớp, thiếu một nửa cặp bị đảo hoặc xung đột với việc thật của chủ khác, hoàn tác nâng cấp và đối chiếu trước khi chạy lại. Không thay EXCLUDE hiện có. Lệnh nghiệp vụ vẫn phải kiểm lịch khác pha và tải dưới khóa.

## Kết quả trên bản sửa

| Phạm vi | Kết quả |
|---|---|
| `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd test` | Đạt kiểm tra 5 tầng và TypeScript, 400/400 kiểm thử trong 57 tệp |
| `node node_modules/typescript/bin/tsc -p tsconfig.build.json` và `node --env-file=.env node_modules/vitest/vitest.mjs run tests/integration --maxWorkers=3` | Đạt 147/147 trong 55 tệp. Đã chạy lại sau khi sửa mốc bàn giao |
| `node --env-file=.env scripts/oc07-shared-calendar.mjs` | Đạt 8/8 tình huống trên bản backend vừa biên dịch |
| `node --env-file=.env scripts/oc07-team-smoke.mjs` | Đạt 8 lượt trên Chromium với các cờ `--examining`, `--dispatch`, `--manual`, `--automatic`, `--background`, `--overview`, `--handoff` và không cờ |
| OpenSpec | Validate strict 12/12, schema intent-driven hợp lệ, doctor healthy, check-process 9/9. Tổng tiến độ 97/250, còn 153 mục. |

Hai lượt thử nhóm với ba lượt xếp ngay và hai lượt dự kiến báo `CANDIDATE_LIMIT`. Đã kiểm tính hợp lệ, chống lặp và cạnh tranh tài nguyên. Chưa chứng minh lịch tối ưu toàn cục.

## Cách chạy lại

- `npm.cmd run test:shared-calendar` dựng bản web, chạy [tám tình huống qua HTTP](../../../scripts/oc07-shared-calendar.mjs). Hai phiên dùng cookie và khóa chống ghi lặp riêng. Trường hợp thiếu đệm dùng mốc ca giả lập. Thay đổi ca hai lần qua giao diện được kiểm riêng bằng `npm.cmd run test:web-dispatch`.
- [Kiểm nâng cấp](../../../tests/integration/oc07-reservation-identity.test.ts), [liên kết và bàn giao](../../../tests/integration/oc07-web-access.test.ts), [50 lần tranh tải](../../../tests/integration/scheduling-contention.test.ts), [điều kiện lịch](../../../tests/unit/oc07-dispatch-limits.test.ts) và [cặp được duyệt](../../../tests/unit/oc07-overlap.test.ts).
- [Mã ghi cặp](../../../src/backend/infrastructure/repositories/clinical/flow.ts), [đọc lịch](../../../src/backend/infrastructure/repositories/clinical/scheduling.ts), [lọc người](../../../src/backend/application/use-cases/scheduling/web-plan.ts) và [đối chiếu lịch bận](../../../src/backend/domain/scheduling/availability.ts) dùng các cổng hiện có. Không thêm vị trí, quyền hay thay đổi trạng thái đi làm.

Đây là kiểm cục bộ theo bốn đầu việc. Chưa triển khai lên VPS hay dữ liệu vận hành, chưa thử hai thiết bị vật lý, chưa ký UAT. Các mục còn mở giữ nguyên trong [OpenSpec](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md).
