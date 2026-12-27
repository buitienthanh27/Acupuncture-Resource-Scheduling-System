# OC-07 · 9.2 · Lượt tự rà soát bản local

27/12/2026 · ARC-05, LAN-06-S1, POS-01-S2. Trên `main` sau `fc8bdacc9dd56815eafe736509ee6ecf35112a11`, có thay đổi chưa commit. SHA-256 của mã và bộ thử theo `scripts/oc07-verify-local.mjs` là `4178933edd03db0dd985f8e1fd92a0c97ba5fe5b5a7201dbd5c70f2240a7d4fb`. Mã này không bao gồm tài liệu hoặc tệp phát hành.

**Kết luận 9.2** · Không còn phát hiện chặn chưa xử lý trong phạm vi tự rà bản local này. `npm run verify:local` đạt 13/13 bước, 16:12:09–16:19:26 giờ Việt Nam, mã nguồn đầu và cuối trùng nhau. `web-access` xác nhận KTV chỉ nhận đúng việc, không đọc được chi tiết ngoài phân công hoặc JSON và Excel của ba báo cáo. `report-stations` chạy lại đạt với các mốc bảng/cấu hình 12/1, 13/2, 14/3. Còn điều kiện phát hành và phần 8.17 đã ghi bên dưới.

Đây là lượt tự kiểm riêng sau khi sửa và kiểm hai trạm, thực hiện trên cùng máy phát triển. Chỉ đánh giá bản local và các luồng liên quan. Không có người duyệt độc lập, không tự ký G5, nghiệm thu người dùng hoặc G6.

## Rà soát sau triển khai

| Điểm rà | Căn cứ và kết quả |
|---|---|
| Đúng yêu cầu | [8.17](oc07-report-stations.md) phân biệt phần đếm POS-22-S3, POS-23-S4, LAN-04-S5 và đối chiếu bổ sung POS-32. Không giả định số tiền từ lượt điều trị. Không thay hợp đồng API hay migration |
| Quyền và dữ liệu | [Kiểm trạm](../../../scripts/web-access-smoke.mjs) thử KTV ngoài phân công với ID đã biết, so phản hồi với ID không tồn tại, danh sách, nhắc việc, đồng hồ và ba báo cáo. [Kiểm hai phiên](../../../scripts/demo/report-stations.mjs) đối chiếu người dùng, phiên cũ và phiên mới sau đổi quyền. Không lưu cookie hay mã phiên vào bằng chứng |
| Ghi nhận xuất tệp | [Ngày](../../../src/backend/application/use-cases/reporting/daily-export.ts), [Ra viện](../../../src/backend/application/use-cases/reporting/discharges.ts) và [KPI](../../../src/backend/application/use-cases/reporting/export-kpis.ts) kiểm quyền khi lấy dữ liệu và trước phát hành. Rà phiên, revision, lỗi xuất và nhật ký. Kiểm [ngắt xuất KPI khi dữ liệu hoặc quyền đổi](../../../tests/integration/operational-kpis.test.ts). Không coi phép thử đó là diễn tập tranh chấp riêng cho mọi định dạng |
| Đồng bộ | [FeatureGate](../../../src/frontend/src/features/account/FeatureGate.tsx) tiếp tục dùng luồng sẵn có, đọc lại cấu hình khi kết nối và khi có cập nhật. [Mô phỏng](../../../src/frontend/src/features/dispatch/SimulationPage.tsx) chặn gửi mới khi tắt và phân biệt lỗi tắt chức năng với lỗi hết phiên. Không lưu nháp ra bộ nhớ bền. Backend từ chối cả khi máy trạm chưa nhận SSE |
| Hoàn tác trước khi commit CSDL | [Kiểm schema](../../../scripts/oc07-schema-check.mjs) chạy trên dữ liệu giả. Trở về savepoint khớp cấu trúc, phiên và lịch sử cũ. Áp lại cho 39 migration, 54 bảng, giữ 5 bệnh nhân, 5 lượt, 4 chỉ định, 19 nhật ký, thu hồi 3 phiên cũ. SHA-256 cấu trúc `39a4187bb0fe72b46a6941dbed1cc5fd7858fcfcb6a31de78e7ca48458c16c19` |
| Khi đã có ghi mới | [Diễn tập phục hồi](../../../scripts/oc07-restore-drill.mjs) kiểm hai bản riêng, không kết nối ứng dụng thật. PostgreSQL từ chối ghi với mã 25006. Đối chiếu nội dung 54 bảng ở từng mốc, phát hiện đúng hai bảng có thay đổi `record_period_saves` và `clinic_operational_state`. Không đưa bản cũ lên làm nguồn ghi |

## Phát hiện và xử lý

| Mã | Hiện tượng và ảnh hưởng | Xử lý của nhóm phát triển và kiểm lại |
|---|---|---|
| 8.17-A | Phát hành Excel ra viện thành công nhưng mất số lần thực hiện trong nhật ký sau bước lọc. Ca thử cần 2, nhận thiếu trường | [Chỉ giữ số nguyên an toàn không âm](../../../src/backend/domain/identity/audit.ts). [Unit](../../../tests/unit/identity.test.ts) loại dữ liệu dòng và giá trị không hợp lệ. [PG](../../../tests/integration/discharges.test.ts) kiểm 0, hai trạm kiểm 2 cùng mã xuất, người ghi và SHA-256. Không sửa lịch sử cũ |
| 8.17-B | Sau khi tắt, API chặn đúng nhưng trạm đang mở còn nút chạy và Dashboard còn đường vào | Đồng bộ hai trang qua cấu hình, khóa ô, giữ nháp. [Test phản hồi đến trước SSE](../../../tests/frontend/dispatch.test.tsx), hai trạm tắt, bật lại và chạy thành công, không mất dữ liệu nhập |
| 8.17-C | Bộ thử tìm cả tên kỹ thuật viên trong tùy chọn ẩn nên có thể chọn nhầm phần tử | Giới hạn kiểm tra theo hàng hiển thị, chạy lại Chrome có cửa sổ và kiểm 20 ảnh với 5 kích thước |
| 9.2-D | Lần rà tài liệu đầu, liên kết từ 8.17 sang biên bản này chưa có đích | Bổ sung đúng biên bản và chạy lại kiểm tra tài liệu |

## Kết quả có thể chạy lại

Máy và dữ liệu như [biên bản hai trạm](oc07-report-stations.md). Đọc `tmp/oc07-check-nuEFu6/checks.json` và `tmp/ws-423-verify817.log` tại nơi chạy. Các tệp tạm không thuộc Git.

- `npm run verify:local` kiểm lint và ranh giới import, typecheck, 530 kiểm thử ứng dụng trong 79 tệp, build web, 179 kiểm thử PostgreSQL trong 57 tệp và kiểm schema. Vite có cảnh báo về chỉ thị module của thư viện, build kết thúc mã 0.
- `journey` đạt luồng sáu vị trí có bàn giao, vệ sinh, chỉ định, trả hồ sơ và ra viện một lần. `combined-discharge`, `record-recheck` và `paper-closure` đạt, gồm trả giấy, đính chính và mất phản hồi. `shared-exit` cố ý tạo lỗi 503 khi thu hồi phiên. Lỗi trước commit hoàn tác công đoạn, biên nhận và nhật ký. Mất phản hồi sau commit vẫn chỉ có một công đoạn, đối chiếu được biên nhận. Không tính lỗi giả lập này là sự cố của máy chủ thật.
- `npm run test:report-stations -- --headed` đạt. `node --env-file=.env scripts/system-smoke.mjs` đạt SYS-01–35, có quyền, xung đột, đồng bộ hai trạm, phiên và giao diện di động.
- `node scripts/oc07-restore-drill.mjs` đạt. Tạo ba, giữ hai, phát hiện bỏ lỡ và chạy bù. Hai lần phục hồi mất 25.631 và 18.933 mili giây trên dữ liệu thử nhỏ, mỗi bản 10 bệnh nhân, 10 lượt, 6 chỉ định và 22 nhật ký. Không dùng để cam kết RTO.
- `openspec validate --all --strict --json --no-interactive` đạt 12/12. `openspec schema validate intent-driven --json`, `openspec doctor --json`, `node scripts/check-process.mjs` (9 kiểm tra) và `git diff --check` đạt. Đã chạy qua CLI cài trên Windows.
- `npm audit --omit=dev --registry=https://registry.npmjs.org` trả về 0 cảnh báo tại thời điểm kiểm. Phạm vi chỉ là các phụ thuộc chạy ứng dụng.

## Giới hạn phát hành theo LAN-06-S1

| Phần còn thiếu | Hệ quả | Người xử lý và quyết định |
|---|---|---|
| 5.21, 7.37 và phần tiền của 8.17 | Chưa có bằng chứng cho giá trị, phân bổ và bảy trang Excel | Chủ dự án giữ hoãn tính công. Nhóm phát triển chỉ kiểm lại phần này khi mở phạm vi |
| 8.5, 8.18, kiểm từ xa và tải thật | Chưa chứng minh dừng ghi đồng thời tại cơ sở, đối chiếu mọi chênh lệch hay mở lại một đầu ghi sau sự cố | Phụ trách vận hành và chủ dự án cần diễn tập khi có môi trường. Giữ cô lập, bảo toàn bản mới và mọi giao dịch phát sinh. Chỉ mở lại sau khi đối chiếu và được duyệt |
| 9.1, 9.3, 9.4 | Chưa có artifact phát hành được duyệt, kết quả mạng thật hay nghiệm thu của sáu vị trí | Nhóm phát triển kiểm lại đúng bản đóng gói. Chủ dự án và cơ sở quyết định sau khi có VPS, tên miền, tải và UAT. Giữ bản local, chưa phát hành |

Nếu cần rút phần sửa ứng dụng này, thử bản ứng dụng ở `fc8bdac` trên bản sao dữ liệu trước. Thay đổi hiện tại không thêm migration. Không khôi phục đè CSDL, không tự ghi bù chứng từ và không mở đồng thời hai phiên bản cho ghi. Bản cũ tái hiện hai lỗi A, B nên cần đối chiếu nhật ký và cấu hình trước khi cân nhắc dùng lại.
