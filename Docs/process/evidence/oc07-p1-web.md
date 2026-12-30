# OC-07 · 7.56–7.59 và khung tải dùng chung

Ngày 30/12/2026. Kiểm trên bản web cục bộ, Chrome 159 có cửa sổ, PostgreSQL 18 và dữ liệu giả cô lập. Mốc đối chiếu `760cf21`. Không dùng VPS hoặc dữ liệu cơ sở.

## Phạm vi và căn cứ

- [5.m4a](../../requirements/oc07-2026-12-22/5.md) 37:30–41:15 và 53:50–55:00. Ghi nhận phần thực làm và điều tiết khi hết chỗ. [6.m4a](../../requirements/oc07-2026-12-22/6.md) 01:20–05:00 và 06:45–08:50. Bổ sung giữa chừng và kiểm lại nguồn lực.
- [7.m4a](../../requirements/oc07-2026-12-22/7.md) 05:00–06:35. Một lượt trong ngày là luồng thường. Ngoại lệ tổng suất theo Q37B–Q39A, D01, 1.13A và [POS-13, POS-29](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Việc duyệt ngoại lệ là lựa chọn của phòng khám.
- Đối chiếu giới hạn về bí mật thông tin và trách nhiệm chuyên môn ở [Luật Khám bệnh, chữa bệnh, điều 10, 39 và 62](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf) và [Quyết định 486/QĐ-BYT, quy trình kỹ thuật YHCT](https://benhviendakhoasongma.gov.vn/Uploads/Attachments/20260227-110823-quytrnhkthutyhct2026.pdf#page=39). Không suy quyền chuyên môn từ vai trò quản trị, không suy đã thực hiện từ việc đã giữ chỗ. Các nút, giới hạn suất và cách dừng nhận là quy tắc ứng dụng. Không dùng kết quả thử để xác nhận tuân thủ chuyên môn.

## Đối chiếu giao diện với lệnh hiện có

| Mục và ảnh | Cách kiểm | Kết quả trên dữ liệu thử |
| --- | --- | --- |
| 7.56 · POS-13-S4 · 05–07, 16 | KTV chính mở lượt đã giữ, chọn Thêm thao tác và xác nhận dùng giường. Điều phối thử dừng trước bước đầu. | `BED_CONTACT` ghi đúng lượt. Chưa chạy thủ thuật, chưa tính suất. Gửi lại bản cũ bị từ chối 409. Dừng chuyển chờ vệ sinh, không cho chọn cộng buổi. |
| 7.57 · POS-02-S6, POS-29-S7 · 01–02 | Điều phối tạm ngừng rồi mở nhận trong ca. Giữ bản nháp tại Tiếp nhận. Kiểm phiên bị thu hồi và tài khoản chỉ xem. | `INTAKE_GATE` cập nhật qua SSE, nháp giữ nguyên. Sai vị trí 403, bản cũ 409, phiên thu hồi 401, mẫu giới hạn 403. Mở cổng vẫn kiểm giờ nhận. |
| 7.58 · POS-13-S2 · 03–04, 15 | Bác sĩ đã ký chọn lượt chờ duyệt, kiểm sau đo trước nếu có, nhập tổng và căn cứ. | `APPROVE_DAY` nâng trần 1 lên 2 cho đúng người trong ngày. Đã dùng vẫn là 1, lượt còn chờ giường, không tự phân. Thiếu căn cứ bị khóa, gửi bản cũ 409. Trạng thái đã đo đọc từ lượt. |
| 7.59 · POS-29-S3 · 08–14, 17 | Bác sĩ ký bổ sung theo sổ. Điều phối chờ xong bước cũ, xem phương án, xác nhận giữ giường hoặc chuyển thực tế có lý do. KTV được giao xác nhận sạch khi đủ giờ. | `SUPPLEMENT`, `ASSIGN_REMAINDER`, `CLEAN_OLD` giữ cùng buổi. Chưa đủ giờ không trả được giường. Giữ G09 không sinh việc vệ sinh cũ. Chuyển sang G08 chỉ trả G09 sau xác nhận. Phương án lỗi thời bị chặn, tranh chấp chỉ một lần ghi thành công. |

## Khung tải và thông báo

Dùng [LoadingSkeleton](../../../src/frontend/src/components/LoadingSkeleton/LoadingSkeleton.tsx) cho mã trang và vùng chờ đọc. Bốn dạng list, detail, form và compact. Giữ điều hướng, trường đang nhập và đồng hồ còn hợp lệ. Chỉ hiện khi có chờ thật. Ảnh 15, 18–31 chụp khi tạm giữ yêu cầu mạng rồi trả kết quả của máy chủ thử. Không thay dữ liệu phản hồi.

Chrome kiểm 35 trường hợp. Có 32 lần mở đăng nhập, đổi mật khẩu, quản trị, báo cáo, danh mục, nguồn lực, điều phối, mô phỏng, tiếp nhận, lịch sử và danh sách cả sáu vị trí. Ba lần bổ sung kiểm phiếu dự phòng, tìm người khi nhập bù và tải trang Excel tại vị trí được cấp quyền. Đạt kiểm khung chờ hiện rồi biến mất, có nhãn trạng thái, không lấy focus, không tràn ngang, không báo nhầm thiếu quyền ở quầy. Kiểm giảm chuyển động trên điện thoại. Độ rộng đã chụp tùy ca gồm 320, 390, 1024, 1280, 1366 và 1440 px. Không phải ma trận mọi kích thước × mọi chức năng.

Ảnh 06 và 16. Toast nền #152f43 với chữ trắng, dấu kiểm bạc hà, nút đóng 44px. Trên KTV 390 × 844, lệch tâm dưới 1px, cách thanh hành động khoảng 12px. Kiểm thêm 320 × 680 khi giảm chuyển động. Không đưa thông tin người bệnh vào thông báo.

## Cách chạy và kết quả

Dùng cấu hình cơ sở thử theo README. Ảnh tạm ở `tmp/oc07-p1-web`, không đưa ảnh vào mã nguồn.

```powershell
npm run web:build
npm run typecheck
npm run lint
node --env-file=.env node_modules/vitest/vitest.mjs run --exclude=tmp/** tests/frontend tests/unit
node --env-file=.env node_modules/vitest/vitest.mjs run tests/integration/oc07-web-access.test.ts
node --env-file=.env scripts/oc07-shared-calendar.mjs --remainder
node --env-file=.env scripts/oc07-shared-calendar.mjs --p1 --headed --case=all
node --env-file=.env scripts/oc07-shared-calendar.mjs --p1 --headed --case=same
node --env-file=.env scripts/oc07-shared-calendar.mjs --p1 --headed --case=contact
node --env-file=.env scripts/demo/loading-skeleton.mjs --headed
```

Đạt bản dựng web, kiểu, ESLint, kiến trúc, 576 kiểm thử frontend và unit trong 83 tệp, 56 kiểm thử tích hợp phân quyền web, các luồng trên và kiểm lại riêng gate, day. Vite còn cảnh báo chỉ thị ở thư viện. Chưa chạy cả đợt G5, chưa kiểm tại phòng khám hoặc đo thời gian thao tác của người dùng thật.

## Đo thăm dò phần đọc

PostgreSQL 18, schema tách biệt. Thêm 12.000 người giả, mỗi người 4 lượt lịch sử và chỉ định, tổng cộng 48.000 lượt thêm. ANALYZE rồi dùng EXPLAIN (ANALYZE, BUFFERS) so SQL cũ và mới xen kẽ 5 lần mỗi bên. Bảng ghi trung vị thời gian thực thi, số dòng trả về và số khối đệm trúng ở lần cuối. Các lượt thêm không mô phỏng đủ mọi phiên và công đoạn thực tế.

| Truy vấn | Trước → sau (ms) | Dòng cả hai | Khối trúng trước → sau |
| --- | ---: | ---: | ---: |
| Điều phối | 11,453 → 11,936 | 12 | 1.280 → 1.281 |
| Việc theo dõi của bác sĩ | 137,893 → 137,063 | 0 | 11.036 → 11.036 |
| Việc theo dõi của KTV | 0,075 → 0,107 | 0 | 1 → 2 |

Lần cuối đọc 0 khối đĩa cho cả hai phiên bản theo bộ đếm shared read. Kế hoạch bác sĩ vẫn quét lịch sử lượt và chỉ định ở cả hai bản. Không suy hiệu năng hàng chờ đông từ tập kết quả rỗng. Cần đo tiếp với nhiều phiên thật được mô phỏng và truy vấn theo người ký trước khi chọn thêm chỉ mục. Các thay đổi dùng lại lệnh ghi, không thêm migration hay chỉ mục, không phát sinh chi phí lưu và duy trì chỉ mục mới.

## Rà phản hồi G5 ngày 30/12

Đối chiếu phản hồi về ảnh ở `1d81fdb` với mã và ca thử hiện tại. Ảnh trong bộ duyệt mới là ảnh Chrome trên dữ liệu giả, gồm 25 tình huống rà G5 ở 99 kích thước kết hợp và 31 ảnh P1, toast, khung chờ. Có 130 ảnh thuộc 56 mục xem. Một số ca lấy từ các lần kiểm riêng trong cùng đợt. Đây không phải lần chạy toàn bộ 28 bước G5 trên một commit sạch.

### Ba vấn đề ưu tiên

1. **Giao khám, ảnh cũ 01.** Tên bị cắt trên màn nhỏ. Chọn ở Điều phối → Chờ khám → người bệnh. Tách bác sĩ khỏi bàn và nút giao khi thiếu chỗ, hiển thị tên xuống dòng, đối chiếu mã nếu trùng tên, lọc theo mã và kiểm kết quả bác sĩ + bàn khi máy chủ trả về. Đã chụp trước và sau ghép EXAM-01. Kiểm tự động trùng tên và bác sĩ biến mất trước khi gửi ở `tests/frontend/clinical-work.test.tsx`. Chưa thử tên trùng tại hiện trường.
2. **Quyền, ảnh cũ 20 và 26.** Ở [kỳ xuất](../../../scripts/demo/period-review.mjs) chỉ thu nhóm quyền kỳ. Ở [đối chiếu từng trường](../../../scripts/demo/legacy-clipboard.mjs) thu quyền riêng khi hộp xác nhận đã mở. Dữ liệu trong ngăn bị xóa, lệnh ghi nhận 403, số biên nhận không tăng. Khi chỉ còn quyền đọc thì vẫn xem được, không còn nút xác nhận. Người đó vẫn được giao hồ sơ nên giữ phần được đọc phía sau. Kiểm riêng [bàn giao giữa hai tài khoản](../../../scripts/demo/records.mjs) trên hai tab của bên giao. Cả hai tab không còn mã người bệnh cùng nội dung quyết định và các phản hồi cũ, máy chủ từ chối đọc lại. Đã kiểm đổi vị trí Bác sĩ → Hồ sơ rồi F5 với xoay phiên, thu mẫu khi đang mở, quay lại bằng Back và thay người dùng. Đợt thử hai trạm thu quyền qua SSE đo từ lúc gửi PATCH đến khi ẩn lần lượt 197 và 117 ms. Không kết luận thời gian tối đa hay chứng minh xóa vật lý khỏi bộ nhớ trình duyệt.
3. **Thời gian, ảnh cũ 09.** [Kịch bản Chrome](../../../scripts/oc07-clinical-smoke.mjs) điền lý do “Rút ngắn bước trên dữ liệu thử” rồi bấm hoàn tất. Không giả tăng tốc đồng hồ để thay thời lượng trong ca này. Lần kiểm mới so `plannedEnd - plannedStart = 300000 ms` với `actualEnd - actualStart = 575 ms`. Mốc giao diện nay khớp thời gian thực tế đến giây, thêm nhãn dưới 1 giây nếu cần, giữ kế hoạch ở dòng riêng. Không suy ra 575 ms là thời lượng thực hiện chuyên môn. Vẫn chặn thu máy khi pha chèn đang diễn ra, chờ đủ thời gian và xác nhận sạch mới trả giường.

| Câu hỏi về giờ | Kết quả đối chiếu |
| --- | --- |
| Ai được kết thúc sớm? | [PerformWebStep](../../../src/backend/application/use-cases/treatments/web-steps.ts) kiểm đúng người được giao pha, quyền, phiên bản và thứ tự. Khi kết thúc trước mốc bắt đầu thật cộng thời lượng kế hoạch, người thực hiện phải nhập lý do. Thiếu lý do bị từ chối 409, có lý do lưu cờ sớm và nhật ký. Không tự hoàn tất khi hết giờ. |
| Ghi thay hay cho tiếp tục? | [Luồng vị trí](../../../src/backend/application/use-cases/patients/visit-workflow.ts) và `proxyAfter` kiểm riêng Điều phối hoặc Hướng dẫn có quyền ghi thay, đúng đối tượng và người thực hiện khác người ghi, căn cứ, lý do, giờ hiệu lực trong khoảng hợp lệ. Cho tiếp tục sau tạm dừng có thẩm quyền riêng. Không thêm quy trình duyệt mới cho kết thúc sớm. |
| Báo cáo dùng mốc nào? | [Truy vấn báo cáo](../../../src/backend/infrastructure/repositories/clinical/reporting.ts) dùng mốc thực tế, áp dụng đính chính hợp lệ. Giờ dự kiến không được điền thay. Đã kiểm báo cáo đổi ngày, nhắc xuất lại và giữ tệp cũ. |
| Các lượt sau có tính lại? | Khi đọc lại bảng đang mở ca có chính sách, [WebPlan](../../../src/backend/application/use-cases/scheduling/web-plan.ts) dựng đề xuất từ trạng thái hiện hành. Trước phân kiểm tra lại đầu vào, không ghi đè thời gian thật hoặc tự xê dịch mọi lượt đã phân chỉ vì một pha xong sớm. Kết thúc sớm vẫn có thể phải chờ pha sau, bàn giao, thiết bị, rời giường hoặc vệ sinh. Không cam kết mọi lượt sẽ được đẩy lên sớm. |

Cần chủ phòng khám và người phụ trách chuyên môn kiểm giới hạn từng quy trình trước khi dùng thật. Không suy ra chỉ cần lý do là đủ điều kiện chuyên môn. Chưa tự thêm mốc tối thiểu hay nới quyền. Nguồn tham chiếu và phạm vi tùy chỉnh ở đầu báo cáo.

### Thao tác và hiển thị

- **03–04.** Bác sĩ mở nháp do Hồ sơ chuyển. Một bảng đối chiếu thay cho hai vùng lặp. Số mục khác, thủ thuật thêm, bỏ, đổi thứ tự và số phút trong danh mục đang đọc giúp đối chiếu. Đây không phải số phút đã thực hiện. Chỉ hiện thay đổi và kiểm phạm vi trước khi ký. Ảnh 320 px có thể đã cuộn phần tóm tắt phía trước để đưa bảng vào vùng nhìn. Tiêu đề đối chiếu và hai dòng thêm, bỏ nằm trong vùng đọc được.
- **07–08.** Giờ làm dùng bộ chọn giờ 00–23, phút 00–59. Trên sơ đồ một cột, giường đang đề xuất cho người đã chọn lên đầu, không đổi dữ liệu hoặc thứ tự thuật toán. Đã thử 10 lượt, giường đề xuất G06 còn nhãn Đề xuất, phân riêng tách khỏi phân nhiều lượt. Mã phụ thuộc dữ liệu từng lần chạy.
- **11, 14–15.** Tên và mã tách khỏi ngày và liệu trình trên 1024. Hành động kiểm buổi ở cùng hàng tại 320. Bàn giao có tên truy cập và xác nhận riêng.
- **21–27.** Dùng Alt + ↑ hoặc ↓ khi focus trên một nút trong dòng để đổi dòng. Sau khi máy chủ xác nhận, ưu tiên trường tiếp theo. Một thông báo chuyển ngày và lối tắt khi chỉ có một ngày khác được phép của đúng người, đợt và lượt. Kiểm cả phím và nhấp lối tắt, không chuyển biên nhận sang ngày mới. Giữ từng xác nhận theo POS-18-S5 và 7.49. Hệ thống ngoài không có phản hồi nhập thành công. Không thêm xác nhận cả nhóm hay dựng lịch sử ngoài quyền.
- **Đo một lần bằng Chrome tự động.** Sau khi mở ngăn, bấm Sao chép → Xác nhận → Xác nhận đã nhập cho 3 trường giả. Ghi được 9 lần nhấn nút, trong đó 3 lần ở hộp thoại, 0 chuyển trang trong ClinicFlow, 3 biên nhận và 470 ms. Trình duyệt thử chặn ghi clipboard, các ô chép tay hiện đúng. Không đo đọc, gõ, đổi cửa sổ, dán hoặc thời gian phần mềm cũ. Chưa giảm số lần bấm bắt buộc của luồng chuột. Cần bấm giờ với nhân viên, đối chiếu cả sai sót trước khi quyết định gộp bước.

### Kịch bản bổ sung đã đạt

```powershell
node --env-file=.env scripts/oc07-clinical-smoke.mjs --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --book-draft
node --env-file=.env scripts/oc07-clinical-smoke.mjs --headed --workspace-readiness
node --env-file=.env scripts/oc07-clinical-smoke.mjs --headed --record-check
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --midnight --period-review
node --env-file=.env scripts/oc07-clinical-smoke.mjs --headed --record-recheck --legacy-entry
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --legacy-entry --midnight
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --legacy-entry --measure-entry
node --env-file=.env scripts/oc07-team-smoke.mjs --dispatch
node --env-file=.env scripts/oc07-station-smoke.mjs --rights
node --env-file=.env scripts/web-access-smoke.mjs
node scripts/check-process.mjs
```

Lệnh kiểm quy trình bao gồm OpenSpec strict toàn bộ, schema intent-driven và doctor. Đã kiểm mở từng mục và giải mã đủ 130 PNG trong tệp duyệt ngoại tuyến, đổi ảnh bằng phím và xem 1:1 ở 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680. Không dùng cơ sở thật, không phát hành.
