# OC-05 · Thực hiện điều trị tại quầy

> Mốc kiểm API trước khi nhận Stitch. [Kết quả mới hơn cho nhóm 50–57](oc05-ui-2026-12-18.md) cập nhật phạm vi demo, kiểm tra lúc bắt đầu, chuyển giường, máy và khay Windows.

18/12/2026 · [Phạm vi](../records.md#oc04-accept-oc05-start-20261218) · [Danh sách đầu việc](../../../openspec/changes/build-station-dashboard-and-execution-workflow/tasks.md) · [Quy tắc và kịch bản](../../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md)

## Điểm bàn giao

Đã ghi OC-04 và các sửa đổi tại quầy trong một commit cục bộ trên main, `0c3befbb95ae66d6d814c375e69d01100e892f41`. Các thay đổi OC-05 nằm trong cây làm việc sau commit này. Không thay số bảng hoặc sửa migration 040. Bản demo hiện tại phục vụ review đến OC-04. Nhóm màn hình OC-05 đang chờ [bản thiết kế Stitch 50–57](../../design/stitch/11-oc05-prompts.txt).

**Cách kiểm tra trực tiếp** trên môi trường thử đã cấu hình theo [README](../../../README.md). Chạy `npm run check` để kiểm cả mã cũ và phần mới. Dùng lệnh sau khi cần chạy riêng phần thực hiện trên cùng cơ sở thử đã cấu hình. Các bài thử tự tạo dữ liệu giả trong schema tách biệt và mở API nội bộ tạm thời.

```powershell
node --env-file-if-exists=.env node_modules/vitest/vitest.mjs run tests/unit/execution tests/integration/execution
```

## Một lượt từ phân giường đến xác nhận sạch

1. Đọc `GET /api/v1/dispatch/board`. Chọn phiên theo cả mã lượt và mã giường. Kiểm phiên bản, trạng thái, nhân viên, các bước và đoạn giường. Các lệnh dùng khóa chống gửi lặp, phiên bản cấu hình, epoch phục hồi và phiên bản phiên điều trị. Gửi lại cùng một thao tác phải dùng lại cùng khóa và nội dung.
2. Ghi tiếp xúc nếu bệnh nhân đã nằm. Nếu bắt đầu cùng lúc, ghi cả hai mốc trong lệnh bắt đầu. Hệ thống đối chiếu người thực hiện với lịch bận, kỹ năng, chỉ định và giới hạn hiện hành. Người trực xác nhận được lấy từ phiên đăng nhập. Có thể lưu giờ thực tế sớm hơn giờ nhập kèm lý do.
3. Xác nhận từng bước. Với phương pháp dùng máy, giữ cùng mã thực hiện qua chuẩn bị, chạy và kết thúc. Đánh dấu đã thấy cảnh báo giữ nguyên trách nhiệm. Nếu tạm dừng máy, cần xác nhận chuyên môn gắn đúng lần dừng và kiểm lại nguồn lực khi tiếp tục.
4. Kết thúc chuyên môn, hoặc ghi gián đoạn có quyết định tính buổi hay bảo lưu. Giường chuyển sang chờ dọn. Ghi rời giường và bắt đầu dọn cùng lúc hoặc riêng từng mốc. Nếu bệnh nhân rời trước thủ thuật đầu, vẫn dọn và không tính buổi.
5. Xác nhận sạch khi đủ thời gian dọn thực tế. Chỉ đoạn giường cuối được cộng buổi đủ điều kiện. Xác nhận lặp, phiên bản cũ và giao dịch lỗi không làm tăng số buổi.

[Hợp đồng REST](../../architecture/03-backend-lld.md) · [Router và trường nhập](../../../src/backend/presentation/routers/execution.ts) · [Điều phối giao dịch](../../../src/backend/application/use-cases/treatments/execution.ts) · [Ghi PostgreSQL](../../../src/backend/infrastructure/repositories/clinical/execution.ts)

## Đối chiếu trực tiếp

| Kịch bản | Bằng chứng và phạm vi |
|---|---|
| EXE-02, 03, 04, 09, 10 | [Máy trạng thái](../../../tests/unit/execution.test.ts) và [lượt đầy đủ](../../../tests/integration/execution.test.ts) kiểm chuyển trạng thái, giờ đến hạn, kết thúc máy, tách nhân viên khỏi tài khoản, chỉ cộng một lần. |
| EXE-02, 05 | [Tranh chấp trả giường](../../../tests/integration/execution-race.test.ts), [khám đầu](../../../tests/integration/execution-exam.test.ts) và [chuyển máy](../../../tests/integration/execution-move.test.ts). Truy vấn phải giữ cả các khoảng bận của khám đầu có session_id rỗng. Người chuyển máy không tự có dòng điều trị. |
| EXE-03, 10 | [Bảo lưu và dọn muộn](../../../tests/integration/execution-interrupt.test.ts) kiểm dừng dọn, giao người khác, lỗi audit và thử lại. |
| EXE-04, 07 | [Thay đổi chỉ định](../../../tests/integration/execution-amend.test.ts) kiểm tổng số lần dự kiến, giữ giường và tạo lại các bước chưa chạy. [Sự cố](../../../tests/integration/execution-incident.test.ts) kiểm khoảng trống giám sát, trạm đích bận, từ chối chuyển khi thiếu duyệt, thay máy khi chuyển, giữ trạng thái hỏng sau dọn. |
| EXE-04, 09, 12 | [Bàn giao trực tiếp](../../../tests/integration/execution-handoff.test.ts) và [tạm dừng](../../../tests/integration/execution-pause.test.ts) kiểm năng lực, mã lần thực hiện, phiên bản cũ, xác nhận đúng cảnh báo, bảo toàn máy, xử lý cuối ca và gián đoạn tính buổi. |
| EXE-05, 06 | [Kiểm luồng bằng đồng hồ giả](../../../tests/unit/execution-events.test.ts) và [SSE qua HTTP](../../../tests/integration/scheduling-events.test.ts). Thông báo chỉ có loại, epoch, revision chuỗi và giờ máy chủ. Khi epoch đổi phải đọc lại dữ liệu. |
| EXE-11 | [Đính chính](../../../tests/integration/execution-corrections.test.ts) kiểm sửa người, giữ bản gốc, hai lệnh tranh phiên bản, từ chối sửa mã bệnh, ghi dấu ngày có báo cáo và hoàn tác. [Mốc nửa đêm](../../../tests/unit/execution.test.ts) kiểm tách ngày Việt Nam ở mức hàm. |

## Môi trường và kết quả

Máy Windows phát triển, Node.js 24.21.0, Vitest 4.1.12, PostgreSQL 18 trong `clinicflow_test`. Một số bài tăng thời gian trên cổng đọc giờ để kiểm đủ định mức và tình huống hết ca. Không đổi đồng hồ Windows. Không đo hiệu năng phòng khám từ thời lượng kiểm thử.

Trước triển khai, lệnh ghi tiếp xúc trả 404. Trong lần chạy chung đầu, kịch bản kết hợp điều trị và đính chính chạm giới hạn mặc định 5 giây. Đã tách thành hai bài với schema riêng và thời gian chờ riêng cho các bài nhiều lệnh. Không nới ràng buộc nghiệp vụ hoặc bỏ kiểm tra.

**20/53 đầu việc OC-05 có bằng chứng ở mức đã đánh dấu.** Kiểm thử còn lại được ghi riêng trong [checklist](../../../openspec/changes/build-station-dashboard-and-execution-workflow/tasks.md). Không quy đổi số bài thử sang tỷ lệ nghiệm thu.

| Lệnh | Kết quả |
|---|---|
| `npm run check` | Đạt lint, kiểm kiến trúc 106 tệp backend thuộc năm tầng và ba chủ sở hữu, 239/239 bài unit, HTTP và frontend, TypeScript, build và 91/91 bài PostgreSQL. Có cảnh báo đóng gói chỉ thị use client của React Router. |
| OC-05 trong bộ trên | 8 bài unit và 10 bài tích hợp riêng, thêm hồi quy sự kiện và điều phối đã có. |
| `npm run test:resources`, `npm run test:intake`, `npm run test:dispatch` | Cả ba bộ kiểm qua trình duyệt đều đạt trên giao diện hiện hữu. |
| `npm run test:browser` | Chrome 159.0.8154.107 đạt bốn trạng thái kết nối, bàn phím và bố cục tại 1440×900 và 1024×768. |
| `npm run test:desktop`, `npm run test:demo` | Đạt kiểm Electron, chặn chứng thư sai, chặn khởi động trùng, phát hiện lỗi tiến trình, thu nhỏ, hủy và xác nhận thoát, ba vai trò, bệnh nhân quay lại và người từng phục vụ. Lỗi tải địa chỉ khi thử chứng thư sai là kết quả dự kiến. |
| `node scripts/check-process.mjs --report Docs/process/evidence/oc05-checks-2026-12-18.json` | Đạt 9/9. [Báo cáo đối chiếu OpenSpec và quy trình](oc05-checks-2026-12-18.json). |

**Nhận diện bộ mã kiểm thử** gồm 268 tệp theo `git ls-files --cached --others --exclude-standard src tests scripts package.json package-lock.json 'tsconfig*.json'`. Sắp theo đường dẫn, nối đường dẫn UTF-8, byte 0, nội dung gốc rồi byte 0 cho từng tệp. SHA-256 của bộ mã là `d733681d606f27148fbfe2b7e5bfd247f472e4ea6a9959c84d6957287f846345`.

## Phạm vi chưa xác nhận

- Cần kiểm thêm ngưỡng 21 và ngày trở lại ngay tại lệnh bắt đầu với lịch sử cạnh tranh, đổi máy tại cùng giường, đích bàn giao đã đủ tải, rút thủ thuật giữa ca, chuyển ca và dữ liệu tới muộn giữa nhiều máy trạng thái. Phần dự kiến của chỉ định được lập lại tuần tự theo bộ lập lịch hiện hành. Không suy diễn điều trị đồng thời từ tên gói.
- Chưa kiểm đầu cuối các đính chính nhiều đoạn qua ngày, xuất Excel và gỡ cờ sau khi lưu bản mới. Đính chính giám sát giữ nguyên mốc của đoạn để tránh tạo thời gian giám sát giả qua khoảng trống. Chưa hoàn tất kiểm tra mọi cách sửa giờ.
- **Not Run** cho màn hình OC-05, thao tác người dùng trên các màn hình này, nhắc trên khay khi ẩn, phục hồi thật sau mất điện, nghiệm thu tại phòng khám và bản cài khách hàng. Kết quả trình duyệt và Electron hiện có chỉ xác nhận hồi quy những màn hình hoặc chức năng đã tồn tại.
