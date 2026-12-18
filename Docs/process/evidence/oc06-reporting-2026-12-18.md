# ClinicFlow · Phiên quầy và báo cáo OC-06

Ngày 18/12/2026 · Windows x64, Node.js 24.21.0, PostgreSQL 18 trong cơ sở kiểm thử clinicflow_test. Nhánh main, HEAD `0c3befb` cùng thay đổi OC-05 và OC-06 chưa commit. Chỉ dùng dữ liệu giả. Xem [quyết định phạm vi](../records.md#oc06-reporting-20261218), [OpenSpec](../../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) và [danh sách công việc](../../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md).

## Có thể kiểm tra gì

[Phiên và mật khẩu](../../../tests/integration/identity.test.ts) · Tài khoản Chủ phòng khám có mã khôi phục dùng một lần. Đổi mã thu hồi hiệu lực mã cũ. Khôi phục mật khẩu thu hồi phiên, đổi epoch từ chối mã của epoch trước. Kiểm tra audit và chống ghi lặp không chứa mật khẩu, mã khôi phục, cookie hay mã CSRF. Kết nối đang mở được đóng khi người dùng mất quyền, kể cả lúc không có thay đổi trên bảng.

[Excel thực hiện ngày](../../../src/backend/application/use-cases/reporting/daily-export.ts) · Cả ba vai trò dùng quyền xuất riêng. Tệp có trang Executions gồm 17 cột và Metadata gồm ngày, múi giờ, bộ lọc, mốc dữ liệu, số dòng, số lần thủ thuật và cách hiểu thời gian. Ví dụ Lan chuẩn bị và giám sát, Mai kết thúc điện châm, Lan tiếp tục xoa bóp. Có 3 dòng cho 2 lần thủ thuật. Người trực ghi nhận không tự trở thành người thực hiện. Dòng giám sát thuần có 0 phút trực tiếp. Lịch sử thiếu thời gian từng người giữ trống số phút. Giờ theo Việt Nam. Không xuất điện thoại, năm sinh hoặc ghi chú.

[Liệu trình vượt](../../../src/backend/application/use-cases/reporting/lists.ts) · Tìm theo bệnh nhân, đợt và trạng thái. Mỗi đợt 11/10 đã tính hiện một dòng vượt 1. Giữ cả đợt đã kết thúc. Không tính lần mới dự kiến hay đợt chưa biết tổng. Phân trang theo khóa liệu trình.

[Nhắc xuất lại](../../../src/backend/application/use-cases/reporting/confirm-save.ts) · Sau khi chuyển lần thực hiện duy nhất từ D sang D+1, cả hai ngày cần được xuất lại. Lưu bản rỗng của D với đủ tiêu đề và thông tin tệp chỉ giải quyết D. [Electron Main](../../../src/desktop/report-host.ts) dùng kết nối nội bộ ghim chứng thư, kiểm phiên quầy, ghi tệp mới, đồng bộ xuống ổ và đọc lại kiểm dấu SHA-256. Xác nhận gắn với phiên, người, epoch, mốc sửa ngày và mã bản xuất. Không ghi đường dẫn vào nhật ký. Thử qua demo tự động. Chưa có thao tác xuất bằng nút trên giao diện.

## Truy vết 13 mục hoàn thành thêm

| Mục | Bằng chứng và tình huống |
|---|---|
| 3.6, 3.12 | [Kết nối thật](../../../tests/integration/execution-stream.test.ts), [mốc kiểm 999 và 1.000 ms](../../../tests/unit/execution-events.test.ts), [khôi phục và tranh chấp dùng mã](../../../tests/integration/identity.test.ts). Kiểm epoch giả lập tại DB, chưa thử phục hồi vật lý. |
| 4.1, 4.2 | [Bộ tính 11 chỉ số](../../../src/backend/domain/reporting/kpis.ts) và [5 ca thử](../../../tests/unit/kpis.test.ts) cho cận 117/135, đệm chung, thiếu mẫu số, giám sát, chờ dọn, tạm vắng, hẹn lại, nguồn nhập, so sánh mô phỏng và trùng lệnh. Giới hạn trong tính toán trên dữ liệu đầu vào kiểm soát. |
| 4.5, 4.6, 4.7 | [HTTP và PostgreSQL](../../../tests/integration/reporting.test.ts), [bàn giao trực tiếp](../../../tests/integration/execution-handoff.test.ts), [giám sát](../../../tests/integration/execution-capacity.test.ts), [đính chính](../../../tests/integration/execution-corrections.test.ts), [ngắt](../../../tests/integration/execution-pause.test.ts), [nhập cũ](../../../tests/integration/intake.test.ts). Cổng clinical chỉ đọc bảng thuộc clinical. Tra cứu phiên bản và nhân viên bằng cổng resources trong cùng snapshot. |
| 4.8, 5.12 | [Đổi ngày và lưu](../../../tests/integration/execution-midnight.test.ts), [kiểm chữ ký, quyền và epoch](../../../tests/unit/reporting.test.ts), [demo Electron Main](../../../scripts/demo/main.mjs). Ghi nhắc trong giao dịch đính chính. Không gỡ nhắc khi tệp sai, bản cũ, tệp lọc, phiên khác, lỗi ghi, chữ ký sai hoặc tự khai thành công. Xác nhận lặp không nhân đôi audit. |
| 5.2, 5.3, 5.4 | [XLSX-D01](../../../tests/integration/daily-executions.test.ts), [đọc lại tệp và hủy](../../../tests/unit/reporting.test.ts), [từ chối trước gửi và kiểm hash](../../../tests/integration/reporting.test.ts). Có thử sửa giữa lần xuất đầu, ô văn bản bắt đầu bằng ký tự đặc biệt, tệp rỗng và bản nhập bù. |
| 5.10 | [Chuyển máy](../../../tests/integration/execution-move.test.ts), [chuyển giường, sự cố và dọn](../../../tests/integration/execution-incident.test.ts), [người chính trong dữ liệu nhập](../../../tests/integration/intake.test.ts). Không nhân bản người tham gia hoặc lần thực hiện. |

## Phát hiện và đối chiếu

Trước sửa, khi thủ thuật kết thúc ngày 19/12 và chỉ chỉnh giờ bắt đầu ngày 18/12, kiểm thử trả cả 18 và 19 thay vì riêng 19. [CorrectExecution](../../../src/backend/application/use-cases/treatments/correct-execution.ts) nay so sánh giờ kết thúc hiệu lực của toàn bộ thủ thuật trước và sau khi chỉnh. Kiểm thử đổi ngày và chỉnh lại cùng ngày đều qua.

[Hợp đồng API](../../architecture/03-backend-lld.md) · GET /api/v1/reports/daily-executions.xlsx nhận date và hai bộ lọc tùy chọn employeeId, procedureId. GET /api/v1/reports/course-overruns hỗ trợ patientId, courseId, status, after và limit từ 1 đến 100. GET /api/v1/reports/daily-executions/pending chỉ trả ngày, mốc sửa và thời gian. POST /api/v1/reports/daily-executions/{exportId}/saved chỉ chấp nhận bằng chứng nội bộ sau khi lưu đủ. Mức mặc định 50.000 dòng trong CLINICFLOW_EXPORT_MAX_ROWS. Quá giới hạn trả EXPORT_LIMIT_EXCEEDED. Không đổi schema, không thêm thư viện.

## Lệnh và kết quả

- `npm run check` đạt kiểm năm tầng và ba chủ sở hữu trên 120 tệp backend. 274 kiểm thử unit, HTTP và frontend trong 32 tệp. 102 kiểm thử tích hợp trong 45 tệp. Build và kiểm kiểu thành công. Vite cảnh báo gói JS chính 512,71 kB và chỉ thị use client của React Router.
- `npm run test:demo` đạt trên ba vai trò, khách quay lại, mô phỏng, lưu Excel qua Electron Main và mở lại từ khay. Hồ sơ kiểm thử riêng tự đóng.
- Thử độc lập bằng `node tmp/oc6-sample.mjs` và openpyxl 3.1.5 trong môi trường cục bộ, kiểm hai trang, 17 cột, thời gian, số dòng, mốc lớn hơn giới hạn số nguyên chính xác của JavaScript, bộ lọc và tiêu đề cố định với 2 và 10.000 dòng giả. Tệp tạm nằm ngoài Git. Chưa đo đầy đủ NFR-10 từ truy vấn tới lưu trên máy khách.
- [Kiểm quy trình](../../../scripts/check-process.mjs) từng bỏ qua mã bổ sung R3.1 trong OC-02, OC-03, OC-04 và OC-06. Đã sửa bộ đếm, phát hiện mã lạ và đối chiếu các tiêu đề với OpenSpec. Giữ nguyên hồ sơ lịch sử của từng đợt. Tổng hiện tại là 355 mục với 301 mục có dấu hoàn thành.
- Kiểm OpenSpec và quy trình dùng `openspec validate --all --strict --json --no-interactive`, `openspec schema validate intent-driven --json`, `openspec doctor --json`, `node scripts/check-process.mjs` và `git diff --check`.

## Còn mở

34/88 mục OC-06 có bằng chứng tại máy. 54 mục còn lại bao gồm ghép nguồn lịch sử cho API KPI, audit, giao diện, nghiệp vụ nhập bổ sung và vận hành Windows. Cần kiểm tải truy vấn trên dữ liệu lịch sử lớn, quá trình cấp tài khoản từ bộ cài, phục hồi PITR và hoạt động thực tế tại quầy. Chưa dùng dữ liệu thật hoặc phê duyệt UAT. Hai bộ prompt [58–61](../../design/stitch/13-oc06-account-prompts.txt) và [62–64](../../design/stitch/14-oc06-daily-prompts.txt) đang chờ mẫu Stitch. Không đổi quy tắc giao diện.
