# OC-07 · Kế hoạch theo phụ thuộc và mốc đánh giá 15 ngày

**Đối chiếu sau c5a395a.** [14 quyết định A của chủ dự án](../../../Docs/process/oc07-gates-local.md) · [Kiểm local](../../../Docs/process/evidence/oc07-gates-checks.md) · [Phân loại 73 mục mở](../../../Docs/process/evidence/oc07-local-queue.md) · [Kiểm POS-28/29 với 30, 36, 40 và 50 lượt, bàn giao khi trả bổ sung và bằng chứng G5 local](../../../Docs/process/evidence/oc07-dispatch-peak-proof.md). Giữ mở các mục còn điều kiện duyệt hoặc phần hoãn.

**187/260 tasks** · v0.5 · 30/12/2026 · [Backend cục bộ và kết quả kiểm thử](../../../Docs/process/evidence/oc07-backend-2026-12-22.md) · [Web local, máy và phiên](../../../Docs/process/evidence/oc07-web-local-2026-12-22.md) · [Phạm vi thực hiện](../../../Docs/process/records.md#oc07-local-backend-20261222) · [Thiết kế và ảnh hưởng OC-01–06](design.md) · [ADR](adr-index.md) · [Sáu vị trí và đo tại quầy](../../../Docs/process/evidence/oc07-web-positions-2026-12-22.md) · [Luồng sáu vị trí](../../../Docs/process/evidence/oc07-clinical-flow-2026-12-22.md) · [Ngoại lệ, pha máy và khoảng trống](../../../Docs/process/evidence/oc07-treatment-exceptions-2026-12-22.md) · [Bàn khám, Điều phối và thực hiện](../../../Docs/process/evidence/oc07-clinical-ui.md) · [Phân thủ công và tự động](../../../Docs/process/evidence/oc07-dispatch-actions.md) · [Tổng quan và chọn người](../../../Docs/process/evidence/oc07-operational-overview.md) · [Lịch chung và nâng cấp 069](../../../Docs/process/evidence/oc07-shared-calendar.md) · [Bổ sung và chuyển giường](../../../Docs/process/evidence/oc07-remaining-treatment.md) · [Hai báo cáo nội bộ](../../../Docs/process/evidence/oc07-internal-reports.md)

**Phần đã kiểm trong POS-29.** Có kiểm thử cho thiếu đệm, mục tiêu mềm 30 phút, cặp MACHINE_RUN và DIRECT được duyệt và chuyển trọn điều trị sang buổi sau. Đã kiểm POS-29-S3 qua API và PostgreSQL, bao gồm hai quầy xác nhận chuyển giường, xác nhận sạch riêng và đếm buổi ở giường cuối. Đã kiểm 4.18, 6.14 và tranh chấp giao dịch 5.25. Đã kiểm cấu hình chuyển trách nhiệm và nhắc tồn cuối ngày ở 4.41. 6.20 đã kiểm quyền API trên dữ liệu giả. Đối chiếu [ĐP01–ĐP08 và quy tắc kiêm nhiệm](../../../Docs/requirements/oc07-dispatch-review.md) theo từng mục. [7.51](../../../Docs/process/evidence/oc07-dispatch-751.md) bổ sung kiểm khe ngắn, giờ cá nhân, bác sĩ trực tiếp và sơ đồ giường. [Đối chiếu CSDL và các lỗi tái hiện ngày 23/12](../../../Docs/process/evidence/oc07-data-flow-2026-12-23.md) bổ sung kiểm tra âm, không thay bằng chứng cũ.

**Ưu tiên triển khai theo [đối chiếu BRD](../../../Docs/requirements/oc07-brd-review.md) và 10 xác nhận của chủ dự án.** Chốt luồng vận hành trước. Tạm hoãn tính công, phân bổ tiền công và vật tư y tế. Giữ lịch sử người thực hiện, lượt khám và chống đếm trùng. Phần giá nền đã kiểm giữ nguyên, chưa mở tính công hay quyền kho. Các yêu cầu liên quan tiếp tục lưu để làm sau.

## Hệ thống trước các module nghiệp vụ

[Kiểm 0.5, 2.24, 5.10–5.11, 6.9, 7.2–7.3 và 7.5–7.6](../../../Docs/process/evidence/oc07-system-responsive.md) · [Bằng chứng 0.4, 7.1, 7.4, 7.7, 7.47–7.48](../../../Docs/process/evidence/oc07-system-ui.md) · [Review Stitch](../../../Docs/design/stitch/oc07-system-review.md) · [Mốc 0.1–0.3](../../../Docs/process/evidence/oc07-system-web-2026-12-23.md) · main 9750a49 và cây làm việc.

- [x] 0.1 LAN-03-S7 Gom một địa chỉ localhost:5173. Kiểm các tài khoản quầy, sáu vị trí, hai trình duyệt và đường dẫn trực tiếp.
- [x] 0.2 LAN-03-S8 LAN-03-S9 Cấp JWT bằng jsonwebtoken, xoay refresh trong PostgreSQL, kiểm CSRF, dùng lại, thu hồi, hết hạn và SSE.
- [x] 0.3 POS-01-S5 POS-01-S6 Quản lý mẫu vai trò và từng quyền. Kiểm người quản trị, gán, ngừng, xung đột, thu hồi và nhật ký bằng PostgreSQL.
- [x] 0.4 LAN-03-S7 POS-01-S5 ARC-09-S1–S5 Rà UI đăng nhập, chuyển vị trí và quản lý mẫu quyền. Kiểm điều kiện gán, xác nhận thu hồi, lỗi tại trường, thông báo một lần và giảm chuyển động trên trình duyệt.
- [x] 0.5 LAN-01-S2 LAN-05-S3 Tách ứng dụng Windows cũ, kiểm không còn tự chạy, giữ CSDL, sao lưu và chạy hồi quy web.

## Danh mục trước luồng nghiệp vụ

[Bằng chứng web và PostgreSQL cho 0.6–0.9](../../../Docs/process/evidence/oc07-catalog.md) · [Danh mục năng lực, cặp pha và kiểm 2.30](../../../Docs/process/evidence/oc07-overlap.md).

- [x] 0.6 POS-25-S6 POS-25-S7 POS-25-S8 Bổ sung lưu nhóm, bệnh chi tiết, phòng và liên kết FK. PG kiểm thêm, sửa, xóa thử, chặn xóa liên kết, tạo lại và giữ trạm cũ.
- [x] 0.7 POS-25-S1 POS-25-S6 POS-25-S7 API danh mục và lịch sử mẫu. Thử bản cũ, quyền, chống lặp, nhập sai và lưu phiên bản không tự ký.
- [x] 0.8 POS-25-S6 POS-25-S7 POS-25-S8 Danh mục trên web, lọc theo nhóm, xem, thêm, sửa, xác nhận xóa. Kiểm trình duyệt với dữ liệu giả ở màn hình rộng và hẹp.
- [x] 0.9 POS-25-S8 CAT-02 Hoàn thiện sửa và ngừng máy. Kiểm thiết bị đang gắn, đang bận, nháp và xác nhận.
- [x] 0.10 POS-25-S9 Thử Drizzle trong PgConditions cho ba danh mục trên cùng giao dịch pg. Kiểm quyền, lỗi, cạnh tranh, rollback và [đo so với SQL](../../../Docs/process/evidence/oc07-drizzle-pilot.md).

## Mốc triển khai đề xuất

**Không cam kết đưa vào sử dụng thật ngày 15.** Mục tiêu trong tầm kiểm soát là khóa yêu cầu, duyệt kiến trúc và chứng minh phần lõi dùng chung. Nếu đủ thời gian và điều kiện, trình diễn qua API trên hai thiết bị dùng trình duyệt bằng dữ liệu giả. Chỉ gọi là demo đầy đủ khi đã chạy xuyên suốt qua giao diện đủ sáu vị trí đề xuất. Không giảm yêu cầu xuống một máy.

| Gói đối chiếu lại 22/12 | Checkbox xong | Đầu việc cần mang sang kế hoạch |
|---|---:|---|
| OC-01 · nền tảng | 33/33 | Vòng đời host, Electron, HTTPS, kết nối lại |
| OC-02 · nguồn lực | 50/50 | Tài khoản gắn người làm, năng lực, trạng thái đi làm |
| OC-03 · tiếp nhận | 66/66 | Sổ ký, đúng lượt, giao khám, bổ sung và đóng liệu trình |
| OC-04 · điều phối | 66/66 | Một vòng phân công, kiểm đồng thời và Auto sau sự cố |
| OC-05 · thực hiện | 53/53 | Xác nhận từng pha, ghi thay, đính chính và thông báo |
| OC-06 · quyền và vận hành | 83/88 | 6.27 cài sạch, 6.28 sao lưu nửa đêm, 6.30 đích thật, 6.32 phục hồi, 7.1 NFR |
| Tổng sáu gói | **351/356** | Tiến độ theo checklist, không quy đổi thành tỷ lệ sẵn sàng của website |

Nguồn là `openspec list --json` và tasks tại thư mục làm việc ngày 22/12, bao gồm việc trước OC-07 chưa commit. Kết quả cục bộ `oc06-release-remediation-2026-12-20.md` chỉ có giá trị cho phạm vi đã chạy. Giữ năm việc tại [OC-06](../harden-security-rbac-reporting-and-ops/tasks.md), đối chiếu bằng chứng qua 8.6–8.12, không tính hai lần hoặc tự tick. Giữ hoãn thử Cloudinary thật cho tới khi có quyền.

## Kế hoạch v0.4 · Website và quy trình

[W1–W9](../../../Docs/requirements/oc07-web-review.md#quyết-định-w1w9), [112 mục gốc](../../../Docs/requirements/oc07-decisions.md), [đợt review Điều phối](../../../Docs/process/records.md#oc07-dispatch-20261223) và [BN01A–BN08A](../../../Docs/requirements/oc07-patient-review.md) → 39 yêu cầu, 203 kịch bản trong hai đặc tả và 260 việc. Danh mục có các việc 0.6–0.10, gồm thử nghiệm Drizzle POS-25-S9. Phần Bệnh nhân gồm 4.46, 5.28, 6.24, 7.52. Báo cáo nội bộ có 4.47 và 7.53. Giữ mã việc cũ, bổ sung 0.1–0.5 cho Hệ thống. Chủ dự án đã giao bắt đầu backend và kiểm thử cục bộ trên mốc 053ded3. G2–G4 toàn gói còn mở. Hoàn tất 1.18–1.20 trước duyệt G2/G3 tương ứng, mọi việc mới trong nhóm trước khi qua mốc nhóm. Chốt giao diện từng chức năng trước làm UI, chạy 7.20–7.21 sau cùng.

| Thứ tự | Số việc | Phụ thuộc và đầu ra cần kiểm |
|---|---:|---|
| 0.1–0.5 | 5 | Hệ thống và các kiểm tra đăng nhập, phiên, quyền web theo phạm vi đã thực hiện |
| 0.6–0.10 | 5 | Danh mục cốt lõi và thử nghiệm Drizzle, tách phần xác nhận bác sĩ và điều phối sang các bước sau |
| 1.1–1.6, 1.13–1.16 và 1.18–1.20 → 1.7–1.10 → 1.17, 1.11 → 1.12 | 20 | G1 nguồn lực, G2 [ca tại cơ sở](../../../Docs/requirements/oc07-review.md), G3 ADR và schema, G4 định danh revision, quyền Apply và rollback |
| 2.1–2.30 → 3.1–3.10 | 40 | Ma trận quyền, vòng đời, mô hình thời gian và giá, cổng liên module. Không bắt đầu nhóm 2 khi chưa được phép |
| 4.1–4.47 | 47 | Từng use case và unit. Danh tính trước phân công, xác minh trước thực hiện, căn cứ trước báo cáo |
| 5.1 → 5.12–5.13 → 5.2 và 5.14–5.19 và 5.23–5.28 → 5.3 → các kiểm tra PG còn lại | 28 | Khóa manifest sau khi đủ phần tăng thêm. Thử cơ sở cũ và mới, tranh chấp, mất quyền, khôi phục |
| 6.1–6.10 và 6.12–6.24 → 6.11 | 24 | HTTP/SSE theo quyền, tệp, chứng thư, kiểm hai máy độc lập. API đạt vẫn chưa tính là UI đạt |
| 7.1–7.60 | 60 | Rà UX từng chức năng theo ARC-09. Stitch tùy chọn. 7.22–7.27 trước 7.28–7.40, 7.50 trước 7.51. 7.8–7.10 và phần lịch sử Bệnh nhân của 7.43 trước 7.52. Các phần Bàn khám trong 7.43 giữ kiểm riêng. 7.20–7.21 chạy lại trên toàn bộ sau cùng |
| 8.1–8.25 → 9.1–9.6 | 31 | Bộ cài, kiểm trạm, dữ liệu giả và hoàn tác trước G5/G6. G7 chỉ sau quyết định triển khai riêng |

**Chưa có dự báo đã đo cho website.** Dự báo gốc 282–394,8 giờ của bản 188 việc hết hiệu lực. Đã chốt W1–W9. Cần xác định trường sao chép, thiết bị, năng lực thực, tách việc lớn và đo thử trước lập lịch mới.

**Mốc 15 ngày**. Giả định cũ 21/12/2026–04/01/2027 liên tục chỉ có tối đa 90 giờ, tương đương khoảng 50 việc ở trung điểm có dự phòng, không tự tính ngày đã qua là giờ đã làm. Mốc 3 rà G1–G2, mốc 7 rà ADR và quyền, mốc 10 đo số việc đủ bằng chứng, mốc 15 báo phần thực sự đạt và tính lại phần còn lại. Nếu đủ quyền và có máy sớm, ưu tiên chứng minh một luồng tối thiểu qua hai máy (đăng nhập, chuyển khám, nhận đúng lượt, chống lặp). Giữ các ca còn lại mở. Dự báo cũ 150–210 giờ và lịch bàn giao tháng 1 không còn dùng cho v0.4.

## Cách thực hiện và bằng chứng

- Đọc [quy trình](../../../Docs/process/handbook.md) và đối chiếu phần chuyển tiếp đã ghi trong sáu gói với kết luận G2/G3. Khi đã có quyền Apply, chạy `openspec instructions apply --change enable-multi-workstation-clinic-workflow --json`, đọc toàn bộ contextFiles. Phạm vi đã giao là triển khai cục bộ theo W1–W9, không tự đưa dữ liệu lên mạng hoặc phát hành. Kiểm phạm vi Git và revision trước Apply.
- Mã trong từng dòng dẫn đến [ca từ xa](specs/clinic-lan-runtime/spec.md) hoặc [ca vị trí](specs/position-based-visit-workflow/spec.md). Mỗi việc chỉ đánh dấu sau khi có revision, môi trường, lệnh hoặc bước tái hiện, kỳ vọng, thực tế, bằng chứng đã loại dữ liệu thật và giới hạn. Thiếu bằng chứng giữ Not Run. Việc phê duyệt cần quyết định thật của người có thẩm quyền.
- Nhóm 2–6 dự kiến dùng `npm run lint`, `npm run typecheck`, `npm test` và `npm run test:pg` trong môi trường tách biệt theo phạm vi. Nhóm 7 chạy thêm `npm run test:browser`, `npm run test:desktop` và các luồng `test:accounts`, `test:intake`, `test:dispatch`. Nhóm 8 dùng `npm run build`, `npm run test:windows`, `npm run test:release`, `npm run test:transfer`, `npm run test:pitr` khi được phép và đủ điều kiện. Đối chiếu script với kiến trúc mới trước khi dùng, bổ sung riêng ca từ xa, không lấy smoke một máy thay thế.
- Với mỗi chức năng, kiểm mục tiêu, quyền, trạng thái và thành phần dùng lại theo [chuẩn frontend](../../../Docs/design/frontend.md). [Stitch](../../../Docs/design/stitch/README.md) là tham khảo khi có. Thiếu ảnh không chặn phần UI đã giao. Vẫn cần bằng chứng kiểm tra hành vi, gồm cả hộp thoại và lỗi.
- Trước G6 cần đủ [hợp đồng kiểm chứng](../../../Docs/requirements/verification-contracts.md), kiểm ứng dụng thật trên máy tách biệt, phục hồi, UAT và quyền đối với bản phát hành cụ thể. Chỉ người có thẩm quyền mới quyết định triển khai.

## 1. Căn cứ, G1–G4 và thứ tự sửa hợp đồng

[Chuẩn bị G2, G3 và G6 · 5004b99](../../../Docs/process/evidence/oc07-5004b99-local.md). Chủ dự án dời phần cần hiện trường sang đợt sau. Tiếp tục kiểm local, giữ mở các mục chờ bằng chứng.

- [x] 1.1 LAN-06-S1 [Kiểm kê 22/12](../../../Docs/process/evidence/oc07-web-readiness-2026-12-22.md). Đối chiếu nhánh main, cả tệp chưa track và session đang làm. Có danh sách revision và phần ai đang giữ, không trộn việc cũ.
- [ ] 1.2 LAN-06-S1 Chốt tải, số máy, lịch nhân sự và ngân sách. G1 ghi sức làm thật, hạng mục bắt buộc và rủi ro có chủ xử lý. 1.2A lấy 20 phiên và 120 lượt/ngày làm giả định. Chờ số liệu và chi phí thật.
- [ ] 1.3 POS-01-S1 POS-01-S3 Diễn lại ca kiêm nhiệm và quầy chỉ tiếp nhận. Kiểm danh sách quyền được cấp, ghép tự động, quyền duyệt và ghi thay tại cơ sở. 1.3A giữ quầy chỉ Tiếp nhận khi chưa chuyển vị trí. Còn diễn tại cơ sở.
- [ ] 1.4 POS-02-S2 POS-02-S3 Kiểm sổ cùng đợt, đổi gói và thiếu bằng chứng với người phụ trách. G2 ghi khi nào được dùng tiếp, khi nào phải dừng. 1.4A nhận một lần khi khớp, chờ xác minh sai lệch với người phụ trách.
- [ ] 1.5 POS-05-S1 POS-05-S2 Đối chiếu sai lệch theo lượt và rà cuối đợt, trường bắt buộc, người ký, ca bỏ dở và dữ liệu cũ. G2 có ví dụ được trả và được ra viện. 1.5A gộp hai bước khi đủ căn cứ, được giao và có cả hai quyền. Chờ đối chiếu giấy.
- [ ] 1.6 LAN-06-S3 LAN-06-S1 Chốt hồ sơ NFR, tải, độ trễ, thu hồi, mất mạng và tiêu chí UAT. Chốt trước khi đo nghiệm thu. 1.6A yêu cầu duyệt ngưỡng giữa lượt thăm dò và lượt nghiệm thu độc lập. [Kiểm local](../../../Docs/process/evidence/oc07-gates-checks.md).
- [x] 1.7 LAN-01-S1 LAN-02-S2 Duyệt phần chuyển tiếp OC-01 và các phần một máy ở AGENTS, config và HLD. Bảng trước và sau khớp phạm vi được duyệt. 1.7A duyệt bản web, phục vụ từ máy chủ. [Kiểm local](../../../Docs/process/evidence/oc07-gates-checks.md).
- [x] 1.8 POS-02-S1 POS-03-S1 Duyệt phần chuyển tiếp OC-02/03 về liên kết nhân viên, sổ và bàn giao. Mỗi thay đổi truy tới ca được chấp nhận. 1.8A duyệt dữ liệu đợt dở và giao đích danh. [Kiểm local](../../../Docs/process/evidence/oc07-gates-checks.md).
- [x] 1.9 POS-04-S1 POS-04-S4 Duyệt phần chuyển tiếp OC-04/05, giữ điều kiện cứng, thay tiêu chí phụ POS-19, kiểm tự ghi và ghi thay. Không tự mở quyền. 1.9A duyệt thử Gợi ý trước khi xét Auto. [Kiểm local](../../../Docs/process/evidence/oc07-gates-checks.md).
- [x] 1.10 LAN-03-S2 LAN-05-S3 Duyệt phần chuyển tiếp OC-06 cùng mô hình cấp quyền và vận hành. Xác định phần ADR-0012/0013 được giữ hay thay. 1.10A duyệt cron, WAL và nguồn độc lập, hoãn Cloudinary. [Kiểm local](../../../Docs/process/evidence/oc07-gates-checks.md).
- [ ] 1.11 LAN-02-S1 LAN-05-S1 Rà cách cấp chứng thư, migration, API và LLD tại G3. Có quyết định từng ADR, đồng bộ baseline theo đúng quyền trước Apply. 1.11A chấp nhận 0001–0003, 0004 chỉ thử, 0005 hoãn, giữ 0006. Chờ thiết bị, hai mạng và cấu hình đích.
- [x] 1.12 LAN-06-S1 Kiểm G4 theo handbook, kỷ luật Git, revision planning so với main, môi trường tách biệt, test và rollback. Chỉ khi đủ quyền mới đọc instructions apply và toàn bộ context. [Đối chiếu G4 tại máy thử](../../../Docs/process/evidence/oc07-94-local.md). 1.12A chỉ áp dụng cho các nhóm local tại c5a395a. [Kiểm local](../../../Docs/process/evidence/oc07-gates-checks.md).
- [ ] 1.13 POS-09-S3 POS-11-S5 POS-13-S2 Diễn lại ca thiếu mốc khám, số buổi trong ngày và chờ bác sĩ. G2 có chủ xác nhận, nguồn dữ kiện và thao tác cuối. 1.13A giữ đúng bước khi thiếu mốc. Cần diễn với người có thẩm quyền.
- [ ] 1.14 POS-17-S1 POS-17-S4 POS-18-S4 Kiểm mẫu QR giả, quy trình hai hệ thống và chính sách ảnh. G2 tách phần dùng được khỏi phần chờ mẫu hoặc quyền lưu. [Phần nhập tay](../../../Docs/process/evidence/oc07-003ab7c-local.md) [W9 trên trình duyệt](../../../Docs/process/evidence/oc07-e5d1e4e-regression.md).
- [ ] 1.15 POS-20-S2 POS-21-S3 POS-22-S2 Đối chiếu bảng giá, hòa thời lượng và sửa giờ qua mốc. G2 ghi kết quả mong đợi cho từng ví dụ có số.
- [ ] 1.16 POS-24-S5 POS-23-S3 POS-24-S4 Xác nhận bố cục thông tin theo kỳ và tại quầy, hành vi tệp đang xuất khi tắt, cấu hình khi nâng cấp. G2 ghi kết luận có nguồn. 1.16A chặn giao tệp khi tắt. Chờ kiểm mẫu ẩn danh trên hai trạm. [Kiểm local](../../../Docs/process/evidence/oc07-gates-checks.md).
- [ ] 1.17 POS-19-S3 POS-21-S6 Rà ADR-0005, dữ kiện đầu vào, phiên bản và phạm vi tải tại G3. Có cách đo số lần đổi và đối soát khi sửa. [Tách phần ưu tiên nhân viên](../../../Docs/process/evidence/oc07-local-queue.md)
- [ ] 1.18 LAN-01-S3 LAN-03-S5 Xác minh máy chủ ngoài W1B, thiết bị và giới hạn truy cập. G3 có phương án cấp, thu hồi và mất mạng đã thử.
- [ ] 1.19 POS-09-S2 POS-11-S1 POS-26-S1 POS-30-S1 Diễn lại W2–W5. G2 ghi riêng mốc ngày vắng, số đo và người chịu trách nhiệm. 1.19A khởi tạo 7 ngày lịch, giữ cấu hình sau nâng cấp. Còn kiểm ngày vắng và lễ tại cơ sở.
- [ ] 1.20 POS-28-S1 POS-29-S2 POS-31-S2 POS-26-S2 Kiểm W6–W9 bằng mẫu ẩn danh. G2 có kết luận chồng pha, giá và giao nhận. Đối chiếu cấu hình loại chính, cặp pha, quyền kiêm nhiệm, người trực tiếp và ví dụ âm với cơ sở. Tách phần giá đang hoãn.

## 2. Config, common và domain

- [x] 2.1 LAN-02-S2 LAN-05-S4 Định nghĩa cấu hình host hoặc trạm và phiên bản giao thức. Unit từ chối sai cơ sở và bản không tương thích.
- [x] 2.2 LAN-01-S2 Định nghĩa vòng đời host và trạng thái dừng. Unit thoát một trạm không tạo tín hiệu dừng host.
- [x] 2.3 LAN-02-S1 LAN-02-S3 Định nghĩa vòng đời đăng ký và thu hồi. Unit từ chối máy chưa duyệt và máy đã khóa.
- [x] 2.4 LAN-03-S2 POS-01-S2 Tách quyền quầy khỏi toàn bộ roles. Kiểm ma trận từng quyền cũ không lan sang vai trò mới.
- [x] 2.5 POS-01-S1 POS-01-S3 Kiểm vai trò đang chọn và liên kết nhân viên. Unit không cộng dồn quyền hoặc cấp sai người.
- [x] 2.6 POS-02-S2 POS-02-S3 Mô hình hóa tái sử dụng có điều kiện. Unit sổ không khớp hoặc thiếu chứng cứ không giữ giường.
- [x] 2.7 POS-03-S2 POS-03-S3 Tách giao khám, khám thực và bổ sung. Unit thay phân công làm phiên bản cũ mất hiệu lực.
- [x] 2.8 POS-04-S1 POS-04-S3 Kiểm người thực hiện và pha được giao. Unit ngăn tự duyệt tiếp tục sau dừng.
- [x] 2.9 POS-05-S1 POS-05-S2 POS-05-S4 Định nghĩa chuyển trạng thái hồ sơ theo G2. Unit đính chính cần kiểm lại và không đổi bộ đếm. [Chuyển trạng thái local, G2 cơ sở theo 1.5](../../../Docs/process/evidence/oc07-mid-record-check.md).
- [x] 2.10 POS-07-S1 POS-07-S2 POS-07-S3 POS-07-S4 Tách nhận khám và điều trị. Unit kiểm ghép bàn khi thiếu bác sĩ, hết năng lực và qua ca.
- [x] 2.11 POS-08-S2 POS-08-S3 POS-08-S4 Kiểm chênh lệch và phạm vi nháp. Unit giữ đúng phiên bản cho buổi kế. [Kiểm thử](../../../Docs/process/evidence/oc07-order-draft.md).
- [x] 2.12 POS-09-S1 POS-09-S2 POS-09-S3 Xét điều kiện đo cả lượt mới và cũ theo W4. Unit giữ mốc gốc và chặn ba cách gán khi còn chờ.
- [x] 2.13 POS-11-S1 POS-11-S2 POS-11-S4 Tính ngày cảnh báo theo người, đợt và loại. Unit tách kỳ xuất, ngày vắng và chuyển mã.
- [x] 2.14 POS-11-S3 POS-11-S5 Lập bảng quyết định ba chế độ. Unit liệt kê đủ nguyên nhân, giữ INT-06 và thiếu nguồn.
- [x] 2.15 POS-13-S1 POS-13-S2 POS-13-S3 POS-13-S4 Phân biệt suất ngày và tiến độ. Unit nhiều ca, hủy, bảo lưu và bàn giao.
- [x] 2.16 POS-14-S2 POS-14-S3 POS-14-S4 Tách người ghi và người thực. Unit cấm tự duyệt và dùng lại xác nhận dừng.
- [x] 2.17 POS-19-S1 POS-19-S2 Tính nhận trọn trên mọi pha. Unit không đợi người cũ, kiểm tải xuyên suốt.
- [x] 2.18 POS-19-S3 POS-19-S4 So số lần đổi liên tiếp trước tiêu chí phụ. Unit so hai lịch cùng tập người và kiểm cả hai chế độ.
- [ ] 2.19 POS-20-S1 POS-20-S2 POS-20-S3 Phân loại hoàn thành và chọn giá. Unit mốc hiệu lực, thiếu, 0 và dừng.
- [ ] 2.20 POS-21-S1 POS-21-S6 Chia nguyên đồng theo lần, kiểm người trùng, đồng giờ, lọc và 00 giờ.
- [ ] 2.21 POS-21-S2 POS-21-S3 POS-21-S4 Cộng đoạn pha chính sau loại dừng. Unit nhận lại, hòa và lịch sử thiếu không tạo thời gian giả.
- [x] 2.22 POS-23-S1 POS-23-S2 Đếm lượt, người và năm nhóm không trùng. Unit di chuyển giữa nhóm phải bảo toàn tổng. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-operational-overview.md)
- [x] 2.23 POS-23-S3 POS-23-S4 Kiểm chỉ số chờ, khoảng khả dụng và ảnh chụp cùng giờ. Unit thiếu mẫu, đổi số giường và giữ trước. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-operational-overview.md)
- [x] 2.24 POS-24-S1 POS-24-S2 POS-24-S3 POS-24-S4 Bảng hành vi công tắc. Unit sáu mặc định, bốn tổ hợp tiền và việc cũ.
- [x] 2.25 POS-25-S1 POS-25-S2 Quy tắc mẫu và số kỹ thuật. Unit giữ một bản hiện hành, không thay chỉ định cũ. [Kiểm thử](../../../Docs/process/evidence/oc07-template-publishing-and-signing.md)
- [x] 2.26 POS-26-S1 POS-26-S3 Tính kỳ và phần lẻ. Unit qua ngày vắng và kết thúc sớm.
- [x] 2.27 POS-28-S1 POS-30-S1 Tách vai trò hướng dẫn, hồ sơ và kiêm nhiệm. Unit từ chối thay quyền ngầm.
- [x] 2.28 POS-29-S1 POS-29-S2 POS-29-S3 POS-29-S4 POS-29-S5 Tính khoảng và hợp pha. Unit kiểm đệm, tăng ca, khoảng liên tục, chuyển cả điều trị và xung đột.
- [x] 2.29 POS-26-S4 POS-26-S5 Tách lịch tuần, ngoại lệ lễ và mở bù khỏi ngày thực điều trị. Unit cùng ngày hai buổi, chốt lẻ, kỳ đã mở.
- [x] 2.30 POS-25-S3 POS-25-S5 POS-29-S8 POS-29-S9 POS-29-S11 POS-29-S12 POS-29-S13 Kiểm cặp có hướng theo loại chính và từng pha. Unit cùng người giữ tải, người thứ hai, tuần tự, thiếu đệm, dừng máy và bàn giao. Không nới sang lượt hoặc giường khác.

## 3. Ports và Unit of Work

- [x] 3.1 LAN-02-S3 LAN-03-S2 Khai báo cổng xác thực máy và phiên. Test hợp đồng trả đúng ngữ cảnh hiện hành sau thu hồi.
- [x] 3.2 POS-01-S3 POS-04-S2 Kiểm hợp đồng nhân viên và phân công theo pha. Test trả đúng liên kết và thời điểm hết hiệu lực. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-shared-calendar.md)
- [x] 3.3 POS-05-S1 POS-05-S2 Tạo cổng hồ sơ của clinical-operations. Test khóa cùng liệu trình trước trả hoặc duyệt.
- [x] 3.4 LAN-04-S2 Rà transaction, audit và chống lặp. Fake xác nhận cùng TransactionContext và rollback không phát sự kiện.
- [x] 3.5 POS-11-S2 POS-12-S1 Khai báo cổng quyết định và điều kiện điều trị. Test trả đúng người, mã và phiên bản lịch sử. [Kiểm thử](../../../Docs/process/evidence/oc07-clinical-decisions-and-template-history.md)
- [x] 3.6 POS-17-S2 POS-17-S3 POS-27-S4 Tách cổng dữ liệu nhận diện, phân biệt ngày đầy đủ, năm và chưa rõ. Test không trả trường ngoài quyền hoặc QR thô. [Kiểm thử](../../../Docs/process/evidence/oc07-patient-directory.md)
- [ ] 3.7 POS-20-S2 POS-21-S5 Khai báo cổng giá, sự kiện khám và thủ thuật. Test đúng nguồn, ID, giờ và người thực.
- [ ] 3.8 POS-22-S2 POS-22-S4 Nối hợp đồng báo cáo với giao dịch chỉnh giá. Fake lỗi nhắc kỳ buộc rollback cả nhóm.
- [x] 3.9 POS-25-S2 POS-26-S2 POS-31-S2 Chốt cổng mẫu, sự kiện sửa kỳ và giá máy. Test không dùng dữ kiện ngoài phiên bản. [Hợp đồng và kiểm thử](../../../Docs/process/evidence/oc07-versioned-ports.md)
- [x] 3.10 POS-19-S5 POS-25-S4 POS-29-S7 Cổng đọc hiệu lực loại, cặp, năng lực theo pha, lịch khám chung và giờ làm cá nhân. Kiểm không có cấu hình, thu hồi, tăng ca hai lần và khoảng giờ thiếu đệm. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-shared-calendar.md)

## 4. Application và unit test

- [x] 4.1 LAN-02-S1 LAN-02-S3 Tách lệnh đăng ký và thu hồi trạm. Unit chỉ Owner duyệt qua kênh quản trị, thu hồi đúng một máy.
- [x] 4.2 LAN-03-S1 LAN-03-S2 POS-01-S1 Tạo phiên và đổi vị trí. Unit phiên cũ mất quyền, heartbeat không gia hạn.
- [x] 4.3 POS-01-S2 POS-06-S3 Giới hạn query danh sách theo người và việc. Unit lọc cả dữ kiện ngoài phạm vi và nhắc việc.
- [x] 4.4 LAN-04-S1 POS-02-S1 Xử lý tiếp nhận trùng và chuyển đúng lượt. Unit trả ID đang mở khi được phép.
- [x] 4.5 POS-02-S2 POS-02-S3 POS-02-S7 Xem trước đúng đợt theo quyền, kiểm lại phiên bản và đối chiếu sổ, sao căn cứ theo phiên bản hoặc đưa về nháp chỉnh. Unit danh sách chờ không nhân đôi, chờ đo và không giữ giường nếu chưa đủ điều kiện. [Kiểm thử](../../../Docs/process/evidence/oc07-patient-directory.md)
- [x] 4.6 POS-03-S1 POS-03-S3 Giao người khám và bắt đầu. Unit giao việc chưa tính giờ và từ chối người cũ.
- [x] 4.7 POS-03-S2 Kết thúc thiếu dữ kiện và bổ sung. Unit trả bàn đúng đệm, cập nhật cùng kết quả khám.
- [x] 4.8 POS-04-S1 POS-04-S2 Xác nhận phần việc cá nhân. Unit lấy người làm từ phiên, từ chối phân công hết hiệu lực.
- [x] 4.9 POS-04-S3 POS-04-S4 Phân biệt dừng, tiếp tục và ghi thay. Unit giữ ACTUAL và tách người ghi khỏi người làm.
- [x] 4.10 POS-05-S1 POS-05-S3 Tạo và trả yêu cầu bổ sung có lý do. Unit chỉ đúng người được sửa nguồn và gửi lại.
- [x] 4.11 POS-05-S2 POS-05-S4 Xác nhận, ghi ra viện và tái kiểm. Unit không tự đóng liệu trình hoặc sửa số buổi. [Bằng chứng](../../../Docs/process/evidence/oc07-record-confirmation.md).
- [x] 4.12 LAN-04-S2 LAN-04-S3 LAN-04-S8 Đối chiếu riêng kết quả tạo người và nhận lượt khi chưa rõ. Unit trả kết quả cũ đúng quyền, từ chối nội dung khác và kỳ cũ. [Bằng chứng](../../../Docs/process/evidence/oc07-intake-receipts.md)
- [x] 4.13 POS-07-S2 POS-07-S4 Tự ghép, xét lại và can thiệp. Test một cặp hợp lệ không giao cho hai lượt.
- [x] 4.14 POS-08-S1 POS-08-S2 Chuyển, ghi và so sánh nháp. Test người chưa nhận không xem được hoặc ký thay. [Kiểm thử](../../../Docs/process/evidence/oc07-order-draft.md).
- [x] 4.15 POS-08-S4 POS-10-S1 Sao căn cứ đúng hiệu lực sau kiểm sổ hoặc bác sĩ xác minh quên sổ. Unit không sao ngoại lệ buổi trước. [Kiểm quên sổ và dùng lại chỉ định](../../../Docs/process/evidence/oc07-clinical-ui.md#quên-sổ-và-phiếu-ngoài).
- [x] 4.16 POS-09-S1 POS-09-S2 POS-09-S4 Xác nhận đo theo ca ở Tiếp nhận và theo phân công ở bác sĩ, Hướng dẫn và làm mới điều phối. Unit từ chối phiên bản sai, thiếu quyền.
- [x] 4.17 POS-10-S2 POS-10-S3 Gửi và giải quyết phiếu ngoài. Kiểm quyền, đối chiếu phiếu gốc, mở đồng thời và chuyển chờ khám. [Kiểm unit và Chromium](../../../Docs/process/evidence/oc07-clinical-ui.md#quên-sổ-và-phiếu-ngoài).
- [x] 4.18 POS-11-S1 POS-11-S3 POS-13-S5 Nối kiểm điều kiện và xác nhận vượt vào duyệt, giao và bắt đầu. Unit không dùng quyết định lượt khác. [Kiểm ba chế độ và đổi cấu hình](../../../Docs/process/evidence/oc07-clinical-ui.md#hàng-chờ-duyệt-và-ba-chế-độ-chính-sách) · [Kiểm vượt từng lượt](../../../Docs/process/evidence/oc07-clinical-ui.md#xác-nhận-vượt-số-buổi-trên-web).
- [x] 4.19 POS-12-S1 POS-12-S2 Ghi từng quyết định hoặc cả hai nguyên tử. Kiểm quyền riêng, cùng phiên bản và giữ phần đã duyệt. [Kiểm Unit, Chromium và PostgreSQL](../../../Docs/process/evidence/oc07-clinical-ui.md#hàng-chờ-duyệt-và-ba-chế-độ-chính-sách).
- [x] 4.20 POS-12-S3 POS-12-S4 Trả, bổ sung, từ chối hoặc kết thúc khi ra về. Kiểm gửi lại cần căn cứ mới và lệnh ra về chỉ chạy sau khi trả bàn, có xác nhận. [Kiểm Chromium và PostgreSQL](../../../Docs/process/evidence/oc07-clinical-ui.md#hàng-chờ-duyệt-và-ba-chế-độ-chính-sách).
- [x] 4.21 POS-13-S3 POS-13-S4 Ghi quyết định dừng hẳn. Unit kiểm lý do, quyền riêng và vệ sinh cuối.
- [x] 4.22 POS-14-S1 LAN-03-S4 Xác nhận công đoạn và thu hồi đúng phiên trong một giao dịch. Unit và Chrome kiểm đối chiếu sau mất phản hồi, lỗi thu hồi, gửi lại đúng mã và cô lập tài khoản kế tiếp. [Bằng chứng](../../../Docs/process/evidence/oc07-shared-exit.md). [Menu sáu vị trí và đăng xuất trên header](../../../Docs/process/evidence/oc07-workstation-menu.md).
- [x] 4.23 POS-15-S1 POS-15-S2 Tách kết thúc theo nguồn và chuyển viện. Unit giữ số thực, ngày ký, người ghi và việc mở. [Kết quả 4.23](../../../Docs/process/evidence/oc07-course-closure.md)
- [x] 4.24 POS-15-S3 POS-15-S4 POS-15-S5 Xử lý sai lệch liên tiếp và ghi hành chính. Unit kiểm bàn giao đích danh, quyền ra viện riêng và căn cứ. [Phần đã kiểm](../../../Docs/process/evidence/oc07-local-readiness.md) · [Giao kiểm giữa đợt theo A, trả hai lần và kiểm lại quyền](../../../Docs/process/evidence/oc07-mid-record-check.md) · [Bàn giao cuối đợt](../../../Docs/process/evidence/oc07-dispatch-peak-proof.md).
- [x] 4.25 POS-16-S1 POS-16-S2 POS-16-S3 Truy vấn theo dõi đợt mở. Unit lọc đúng ngày và quyền kể cả chưa điều trị. [Bằng chứng POS-16](../../../Docs/process/evidence/oc07-course-tracking.md).
- [x] 4.26 POS-17-S1 POS-17-S2 Tra và ghi nhận số theo quyền. Unit đối chiếu trước ghi, đụng hồ sơ và đính chính. Hoàn tất luồng nhập tay. Kiểm thiết bị ở 7.36. [Bằng chứng](../../../Docs/process/evidence/oc07-web-patient-workspace.md)
- [ ] 4.27 POS-17-S3 POS-17-S4 Ghi, đọc, thay và xóa ảnh. Unit kiểm từng quyền và lịch sử độc lập.
- [x] 4.28 POS-18-S1 POS-18-S2 POS-18-S3 Điều chỉnh luồng nhập theo nhóm. Unit giữ đợt dở, tách nguồn ngoài và quyền ghi. [Đối chiếu và quyền Excel Q74](../../../Docs/process/evidence/oc07-workbook-access.md).
- [x] 4.29 POS-19-S2 POS-19-S3 Đồng bộ đánh giá thật, mô phỏng, dự báo và giải thích. Ca giả cho cùng thứ tự khi cùng đầu vào. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-operational-overview.md)
- [ ] 4.30 POS-20-S4 POS-21-S5 Ghi một công khám từ kết quả và đoạn bàn giao. Unit bổ sung không sinh công mới.
- [ ] 4.31 POS-20-S1 POS-21-S4 Ghi căn cứ giá, phân bổ và chưa phân bổ cho lần hoàn thành. Unit lỗi audit không ghi nửa kết quả.
- [ ] 4.32 POS-22-S1 POS-22-S2 Xem trước, bổ sung và sửa giá. Unit từ chối khi tập đích thay đổi hoặc thiếu lý do đính chính.
- [ ] 4.33 POS-22-S4 Ghi nhắc các kỳ đã xuất giao nhau. Unit chỉ gỡ đúng kỳ đã lưu phiên bản mới nhất.
- [x] 4.34 POS-23-S2 POS-23-S3 Ghép truy vấn tổng quan. Unit lọc có mặt trước khi lấy lớn nhất, giữ giờ chốt. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-operational-overview.md)
- [ ] 4.35 POS-24-S5 POS-24-S1 POS-24-S3 LAN-04-S5 Kiểm trạng thái và quyền trên lệnh. Unit từ chối việc mới từ phiên cũ. [Phần đã kiểm](../../../Docs/process/evidence/oc07-local-readiness.md) [Kiểm local](../../../Docs/process/evidence/oc07-gates-checks.md). [Tắt nháp khi đang gửi](../../../Docs/process/evidence/oc07-exam-quick-handoff.md).
- [x] 4.36 POS-25-S1 POS-25-S2 Tạo và thay mẫu có phiên bản. Test ký lại đúng phạm vi. [Kiểm thử](../../../Docs/process/evidence/oc07-template-publishing-and-signing.md)
- [x] 4.37 POS-26-S1 POS-26-S2 POS-26-S3 Lập danh sách kỳ và chốt tải. Test chạy bù, lặp lệnh và nhắc xuất lại. [Kiểm thử Application](../../../Docs/process/evidence/oc07-record-period-exports.md)
- [x] 4.38 POS-27-S1 POS-27-S2 POS-27-S5 POS-27-S6 Tìm toàn kho theo quyền, phân trang và mở ba ngày hoạt động tại dòng. Unit không tự gộp khi trùng tên và điện thoại, chỉ tạo người khác sau khi phân biệt đủ, không vượt xung đột định danh duy nhất. [Kiểm thử](../../../Docs/process/evidence/oc07-patient-directory.md)
- [x] 4.39 POS-28-S1 POS-28-S2 Điều phối giao đích danh, người nhận bắt đầu và hoàn tất hướng dẫn. Test bàn giao đúng tải và không tự ghi thay. [Bằng chứng](../../../Docs/process/evidence/oc07-coordination-workspace.md)
- [x] 4.40 POS-29-S1 POS-29-S2 POS-29-S3 POS-29-S4 POS-29-S5 Nối dồn lịch với phân công và kiểm lại. Test giữ việc thật, nhân viên tự đặt giờ, Điều phối chỉnh tăng ca, chuyển chiều không lặp khám.
- [x] 4.41 POS-30-S1 POS-30-S2 Chuyển trách nhiệm và nhắc tồn. Test chặn bỏ sót hoặc tự chốt. Thử riêng bác sĩ có và thiếu quyền, được và chưa được giao khi không có phòng riêng. Quyền đó không tự cấp ra viện. [Bàn giao, kiểm quyền, tồn cuối ngày và 40 ảnh Chrome](../../../Docs/process/evidence/oc07-record-responsibility.md).
- [ ] 4.42 POS-31-S1 POS-31-S2 Tổng hợp ngày và giá máy. Test đúng một lần và thiếu giá.
- [x] 4.43 POS-26-S4 POS-26-S5 Lưu lịch và chính sách theo phiên bản. Kiểm ngày đóng, việc thật và kỳ đang chạy. [Migration 087 và kiểm thử](../../../Docs/process/evidence/oc07-calendar-period-versions.md)
- [x] 4.44 POS-18-S5 POS-14-S5 Tách xác nhận đã nhập phần mềm cũ khỏi ghi thay có căn cứ. Test quyền, phiên bản và sửa sau xác nhận. [Kiểm thử](../../../Docs/process/evidence/oc07-legacy-entry.md)
- [x] 4.45 POS-28-S7 POS-28-S8 POS-28-S3 POS-28-S4 POS-28-S5 LAN-04-S6 POS-29-S10 Áp điều kiện hướng dẫn, đo, phiên bản và người thật ở mọi chế độ. Duyệt cả nhóm ngay hoặc từ chối cả nhóm, tính lại, không giữ chỗ dự kiến. Kiểm lại trước khi chèn. Tái hiện thiếu FINISH_GUIDE sau START_GUIDE. Chặn giữ giường lẫn bắt đầu, kể cả bản cũ và giao muộn. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-dispatch-actions.md)
- [x] 4.46 POS-02-S5 POS-02-S6 POS-02-S7 POS-27-S8 LAN-04-S8 Tách lưu riêng với tạo và nhận. Unit ca ngừng nhận giữa hai bước, có lượt đang mở và sổ vừa đổi. Trả đúng kết quả từng bước, không tạo lại người hoặc thêm lượt. [Bằng chứng](../../../Docs/process/evidence/oc07-intake-receipts.md)
- [x] 4.47 POS-32-S1 POS-32-S2 POS-32-S3 Gộp từng lần thực hiện, lọc đợt chờ và đã ra viện. Kiểm API, PostgreSQL, phân quyền, nhật ký và hai tệp Excel.

## 5. Infrastructure, migration và PostgreSQL 18

- [x] 5.1 LAN-05-S1 Soạn phần IAM của migration và quyền SQL. PG kiểm nâng cấp không thêm vai trò cho người cũ, giữ một Owner.
- [x] 5.2 POS-05-S1 POS-05-S2 Soạn phần lâm sàng và ràng buộc hồ sơ. PG chặn sai lượt, sai liệu trình và ra viện lần hai.
- [ ] 5.3 LAN-05-S1 Cập nhật manifest cho cài mới và nâng cấp. PG đối chiếu định danh, lịch sử, phiên bị loại và số bảng theo G3. [Đã chốt local 54d1523, 26 → 54, hoàn tác và phục hồi hai bản web. Chờ G3 trên máy đích](../../../Docs/process/evidence/oc07-53-upgrade-restore.md)
- [x] 5.4 LAN-02-S3 LAN-03-S2 Lưu trạm và phiên. PG thu hồi máy hoặc quyền khi đang thao tác không để lọt lệnh ghi tiếp theo.
- [x] 5.5 POS-01-S2 POS-03-S3 Truy vấn danh sách có phạm vi. PG thay phân công loại dữ liệu cũ khỏi cả danh sách và chi tiết.
- [x] 5.6 LAN-04-S1 POS-02-S2 PG chạy song song hai lần tiếp nhận và xác nhận sổ. Chỉ một lượt, một mục hàng chờ.
- [x] 5.7 LAN-04-S2 POS-04-S1 PG tranh chấp bước và ghi thay. Kiểm một kết quả, một lần tính, audit đúng người.
- [x] 5.8 POS-05-S2 POS-05-S4 PG kiểm đính chính đồng thời với ra viện. Không bỏ sót hồ sơ bị trả, giữ dấu mốc cũ và ngày tái xuất. [Bằng chứng](../../../Docs/process/evidence/oc07-record-recheck.md).
- [x] 5.9 LAN-01-S2 LAN-05-S2 Kiểm khóa duy nhất của vòng điều phối và mất khóa. PG không có hai nguồn gán, không mở Auto sau lỗi. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-dispatch-actions.md)
- [x] 5.10 LAN-02-S1 LAN-02-S2 Kiểm adapter chứng thư cho host. Đúng đích thì kết nối, sai tên, sai hạn và chưa ghép bị chặn.
- [x] 5.11 LAN-02-S2 LAN-02-S3 Kiểm adapter định danh trạm và xoay chứng thư. Máy cũ mất quyền mà trạm còn lại vẫn dùng được.
- [x] 5.12 POS-07-S3 POS-24-S4 Đưa lựa chọn nhận việc và chính sách vào 061. PG kiểm dữ liệu cũ, mặc định mới và phiên bản.
- [x] 5.13 POS-20-S2 POS-22-S2 Tạo ràng buộc giá phiên bản. PG chặn chồng khoảng, số âm và sửa ngoài phạm vi.
- [ ] 5.14 POS-17-S2 POS-17-S4 Lưu định danh và ảnh bằng migration bổ sung sau 064 theo G3. PG kiểm quyền và nhật ký không chứa nội dung ảnh. [Đã kiểm định danh, hoãn ảnh](../../../Docs/process/evidence/oc07-local-queue.md)
- [x] 5.15 POS-08-S4 POS-11-S2 Kiểm liên kết bản nháp, chỉ định và chu kỳ theo thiết kế bổ sung sau 064. PG giữ lịch sử sau thay mã và đổi phiên bản. [Kiểm thử](../../../Docs/process/evidence/oc07-order-revisions.md).
- [x] 5.16 POS-12-S1 POS-12-S3 LAN-04-S4 Lưu yêu cầu và kết quả. PG hai bác sĩ tranh quyền chỉ chốt một phiên bản. [Kiểm 077 và gửi đồng thời](../../../Docs/process/evidence/oc07-clinical-ui.md#hàng-chờ-duyệt-và-ba-chế-độ-chính-sách).
- [x] 5.17 POS-09-S1 POS-13-S4 Khóa khi nhận suất ngày và duyệt đo. PG không trùng khi bắt đầu song song hoặc phát lại.
- [x] 5.18 POS-07-S2 POS-19-S2 Kiểm tranh chấp bàn, người và tải giữa khám và điều trị. PG không vượt tải hoặc ghi trùng. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-shared-calendar.md)
- [ ] 5.19 POS-21-S2 POS-21-S5 Tạo dữ kiện báo cáo theo lần theo thiết kế bổ sung sau 064. PG đối soát với đoạn thật và bàn giao khám.
- [ ] 5.20 POS-22-S1 POS-22-S4 Thử hai lệnh sửa giá, lỗi giữa nhóm và xác nhận lưu cũ. PG giữ tổng và nhắc hợp lệ.
- [ ] 5.21 POS-22-S3 POS-24-S3 Tạo XLSX theo kỳ. Kiểm bảy trang, công thức độc hại trong dữ liệu giả, chính xác tiền, giới hạn và phần bị ẩn.
- [x] 5.22 POS-23-S1 POS-23-S4 Thử truy vấn tại cùng snapshot với giữ chỗ và đính chính khi đọc. PG đối chiếu theo nguồn. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-operational-overview.md)
- [x] 5.23 POS-25-S1 POS-11-S4 POS-27-S1 PG thử lịch sử mẫu, người trùng tên và mốc loại sau nâng cấp. Đối chiếu liên kết và thiếu nguồn. Đối chiếu Q98 khi chỉ định không theo gói và chống tham chiếu sang mục không có trong phiên bản. [Kiểm thử](../../../Docs/process/evidence/oc07-clinical-decisions-and-template-history.md)
- [ ] 5.24 POS-26-S2 POS-26-S3 POS-31-S2 PG thử đính chính song song khi xuất. Không mất phiên bản và không nhân giá máy. [Đã kiểm đính chính qua kỳ, giá máy hoãn](../../../Docs/process/evidence/oc07-period-persistence.md)
- [x] 5.25 POS-28-S1 POS-29-S2 POS-30-S1 PG thử hai người cùng giao và chuyển pha. Không trùng giữ tài nguyên hoặc bỏ việc. [Khóa PostgreSQL, kiểm bàn giao và 72 ảnh Chrome](../../../Docs/process/evidence/oc07-concurrent-assignments.md).
- [x] 5.26 POS-26-S4 POS-18-S5 PG kiểm bổ sung ngày và đính chính khi đã sao chép. Giữ dữ liệu thật, báo cần đối chiếu. [Kiểm PostgreSQL và Chrome](../../../Docs/process/evidence/oc07-period-reconciliation.md)
- [x] 5.27 POS-19-S5 POS-25-S4 POS-29-S11 LAN-04-S6 Kiểm migration trên dữ liệu cũ và mới, hai giao dịch tranh cùng bác sĩ, tải giám sát và giường. Một mục cũ làm hoàn tác cả nhóm, gửi lại không phân đôi. Kiểm nguồn chuyển ca cùng người khác liệu trình, ID tài nguyên sai loại, giữa dự kiến và thực tế khác chủ. Không tạo phiên vượt giờ gốc khi thiếu giờ cá nhân. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-shared-calendar.md)
- [x] 5.28 POS-27-S3 POS-27-S4 POS-27-S5 POS-27-S6 PG thử hai quầy tạo đồng thời, mã cũ trùng dải mới, qua năm, chỉ biết năm hoặc chưa rõ. Giữ mã cũ, cấp mã duy nhất và phân biệt được hai người chung điện thoại đã đối chiếu. Chặn cùng định danh duy nhất. [Kiểm thử](../../../Docs/process/evidence/oc07-patient-directory.md)

## 6. Bootstrap, presentation và thử kết nối

- [x] 6.1 LAN-01-S1 LAN-01-S2 Nối container, host, Auto và reminder độc lập Electron. Test tiến trình chạy khi hai trạm đóng. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-dispatch-actions.md)
- [x] 6.2 LAN-02-S2 LAN-03-S3 Giới hạn origin, xác thực máy, startup và kênh cục bộ. HTTP từ trạm không thể bootstrap hoặc reset Owner.
- [x] 6.3 LAN-03-S1 LAN-03-S2 POS-01-S1 Nối đăng nhập, đổi vị trí và thu hồi. HTTP kiểm hết hạn, đổi người và xóa quyền trên hai phiên.
- [x] 6.4 LAN-04-S1 POS-02-S1 POS-02-S2 HTTP tiếp nhận và đối chiếu chỉ định. Hai yêu cầu trùng dẫn về cùng lượt theo quyền.
- [x] 6.5 POS-03-S1 POS-03-S2 POS-03-S3 HTTP phân công, bắt đầu và bổ sung khám. Người cũ nhận xung đột hoặc bị từ chối, không ghi đè.
- [x] 6.6 POS-04-S1 POS-04-S2 POS-04-S4 HTTP xác nhận bước. Gửi người làm giả bị chặn, ghi thay đúng quyền có audit.
- [x] 6.7 POS-05-S1 POS-05-S2 POS-05-S3 HTTP trả, gửi lại, duyệt và ra viện. Lệnh vượt quyền hoặc thiếu điều kiện không đổi dữ liệu.
- [x] 6.8 POS-01-S2 POS-06-S3 Kiểm GET danh sách, chi tiết, tệp và báo cáo. Đổi ID không đọc được việc người khác. [Bằng chứng](../../../Docs/process/evidence/oc07-record-workspace.md)
- [x] 6.9 LAN-02-S3 LAN-03-S2 POS-06-S3 Nối SSE sau commit. Kiểm rollback không phát và thu hồi chặn luồng đang mở.
- [x] 6.10 LAN-04-S2 LAN-04-S3 Kiểm mất phản hồi qua HTTP và tải lại. Trùng key trả kết quả đúng quyền, đổi payload nhận 409.
- [ ] 6.11 LAN-01-S1 LAN-02-S1 LAN-06-S1 Thử hai thiết bị có trình duyệt được phép với dữ liệu giả qua API. Ghi phiên bản, vai trò và lượt thấy trên cả hai máy hoặc ghi Not Run. [Hai trình duyệt cục bộ, thiết bị thật Not Run](../../../Docs/process/evidence/oc07-local-readiness.md)
- [x] 6.12 POS-07-S1 POS-08-S2 POS-09-S2 Nối API chuyển khám, nháp và đo. HTTP từ chối đổi đích hoặc ký thay. [Kiểm thử](../../../Docs/process/evidence/oc07-order-revisions.md).
- [x] 6.13 POS-10-S3 POS-11-S5 POS-12-S3 Nối xác minh và danh sách chung. HTTP thiếu nguồn chờ đối chiếu và từ chối người ngoài quyền. [Kiểm qua Chromium, HTTP và PostgreSQL](../../../Docs/process/evidence/oc07-clinical-ui.md#quên-sổ-và-phiếu-ngoài).
- [x] 6.14 POS-13-S5 POS-14-S3 POS-15-S4 Kiểm HTTP vượt số buổi, chặn tự duyệt và ghi hoàn thiện cùng ra viện trong một giao dịch khi đủ hai quyền. Đạt kiểm phạm vi, hoàn tác, chống lặp, thu quyền và hồi quy luồng tách bước. [Bằng chứng](../../../Docs/process/evidence/oc07-clinical-ui.md#hoàn-thiện-hồ-sơ-và-ghi-ra-viện).
- [ ] 6.15 POS-16-S3 POS-17-S3 POS-18-S2 Kiểm API dữ liệu hạn chế, ảnh nhỏ, tải mẫu và tải tệp. Không rò qua lỗi, cache, SSE. [Đã kiểm quyền theo dõi và thu hồi phiên ở POS-16-S3](../../../Docs/process/evidence/oc07-course-tracking.md). Đã kiểm API mẫu, tệp, tải lỗi, thu hồi và nhật ký theo [Đối chiếu và quyền Excel Q74](../../../Docs/process/evidence/oc07-workbook-access.md). Giữ mở phần ảnh theo quyết định hoãn. [Phân tách phạm vi](../../../Docs/process/evidence/oc07-local-queue.md)
- [x] 6.16 POS-19-S3 POS-23-S4 Kiểm HTTP kế hoạch và số tức thời. Trả đúng cách chọn người và thời điểm dữ liệu. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-operational-overview.md)
- [ ] 6.17 POS-20-S4 POS-21-S4 POS-22-S5 Kiểm báo cáo, tải và nhắc kỳ. HTTP người có quyền ngày không đọc được tiền.
- [ ] 6.18 POS-24-S5 POS-22-S2 POS-24-S3 LAN-04-S5 Kiểm sửa giá, đổi cấu hình ở máy A. Máy B bị chặn dù chưa nhận SSE. [Kiểm local](../../../Docs/process/evidence/oc07-gates-checks.md). [Tắt nháp khi đang gửi](../../../Docs/process/evidence/oc07-exam-quick-handoff.md).
- [x] 6.19 LAN-03-S5 LAN-03-S6 LAN-01-S3 Phục vụ web cùng miền với API. Kiểm phiên, cache, CSRF, SSE và liên kết cũ. [HTTPS và Chrome](../../../Docs/process/evidence/oc07-local-readiness.md)
- [x] 6.20 POS-25-S2 POS-27-S1 POS-28-S1 POS-29-S1 Kiểm API theo quyền cho mẫu, tra cứu, hướng dẫn và khoảng khả thi. Từ chối sai đối tượng. [Bằng chứng](../../../Docs/process/evidence/oc07-record-workspace.md)
- [ ] 6.21 POS-26-S3 POS-30-S1 POS-31-S2 Kiểm API chuyển trách nhiệm, tệp kỳ và giá máy. Chặn tải sau thu hồi. [Đã kiểm quyền tải tệp kỳ và thu hồi, giá máy hoãn](../../../Docs/process/evidence/oc07-period-persistence.md)
- [x] 6.22 POS-26-S5 POS-18-S5 POS-14-S5 Kiểm API lịch, trường sao chép và ghi thay. Trả đúng phạm vi, chặn dữ liệu cũ. [HTTPS, PostgreSQL và Chrome](../../../Docs/process/evidence/oc07-field-api.md)
- [x] 6.23 POS-01-S4 LAN-04-S7 POS-28-S3 POS-19-S5 Thử hai trạm đổi chế độ, thu quyền giữa phiên, bàn giao và bác sĩ nhận đúng bước trực tiếp. Từ chối sai vị trí, không cấp quyền qua tài khoản cũ hoặc sự kiện. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-dispatch-actions.md)
- [x] 6.24 POS-02-S1 POS-02-S5 POS-02-S6 POS-02-S7 POS-27-S6 LAN-04-S8 API với hai tài khoản Tiếp nhận độc lập. Kiểm nhận cùng người, mất phản hồi sau mỗi bước, hết ca, chỉ định đổi và thu quyền trước phát lại. Một lượt hoạt động, không ghi chồng hoặc trả dữ liệu ngoài quyền. [Kiểm thử](../../../Docs/process/evidence/oc07-patient-directory.md)

## 7. Website React và kiểm tra trải nghiệm theo tác vụ

- [x] 7.1 LAN-02-S2 LAN-03-S1 ARC-09-S1 Rà UX ghép trạm, đăng nhập, phân quyền và lỗi. Ghi nguồn tham khảo nếu có, component dùng lại và các trạng thái còn thiếu.
- [x] 7.2 LAN-01-S2 LAN-02-S2 Mở web không cần Electron. Smoke kiểm đúng cơ sở, thiết bị và phiên bản giao diện.
- [x] 7.3 LAN-02-S1 LAN-02-S3 LAN-05-S4 Hiển thị cấp máy, thu hồi và sai phiên bản. Component không cho đăng nhập sai đích.
- [x] 7.4 LAN-03-S1 POS-01-S1 POS-01-S3 Làm chọn vị trí và cấp quyền. Component đổi người không khôi phục dữ liệu cũ, liên kết sai bị chặn.
- [x] 7.5 POS-06-S1 POS-06-S2 LAN-04-S3 ARC-09-S2–S3 Rà bảng, toast, modal, ngăn chi tiết. Kiểm trạng thái nháp, lỗi tại trường, lệch phiên bản, mất mạng, chặn gửi lặp và một thông báo khi SSE trùng kết quả lưu.
- [x] 7.6 LAN-04-S3 LAN-03-S2 Che nội dung, đồng bộ lại và đối chiếu nháp. Test chỉ giữ nháp đúng phiên và không tự gửi.
- [x] 7.7 POS-06-S1 POS-06-S2 Dùng Confirmation và khóa đích theo ID. Component kiểm Escape, nhấp ngoài, focus và chặn ghi hai lần.
- [x] 7.8 POS-02-S1 POS-02-S3 POS-02-S4 POS-27-S5 POS-27-S6 Rà thao tác nhập tay ở Tiếp nhận, Danh sách bệnh nhân và Lượt hôm nay. Thử tìm toàn kho, trùng tên, trùng lượt, chỉ định thay đổi và thiếu căn cứ. Ca quét lỗi theo 7.36 ở đợt sau. [Bằng chứng](../../../Docs/process/evidence/oc07-web-patient-workspace.md)
- [x] 7.9 POS-02-S1 POS-02-S4 POS-02-S5 POS-02-S6 POS-27-S8 LAN-04-S1 LAN-04-S8 Browser kiểm tìm ngay, tạo và nhận, lưu riêng, kết quả một phần và mất phản hồi. Không phải tìm lại, không nhận trùng. [Kiểm thử](../../../Docs/process/evidence/oc07-web-patient-workspace.md)
- [x] 7.10 POS-02-S2 POS-02-S3 POS-02-S7 Hiển thị bản tóm tắt để đối chiếu sổ và nhận một thao tác, chuyển sai lệch và kết quả kiểm. So lượt thao tác với luồng cũ, không bỏ căn cứ, kiểm chờ đo và hướng dẫn. [Bằng chứng](../../../Docs/process/evidence/oc07-web-patient-workspace.md) · [Đối chiếu từ dòng tìm](../../../Docs/process/evidence/oc07-figma-intake.md)
- [x] 7.11 POS-03-S1 POS-03-S2 Rà UX khám. Đủ nhận việc, bắt đầu, bổ sung, bàn giao và lỗi.
- [x] 7.12 POS-03-S1 POS-03-S3 Làm danh sách và nhận khám. Browser đổi bác sĩ khi nhập không ghi đè. [Bằng chứng](../../../Docs/process/evidence/oc07-record-workspace.md)
- [x] 7.13 POS-03-S2 POS-03-S4 Làm hoàn thành và bổ sung. Browser trả bàn đúng lúc, quầy nhận đúng lượt. [Bàn khám và người nhận](../../../Docs/process/evidence/oc07-exam-quick-handoff.md).
- [x] 7.14 POS-04-S1 POS-04-S3 Rà UX kỹ thuật viên. Có từng pha, dừng, đổi người và mất phản hồi.
- [x] 7.15 POS-04-S1 POS-04-S2 POS-04-S6 POS-04-S7 Làm danh sách phần việc và xác nhận. Browser không nhận bước người khác, đổi gán làm mới đúng quyền. [Bàn giao trên web](../../../Docs/process/evidence/oc07-team-review.md).
- [x] 7.16 POS-04-S3 POS-04-S5 POS-04-S6 POS-06-S3 KTV báo, Điều phối nhận độc lập với bàn giao và dừng. Nhắc đến hạn riêng từng pha. Browser xác nhận đã thấy không nhả tài nguyên. [Bằng chứng](../../../Docs/process/evidence/oc07-four-workspaces.md).
- [x] 7.17 POS-05-S1 POS-05-S2 Rà UX hồ sơ. Có trả, gửi lại, sửa sau chốt và điều kiện ra viện theo G2. [Chrome giữa và cuối đợt, xác nhận tại cơ sở theo 1.5](../../../Docs/process/evidence/oc07-mid-record-check.md) · [Rà đính chính sau chốt](../../../Docs/process/evidence/oc07-record-recheck.md).
- [x] 7.18 POS-05-S1 POS-05-S3 Làm danh sách, trả có lý do và gửi lại. Browser đúng người nhận yêu cầu bổ sung. [Bằng chứng](../../../Docs/process/evidence/oc07-record-workspace.md)
- [x] 7.19 POS-05-S2 POS-05-S4 Làm xác nhận và rà lại. Browser hiển thị căn cứ, lịch sử và việc còn thiếu. [Bằng chứng](../../../Docs/process/evidence/oc07-record-recheck.md).
- [x] 7.20 POS-06-S1 POS-06-S2 ARC-09-S4 Kiểm bàn phím, focus, giảm chuyển động, nền đặc và tương phản tại 1024×768 và 1440×900 cho quầy và khám. Không đổi đích khi sắp xếp. [Bằng chứng](../../../Docs/process/evidence/oc07-workspace-ux.md).
- [x] 7.21 POS-06-S2 POS-06-S3 ARC-09-S5 Kiểm hai cỡ quầy, thêm 390×844 cho trang di động. So sánh nút và thông báo giữa các trang. Thu hồi giữa hiệu ứng không để lộ dữ liệu hoặc toast cũ. [Bằng chứng](../../../Docs/process/evidence/oc07-workspace-ux.md).
- [x] 7.22 POS-07-S3 POS-08-S2 POS-09-S1 Rà UX nhiệm vụ, nháp, chờ đo. Ghi nguồn nếu có và trạng thái không có cặp hoặc chờ bác sĩ. [Bằng chứng](../../../Docs/process/evidence/oc07-workspace-readiness.md).
- [x] 7.23 POS-10-S2 POS-11-S3 POS-12-S2 Rà UX bàn khám, hàng chung, đánh giá loại và rà chuỗi. Có trạng thái thiếu một quyền. [Kiểm bốn kích thước và phân quyền](../../../Docs/process/evidence/oc07-clinical-ui.md).
- [x] 7.24 POS-13-S3 POS-14-S1 POS-15-S5 POS-33-S1 POS-33-S2 POS-33-S3 Rà UX dừng, đăng xuất và kết thúc. Xác định đường xử lý sau mất phản hồi, sửa sau ra viện. [Hướng dẫn và kiểm thử từng màn hình](../../../Docs/process/evidence/oc07-interruption-exit-paper.md). [Nhập nhanh và đối chiếu trên web](../../../Docs/process/evidence/oc07-quick-fields.md). [Mở nhanh trong bảy module](../../../Docs/process/evidence/oc07-quick-actions.md).
- [x] 7.25 POS-16-S2 POS-17-S3 POS-18-S3 Rà UX định danh, theo dõi và lịch sử. Có trùng hồ sơ, ẩn ảnh và một phần nhóm lỗi. [Ảnh ẩn trên UI, hai mốc theo dõi và thử lại 95/100 nhóm](../../../Docs/process/evidence/oc07-patient-ux.md). QR và quyền mở ảnh thực tế vẫn hoãn. Bổ sung [Đối chiếu và quyền Excel Q74](../../../Docs/process/evidence/oc07-workbook-access.md).
- [x] 7.26 POS-19-S2 POS-23-S4 Rà UX điều phối và tổng quan. Phân biệt số đang chờ, đủ điều kiện và thời điểm chốt.
- [ ] 7.27 POS-20-S3 POS-21-S4 POS-22-S4 POS-24-S1 Rà UX giá, phân bổ, Excel và công tắc. Có dữ liệu thiếu, xem trước, thu hồi và việc dở.
- [x] 7.28 POS-07-S3 POS-19-S2 Nối lựa chọn nhiệm vụ và giải thích phương án. Browser qua ca giữ lựa chọn. [Kiểm thử và màn hình](../../../Docs/process/evidence/oc07-work-preferences.md).
- [x] 7.29 POS-08-S2 POS-08-S4 Hiển thị nháp và so sánh trên cùng biểu mẫu. Browser thấy cả mục bị bỏ, không nhầm phạm vi. [Kiểm thử](../../../Docs/process/evidence/oc07-order-draft.md).
- [x] 7.30 POS-09-S2 POS-10-S1 Ghi đo và xử lý quên sổ tại đúng lượt. Browser kiểm dữ liệu theo W4, không phải tìm lại. [Kiểm cùng lượt](../../../Docs/process/evidence/oc07-clinical-ui.md#quên-sổ-và-phiếu-ngoài).
- [x] 7.31 POS-10-S2 POS-12-S3 Hiển thị phiếu ngoài và yêu cầu chung. Browser hai bác sĩ cùng xem, một kết quả. [Kiểm hàng duyệt và phiếu ngoài](../../../Docs/process/evidence/oc07-clinical-ui.md).
- [x] 7.32 POS-11-S3 POS-12-S1 Hiển thị cảnh báo và hai quyết định. Browser không xác nhận phần thiếu quyền. [Đã kiểm ba chế độ, ký chung và hàng duyệt chia quyền](../../../Docs/process/evidence/oc07-clinical-ui.md#hàng-chờ-duyệt-và-ba-chế-độ-chính-sách).
- [x] 7.33 POS-13-S5 POS-14-S1 POS-14-S2 Đạt Chrome cho vượt số buổi, đăng xuất đúng máy và ghi thay có căn cứ. [Xác nhận vượt số buổi](../../../Docs/process/evidence/oc07-clinical-ui.md#xác-nhận-vượt-số-buổi-trên-web) · [Máy dùng chung](../../../Docs/process/evidence/oc07-shared-exit.md) · [Điều phối ghi thay](../../../Docs/process/evidence/oc07-proxy-completion.md).
- [x] 7.34 POS-15-S1 POS-15-S5 Tách kết thúc đợt, kiểm giấy và ghi ra viện. Chrome kiểm kết thúc sớm 6/15, chặn khi còn vệ sinh, đính chính trước và sau ra viện, giữ mốc gốc và kiểm phần sửa. [Bằng chứng](../../../Docs/process/evidence/oc07-closure-paper.md) [Bàn khám và người nhận](../../../Docs/process/evidence/oc07-exam-quick-handoff.md).
- [x] 7.35 POS-16-S2 POS-18-S2 Nối lọc chưa bắt đầu và quyền nhập. Browser không lẫn hai mốc, không lộ nhóm sai. [Đã kiểm danh sách theo dõi POS-16-S2](../../../Docs/process/evidence/oc07-course-tracking.md). [Đối chiếu và quyền Excel Q74](../../../Docs/process/evidence/oc07-workbook-access.md).
- [ ] 7.36 POS-17-S1 POS-17-S4 Nối QR và ảnh tùy chọn. Desktop kiểm mất đầu đọc, trùng và xóa có lý do. Chủ dự án chuyển cả QR và lưu ảnh sang đợt sau.
- [ ] 7.37 POS-20-S3 POS-21-S4 POS-22-S3 Làm báo cáo giá trị. Browser đối chiếu thiếu giá, chưa phân bổ và tệp trên cùng kỳ.
- [ ] 7.38 POS-22-S1 POS-22-S2 POS-22-S4 Làm xem trước nhóm và nhắc kỳ. Browser hủy không đổi tổng, lưu đúng kỳ.
- [x] 7.39 POS-23-S1 POS-23-S2 POS-23-S4 Làm tổng quan. Browser hai kích thước tách kỳ và thời điểm, không đếm đôi. [Kiểm cục bộ](../../../Docs/process/evidence/oc07-operational-overview.md)
- [ ] 7.40 POS-24-S1 POS-24-S3 Làm cấu hình quy trình. Browser một xác nhận, kiểm phần ẩn và việc cũ. [Phần đã kiểm](../../../Docs/process/evidence/oc07-local-readiness.md) [Tắt nháp khi đang gửi](../../../Docs/process/evidence/oc07-exam-quick-handoff.md).
- [ ] 7.41 LAN-01-S3 POS-25-S1 POS-27-S2 POS-28-S1 Rà UX luồng web, lịch sử, mẫu và hướng dẫn trên thiết bị đích. Có phiên bản và trạng thái lỗi. [Đã kiểm trên Chrome local, cảm ứng mô phỏng và bốn kích thước](../../../Docs/process/evidence/oc07-web-ux-741.md). Chờ LAN-01-S3 trên điện thoại được duyệt ngoài phòng khám.
- [ ] 7.42 POS-26-S1 POS-29-S1 POS-30-S2 POS-31-S1 Rà UX khoảng trống, hồ sơ và báo cáo. Tách quyền và đơn vị đếm. [Bộ lọc và bàn giao cùng 7.46](../../../Docs/process/evidence/oc07-period-ux.md) · [Kiểm hai trạm, khoảng trống, thiếu đệm, kỳ và việc tồn](../../../Docs/process/evidence/oc07-gap-ux.md). Đã kiểm phần vận hành local. Còn giao diện giá máy POS-31-S1 đã hoãn.
- [x] 7.43 POS-25-S2 POS-27-S2 POS-11-S1 Browser mở ba ngày có hoạt động, mở rộng theo khoảng và trở lại đúng dòng, chọn mẫu và rà ngày 21. Kiểm nháp đúng lượt. [Bằng chứng Bệnh nhân](../../../Docs/process/evidence/oc07-web-patient-workspace.md) · [Bằng chứng Bàn khám](../../../Docs/process/evidence/oc07-clinical-ui.md)
- [x] 7.44 POS-28-S1 LAN-01-S3 LAN-03-S5 Browser điện thoại thao tác hướng dẫn và thực hiện. Kiểm phân quyền khi đổi người. [Bằng chứng](../../../Docs/process/evidence/oc07-coordination-workspace.md) · [Giao lần đầu](../../../Docs/process/evidence/oc07-figma-intake.md)
- [x] 7.45 POS-29-S1 POS-29-S2 POS-28-S2 Browser chọn phòng và xem khoảng. Kiểm lịch thay đổi trước ghi. [Bằng chứng](../../../Docs/process/evidence/oc07-coordination-workspace.md)
- [ ] 7.46 POS-26-S2 POS-30-S2 POS-31-S1 Browser đối chiếu kỳ và báo cáo ngày. Kiểm thiếu việc và tách giá máy. [Kho tệp và API](../../../Docs/process/evidence/oc07-period-persistence.md) · [Đối chiếu vòng đầu](../../../Docs/process/evidence/oc07-period-review.md) · [Đợt UX và kiểm tra Chrome sau góp ý](../../../Docs/process/evidence/oc07-period-ux.md). Còn phần giá máy trên báo cáo giá trị đang hoãn.
- [x] 7.47 POS-26-S5 POS-18-S5 Rà UX lịch nghỉ, cách tính kỳ và danh sách sao chép trước các việc 7.48–7.49.
- [x] 7.48 POS-26-S4 POS-26-S5 Thực hiện trang lịch và xem trước kỳ. Browser thử nghỉ lễ, mở bù và xung đột.
- [x] 7.49 POS-18-S5 POS-14-S5 Kiểm browser khi sao chép bị từ chối, ghi thay thiếu quyền và đối chiếu lại sau sửa. [Chrome, phân quyền và 136 ảnh](../../../Docs/process/evidence/oc07-legacy-clipboard.md). [Diễn tập Chrome và đo thao tác](../../../Docs/process/evidence/oc07-uat-six-records.md).
- [x] 7.50 POS-23-S5 POS-06-S4 POS-29-S6 POS-25-S5 POS-19-S5 Rà UX cho ĐP01–ĐP08, cấu hình và duyệt cặp, phân người, bước bác sĩ và các trạng thái bị chặn trước 7.51.
- [x] 7.51 POS-28-S7 POS-28-S8 POS-23-S5 POS-23-S6 POS-23-S7 POS-06-S4 POS-28-S5 POS-28-S6 POS-29-S6 POS-29-S7 POS-29-S11 POS-19-S5 Làm và kiểm browser theo bản duyệt 7.50. Thử năm nhóm, duyệt N lượt, giữ lựa chọn khi đổi phòng hoặc trục, khe ngắn, tăng ca, cùng người và ngoại lệ ở 1440×900 và 1024×768. [Bằng chứng 7.51](../../../Docs/process/evidence/oc07-dispatch-751.md).
- [x] 7.52 POS-27-S2 POS-27-S7 POS-27-S8 POS-06-S4 Browser kiểm ba màn hình, số đếm theo lượt và người, lọc chưa xong, tạm vắng, chuyển ca, giữ vị trí. Thử dữ liệu rỗng và hàng nghìn người ở 1440, 1024, 390 và 320 px, zoom 200%, bàn phím, focus, nháp, mất mạng và thu quyền. [Bằng chứng Bệnh nhân](../../../Docs/process/evidence/oc07-web-patient-workspace.md) · [POS-06-S4](../../../Docs/process/evidence/oc07-dispatch-751.md)
- [x] 7.53 POS-32-S1 POS-32-S2 POS-32-S3 Thay tab ngày, thêm tab ra viện, lọc ngày, xem chi tiết và tải Excel. Kiểm trình duyệt nhiều kích thước và trạng thái thiếu dữ liệu.
- [x] 7.54 POS-27-S9 Tóm tắt lượt dùng chung sáu vị trí, ưu tiên Tiếp nhận. Kiểm đúng người, đúng lượt, quyền sau bàn giao, mốc thực tế, cập nhật và ảnh Chrome nhiều cỡ. [Kiểm sáu vị trí và dữ liệu lớn](../../../Docs/process/evidence/oc07-patient-summary.md)
- [x] 7.55 POS-24-S6 POS-28-S8 POS-14-S2 LAN-03-S4 LAN-05-S3 Kiểm trước ca giả. Phiếu giấy web, phân riêng, ghi thay, bố cục sau chuyển tab, nhận lại biên nhận và đối chiếu quyền sau phục hồi. [Bằng chứng local](../../../Docs/process/evidence/oc07-paper-preflight.md)
- [x] 7.56 POS-13-S4 KTV chính ghi đã dùng giường trước bước đầu, dừng không tính suất, kiểm vệ sinh và chống lặp. [Bằng chứng local](../../../Docs/process/evidence/oc07-p1-web.md)
- [x] 7.57 POS-02-S6 POS-29-S7 Điều phối tạm ngừng và mở lại nhận trong ca, quầy cập nhật và giữ nháp. [Bằng chứng local](../../../Docs/process/evidence/oc07-p1-web.md)
- [x] 7.58 POS-13-S2 Bác sĩ ký duyệt tổng suất đúng ngày, kiểm sau đo trước, không tự phân giường. [Bằng chứng local](../../../Docs/process/evidence/oc07-p1-web.md)
- [x] 7.59 POS-29-S3 Bác sĩ bổ sung khi đang làm, Điều phối phân phần còn lại tại chỗ hoặc sau chuyển, KTV trả giường cũ. [Bằng chứng local](../../../Docs/process/evidence/oc07-p1-web.md)
- [x] 7.60 POS-29-S3 Thiết lập thời hạn giữ trong cấu hình phòng khám, giữ giường, máy và nhân viên khi chuyển. Kiểm tranh chấp hai quầy, hết hạn, đối chiếu và hủy. [Bằng chứng local](../../../Docs/process/evidence/oc07-transfer-hold.md)

## 8. Bộ cài và kiểm chứng tại cơ sở bằng dữ liệu giả

- [ ] 8.1 LAN-01-S2 LAN-05-S2 Khởi động dịch vụ trên máy chủ ngoài được cấp cho thử nghiệm. Sau restart host hoạt động trước đăng nhập, Auto chờ khi bất thường.
- [ ] 8.2 LAN-02-S2 LAN-05-S1 Triển khai host kèm web. Kiểm phạm vi mạng và trình duyệt không cần cài ứng dụng. [Gói web thử tại máy phát triển](../../../Docs/process/evidence/oc07-94-local.md).
- [ ] 8.3 LAN-05-S1 LAN-05-S4 Thử nâng cấp từ bản một máy. Đối chiếu dữ liệu, yêu cầu tải lại tab cũ và chặn ghi sai phiên bản. [Hạ tầng cục bộ và tab cũ](../../../Docs/process/evidence/oc07-local-readiness.md) [Nâng cấp và chặn tab cũ](../../../Docs/process/evidence/oc07-stations-g6.md)
- [ ] 8.4 LAN-06-S2 Thử quay lui trước ghi mới. Đối chiếu phiên bản và chỉ một nguồn ghi mở lại. [Hoàn tác SQL cục bộ trước ghi](../../../Docs/process/evidence/oc07-period-persistence.md) [Diễn tập quay lui trước ghi và thu hồi phiên trên cụm tạm](../../../Docs/process/evidence/oc07-web-pitr.md). [Đo và phục hồi trên máy thử](../../../Docs/process/evidence/oc07-e5d1e4e-regression.md).
- [x] 8.5 LAN-06-S2 Diễn tập hoàn tác sau ghi mới. Xác nhận cô lập, bảo toàn giao dịch, đối chiếu chênh lệch và người duyệt mở lại. [Phát hiện chênh lệch ở chế độ chỉ đọc](../../../Docs/process/evidence/oc07-local-readiness.md) · [Diễn tập local dừng ghi, đối chiếu hai bản và duyệt mở đúng một nguồn](../../../Docs/process/evidence/oc07-restored-periods.md)
- [ ] 8.6 LAN-01-S1 LAN-06-S1 Thử web từ hai mạng, mất Internet phải chặn ghi. Tách kết quả khỏi OC-06 6.27 Windows, xuất Excel đúng quyền, lưu hash.
- [ ] 8.7 LAN-05-S2 LAN-06-S1 Đối chiếu OC-06 6.28 khi Restart thật và 00:00 chưa đăng nhập. Kiểm chạy bù sau PG chậm, không trùng việc. [Khởi động PG chậm, chưa reboot OS](../../../Docs/process/evidence/oc07-local-operations.md)
- [ ] 8.8 LAN-01-S1 LAN-06-S1 Đối chiếu OC-06 6.30 khi được phép dùng đích Cloudinary thử. Kiểm checksum, mất mạng, retry và mốc WAL.
- [ ] 8.9 LAN-05-S3 Đối chiếu OC-06 6.32 khi được cấp quyền. Owner mở khóa và phục hồi độc lập lên máy tách biệt, nguồn cũ bị cô lập.
- [ ] 8.10 LAN-05-S3 LAN-04-S2 Đo RPO và RTO gồm đối chiếu OPS-05. Chặn kỳ, phiên và lệnh cũ trên mọi máy trước và sau mở lại. [Đo lưu WAL và phát lại đến mốc, chưa xác nhận RPO hay RTO](../../../Docs/process/evidence/oc07-web-pitr.md). [Đo ghi đồng thời trên VPS và khôi phục trên NVMe PC](../../../Docs/process/evidence/oc07-write-load.md). [Kiểm lại quyền khi đối chiếu OPS-05](../../../Docs/process/evidence/oc07-899cc62-local.md). [Đo và phục hồi trên máy thử](../../../Docs/process/evidence/oc07-e5d1e4e-regression.md).
- [ ] 8.11 LAN-06-S3 LAN-02-S3 LAN-03-S2 Đối chiếu OC-06 7.1 về phiên, quyền và SSE. Ghi độ trễ thu hồi và tải theo profile đã chốt. [Đo thu hồi trên loopback](../../../Docs/process/evidence/oc07-local-readiness.md) [20 phiên giả lập](../../../Docs/process/evidence/oc07-local-operations.md) [Đo 20 phiên SSE](../../../Docs/process/evidence/oc07-94-local.md). [Kiểm local](../../../Docs/process/evidence/oc07-gates-checks.md). [Năm lần thu hồi và 20 phiên cục bộ](../../../Docs/process/evidence/oc07-web-pitr.md). [Thu hồi quyền nhiều trạm và kiểm G5 cục bộ](../../../Docs/process/evidence/oc07-station-rights.md). [Thu hồi một trong 20 trạm với tải nền](../../../Docs/process/evidence/oc07-899cc62-local.md).
- [ ] 8.12 LAN-06-S3 LAN-01-S1 LAN-06-S1 Đối chiếu phần còn lại OC-06 7.1 về tải, backup và báo cáo. Ghi counts, bộ nhớ, thời gian và kết luận từng NFR. [Đo API khi sao lưu](../../../Docs/process/evidence/oc07-local-operations.md) [Tải hỗn hợp](../../../Docs/process/evidence/oc07-local-workflow.md) [Đo tải khi sao lưu](../../../Docs/process/evidence/oc07-94-local.md). [Kiểm local](../../../Docs/process/evidence/oc07-gates-checks.md). [Kiểm lại khi sao lưu và đọc báo cáo](../../../Docs/process/evidence/oc07-web-pitr.md). [Đo ngân sách thử trên máy dùng chung](../../../deploy/uat/README.md). [Kiểm môi trường Linux trước UAT](../../../Docs/process/evidence/oc07-94-vps.md#kiểm-môi-trường-linux-trước-uat). [Thử mTLS trên VPS](../../../Docs/process/evidence/oc07-94-vps.md#kiểm-vps-thử-qua-internet--29122026). [Đo ghi đồng thời trên VPS và khôi phục trên NVMe PC](../../../Docs/process/evidence/oc07-write-load.md). [Đo báo cáo khi sao lưu và so 54 bảng sau ghi](../../../Docs/process/evidence/oc07-899cc62-local.md). [Đo và phục hồi trên máy thử](../../../Docs/process/evidence/oc07-e5d1e4e-regression.md).
- [ ] 8.13 LAN-04-S1 LAN-04-S2 LAN-04-S3 Thử đồng thời trên các máy thật, ngắt Internet trước và sau commit. Đối chiếu audit, cả hai màn hình và số lượt. [Đã cắt phản hồi sau ghi trên hai phiên Chrome, chờ kiểm thực địa](../../../Docs/process/evidence/oc07-local-readiness.md) [Hai trạm trong bản sao gói](../../../Docs/process/evidence/oc07-94-local.md). [Lặp lại mất phản hồi trên loopback](../../../Docs/process/evidence/oc07-web-pitr.md). [Thu hồi quyền nhiều trạm và kiểm G5 cục bộ](../../../Docs/process/evidence/oc07-station-rights.md).
- [ ] 8.14 POS-02-S1 POS-03-S1 POS-04-S1 POS-05-S2 Diễn tập một lượt từ quầy đến ra viện theo G2. Ghi từng người, bước, trạng thái, dữ liệu đếm và bằng chứng bản cài. [Một lượt HTTPS qua sáu vị trí](../../../Docs/process/evidence/oc07-local-workflow.md) [Diễn tập Chrome và đo thao tác](../../../Docs/process/evidence/oc07-uat-six-records.md). [Bàn khám và người nhận](../../../Docs/process/evidence/oc07-exam-quick-handoff.md).
- [ ] 8.15 POS-17-S1 POS-18-S4 Kiểm máy đọc thật bằng dữ liệu giả và kiểm sao chép và đối chiếu thủ công. Ghi rõ giới hạn thiết bị. [Chép thủ công và thu hồi, chưa thử đầu đọc](../../../Docs/process/evidence/oc07-003ab7c-local.md) [Kiểm từng biên nhận W9](../../../Docs/process/evidence/oc07-e5d1e4e-regression.md). [Diễn tập Chrome và đo thao tác](../../../Docs/process/evidence/oc07-uat-six-records.md).
- [ ] 8.16 POS-14-S1 LAN-03-S4 LAN-04-S4 Thử đổi người, mất phản hồi và tranh chấp trên trạm dùng chung. Không nhân việc hay lộ dữ liệu. [Diễn tập trên Chrome cục bộ](../../../Docs/process/evidence/oc07-local-readiness.md) [Hồ sơ và máy dùng chung](../../../Docs/process/evidence/oc07-local-workflow.md) [Máy dùng chung và duyệt cùng phiên bản](../../../Docs/process/evidence/oc07-stations-g6.md) [Thu hồi quyền nhiều trạm và kiểm G5 cục bộ](../../../Docs/process/evidence/oc07-station-rights.md). [Diễn tập Chrome và đo thao tác](../../../Docs/process/evidence/oc07-uat-six-records.md).
- [ ] 8.17 POS-22-S3 POS-23-S4 LAN-04-S5 Đối soát hai báo cáo trên hai trạm, quyền và thiết lập khi đổi cấu hình. Lưu kết quả theo revision. [Đã kiểm hai trạm local, KPI, Báo cáo ngày và Ra viện](../../../Docs/process/evidence/oc07-report-stations.md). Còn phần giá trị 7 trang POS-22-S3 sau 5.21 và 7.37 khi mở lại phạm vi tính công.
- [ ] 8.18 POS-24-S4 LAN-05-S5 Kiểm đợt mở, ảnh đã xóa, giá, trạm và nhắc kỳ sau phục hồi. Chưa đối chiếu xong thì chặn sử dụng. [Bằng chứng local về đợt mở, mốc rà loại, giá nền, trạm và nhắc kỳ](../../../Docs/process/evidence/oc07-restored-periods.md). Còn quyền ảnh, xóa sau mốc và phân bổ trong giai đoạn tắt.
- [ ] 8.19 LAN-01-S3 LAN-03-S5 LAN-03-S6 Kiểm hai thiết bị thật và mạng đứt. Ghi phiên bản trình duyệt, bằng chứng thu hồi và quyền tệp. [Hai hồ sơ mTLS, chờ hai thiết bị thật](../../../Docs/process/evidence/oc07-local-readiness.md) [Thu hồi quyền nhiều trạm và kiểm G5 cục bộ](../../../Docs/process/evidence/oc07-station-rights.md).
- [ ] 8.20 POS-26-S1 POS-26-S2 POS-29-S3 POS-31-S2 Diễn tập đợt qua ba kỳ và sửa sau xuất. So lượt, pha, ngày vắng, tổng tiền và dữ liệu nhận. [Đã kiểm ba kỳ, đính chính qua ngày và biên nhận nội bộ](../../../Docs/process/evidence/oc07-three-periods.md). Còn tổng tiền đang hoãn và đối chiếu đầu nhận thực tế. [Hồi quy ba kỳ](../../../Docs/process/evidence/oc07-e5d1e4e-regression.md).
- [ ] 8.21 LAN-01-S1 LAN-06-S1 Thử đầy đủ HTTPS, gia hạn chứng thư, tài nguyên tĩnh, API và SSE trên một tên miền thử. Kiểm CSDL chỉ có đường riêng. [Cấp lại trên clinic.test](../../../Docs/process/evidence/oc07-local-operations.md) [Thử lại trên loopback](../../../Docs/process/evidence/oc07-94-local.md). [Kiểm lại thay chứng thư trên hai ngữ cảnh](../../../Docs/process/evidence/oc07-web-pitr.md). [Thu hồi quyền nhiều trạm và kiểm G5 cục bộ](../../../Docs/process/evidence/oc07-station-rights.md).
- [ ] 8.22 LAN-05-S6 LAN-05-S7 Tạo tác vụ cron 00:00 Việt Nam, khóa và chạy bù. Kiểm kỳ Việt Nam khi VPS dùng UTC, mất điện và khởi động hai tác vụ. [Diễn tập local, chưa thử VPS](../../../Docs/process/evidence/oc07-local-readiness.md) [Tác vụ web và phục hồi thử](../../../Docs/process/evidence/oc07-local-operations.md) [Chạy bù sau lỗi bản tạm](../../../Docs/process/evidence/oc07-899cc62-local.md). [Mẫu cron UTC, báo thiếu bản thứ hai và khởi động lại](../../../Docs/process/evidence/oc07-8eaeef3-local.md). [Kiểm cron trùng chạy bù qua 00:00](../../../Docs/process/evidence/oc07-1d81fdb-local.md).
- [ ] 8.23 LAN-05-S6 Luân phiên hai bản đã kiểm. Kiểm lỗi khóa, hết chỗ, bản hỏng, lỗi công bố và giữ đủ WAL, không xóa bản tốt trước. [Diễn tập local, chưa thử VPS](../../../Docs/process/evidence/oc07-local-readiness.md) [Tác vụ web và phục hồi thử](../../../Docs/process/evidence/oc07-local-operations.md) [Kiểm thay đổi trước khi dọn](../../../Docs/process/evidence/oc07-94-local.md). [Kiểm xung đột và giữ chuỗi WAL trên local](../../../Docs/process/evidence/oc07-web-pitr.md). [Chặn bản hỏng ngay trước công bố](../../../Docs/process/evidence/oc07-899cc62-local.md). [Kiểm dấu hai bản khi thiếu chỗ và phục hồi theo WAL](../../../Docs/process/evidence/oc07-8eaeef3-local.md). [Đo và phục hồi trên máy thử](../../../Docs/process/evidence/oc07-e5d1e4e-regression.md). [Luân phiên qua giao ngày](../../../Docs/process/evidence/oc07-1d81fdb-local.md).
- [ ] 8.24 LAN-05-S7 LAN-06-S2 Thử khôi phục cả hai bản bằng dữ liệu giả cách ly. Đo dung lượng đỉnh, thời gian và so kịch bản tăng trưởng 5–10 năm. [Diễn tập local, chưa thử VPS](../../../Docs/process/evidence/oc07-local-readiness.md) [Tác vụ web và phục hồi thử](../../../Docs/process/evidence/oc07-local-operations.md) [Đo hai bản và so tăng trưởng](../../../Docs/process/evidence/oc07-94-local.md). [Dùng WAL phục hồi riêng từng bản tới cùng một mốc](../../../Docs/process/evidence/oc07-web-pitr.md). [Đo ghi đồng thời trên VPS và khôi phục trên NVMe PC](../../../Docs/process/evidence/oc07-write-load.md). [Phát lại hai bản tới cùng mốc](../../../Docs/process/evidence/oc07-899cc62-local.md). [Hoàn tác và đo tải riêng](../../../Docs/process/evidence/oc07-e5d1e4e-regression.md). [Phục hồi sau chạy bù qua giao ngày](../../../Docs/process/evidence/oc07-1d81fdb-local.md).
- [ ] 8.25 LAN-04-S6 LAN-04-S7 POS-29-S10 POS-29-S12 POS-29-S13 POS-19-S5 Diễn tập hai trạm bằng dữ liệu giả. Đổi người, giờ, quyền và chính sách khi chờ. Đối chiếu lịch, nhật ký và không phát sinh khám hay giữ tài nguyên trùng. [Hai phiên Chrome cục bộ, chưa chạy tại cơ sở](../../../Docs/process/evidence/oc07-local-readiness.md) [Hai quầy tranh một giường](../../../Docs/process/evidence/oc07-stations-g6.md) [Kiểm qua Danh mục và SSE, chưa thử máy thật](../../../Docs/process/evidence/oc07-003ab7c-local.md) [Đo ghi đồng thời trên VPS và khôi phục trên NVMe PC](../../../Docs/process/evidence/oc07-write-load.md). [Tranh giường và kiểm lệnh gửi lại khi đang sao lưu](../../../Docs/process/evidence/oc07-899cc62-local.md). [Thu hồi quyền giữa lệnh, SSE và ghi lặp trên hai phiên Chrome](../../../Docs/process/evidence/oc07-8eaeef3-local.md). [8 ca lịch chung và 3 ca chèn trên máy thử](../../../Docs/process/evidence/oc07-e5d1e4e-regression.md).

## 9. G5–G7, quyết định và bàn giao

- [x] 9.1 LAN-06-S1 G5 ghi revision, lint, typecheck, build, test và scan. Liệt kê lỗi, người xử lý và kết quả chạy lại. [54d1523 · 13/13 bước local, 757/757 bài kiểm, kết quả scan và lần thử lỗi. Chủ dự án chốt local. Rà G5 riêng trên bản phát hành](../../../Docs/process/evidence/oc07-91-g5-local.md)
- [x] 9.2 LAN-06-S1 POS-01-S2 Self-review ARC-05 ở lượt riêng, xác minh OpenSpec, quyền và rollback. Không còn phát hiện chặn chưa xử lý. [Rà bản local sau fc8bdac, kết quả và giới hạn phát hành](../../../Docs/process/evidence/oc07-local-review-92.md). Không thay G5, G6 hay nghiệm thu thực địa.
- [ ] 9.3 POS-02-S3 POS-03-S2 POS-04-S4 POS-05-S4 Ghi kết quả UAT của đúng người cho ca ngoại lệ, thiếu dữ liệu, ghi thay và đính chính. Không tự ký UAT. [Bộ ca 9.3](../../../Docs/process/evidence/oc07-93-uat.md) · [Đối chiếu kỹ thuật local](../../../Docs/process/evidence/oc07-93-local.md). Chủ dự án chốt bản local. Chưa có biên bản của người thử tại cơ sở. [Diễn tập Chrome và đo thao tác](../../../Docs/process/evidence/oc07-uat-six-records.md).
- [ ] 9.4 LAN-06-S1 G6 đối chiếu artifact, hash, bộ cài, NFR, ca từ xa, UAT và phương án sự cố. Ghi Go hoặc No-Go có nguồn và điều kiện. [Phiếu chuẩn bị G6, chưa có quyết định](../../../Docs/process/evidence/oc07-94-local.md). [Bổ sung bằng chứng local sau f578262](../../../Docs/process/evidence/oc07-web-pitr.md). [Đối chiếu 17 bước và gói local](../../../Docs/process/evidence/oc07-stations-g6.md) [003ab7c · 17 bước và bản dựng đối chứng](../../../Docs/process/evidence/oc07-003ab7c-local.md) · [Chuẩn bị VPS thử, CI/CD và kịch bản tại cơ sở](../../../Docs/process/evidence/oc07-94-vps.md) [Thử mTLS trên VPS](../../../Docs/process/evidence/oc07-94-vps.md#kiểm-vps-thử-qua-internet--29122026). [Đo ghi đồng thời trên VPS và khôi phục trên NVMe PC](../../../Docs/process/evidence/oc07-write-load.md). [Thu hồi quyền nhiều trạm và kiểm G5 cục bộ](../../../Docs/process/evidence/oc07-station-rights.md). [Đối chiếu tệp nén với G5 sạch 899cc62](../../../Docs/process/evidence/oc07-899cc62-local.md). [G5 sạch và đối chiếu gói GitHub 8eaeef3](../../../Docs/process/evidence/oc07-8eaeef3-local.md). [5004b99 · kiểm gói và các mục để lại cho cơ sở](../../../Docs/process/evidence/oc07-5004b99-local.md). [G5 gồm 28 bước, kiểm chênh lệch gói CI](../../../Docs/process/evidence/oc07-e5d1e4e-regression.md). [1d81fdb · G5 sạch và đối chiếu gói GitHub](../../../Docs/process/evidence/oc07-1d81fdb-local.md).
- [ ] 9.5 LAN-06-S2 Chỉ khi có quyền triển khai riêng, kiểm backup, kiểm đếm, cắt chuyển đúng bản và ngừng nếu sai lệch.
- [ ] 9.6 LAN-01-S1 LAN-06-S1 G7 smoke từng vị trí trên bản đã triển khai theo quyền, hướng dẫn sự cố, hỗ trợ và ghi nhận bàn giao thật.
