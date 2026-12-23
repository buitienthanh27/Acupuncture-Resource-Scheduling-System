# OC-07 · Báo cáo ngày và bệnh nhân ra viện

23/12/2026 · POS-32-S1 đến S3 · Bản web nội bộ. Quyết định mới thay quy tắc tách nhiều dòng theo KTV của Excel ngày. Giữ Dashboard, nhắc xuất lại, các tệp đã tải trước đây và phân quyền hiện hành. Bản mới dùng quyền `reports:daily-execution:export` cho cả hai báo cáo.

## Sử dụng và đối chiếu

| Đầu ra | Dữ liệu và cách kiểm |
| --- | --- |
| Báo cáo ngày | Chọn ngày theo múi giờ Việt Nam, có thể lọc nhân viên và thủ thuật. Một dòng theo cặp `session_id` và `procedure_execution_id`, tính vào ngày kết thúc thực tế đã đối chiếu. Lọc một KTV vẫn giữ đủ người tham gia. Thời gian trực tiếp lấy hợp các đoạn làm trực tiếp. Giờ giám sát hiển thị riêng. Nhập lịch sử thiếu giờ từng người thì ghi thiếu. |
| Ra viện | Một dòng mỗi `treatment_courses.id` đã hoàn thiện. Ngày vào lấy từ đầu đợt. Dùng `record_completed_at` nếu còn chờ, `discharge_recorded_at` nếu đã xác nhận. Khi xác nhận vào ngày sau, đợt chuyển sang mốc mới. Không tự coi kết thúc điều trị là đã ra viện. |
| Chi tiết | Bấm tên bệnh nhân để mở đúng đợt và xem các thủ thuật đã kết thúc trong toàn đợt, kể cả ngoài ngày lọc danh sách. Bệnh chính và bác sĩ theo chẩn đoán đã ghi của lượt điều trị gần nhất trong đợt. Bệnh kèm chỉ đọc nếu hồ sơ có ghi. Thiếu dữ liệu hiển thị “Chưa ghi” hoặc dấu gạch. |
| Excel | Lưu Excel rồi Tải Excel. Tệp ra viện có hai trang Tổng hợp ra viện và Chi tiết thủ thuật, nối bằng mã đợt nội bộ. Tệp ngày có trang dữ liệu và trang thông tin xuất. Tải qua web không tự xác nhận lưu thành công trên ổ đĩa. Nhật ký lưu bộ lọc, phiên bản, số dòng và SHA-256, không ghi tên bệnh nhân. |

## Đã kiểm trên dữ liệu giả

- `tests/integration/daily-executions.test.ts`, `reporting.test.ts`, `execution-capacity.test.ts`, `execution-handoff.test.ts`, `execution-corrections.test.ts`, `intake.test.ts` và `paper.test.ts` đối chiếu bàn giao, đính chính, gián đoạn, người cùng làm, dữ liệu cũ, ca chưa kết thúc và giới hạn xuất. Đã sửa kỳ vọng cũ theo đơn vị đếm mới.
- `tests/integration/discharges.test.ts` kiểm hai đợt cùng bệnh nhân, hai ngày khác nhau sát nửa đêm Việt Nam, sai khoảng, sai đợt, chuỗi bắt đầu bằng dấu bằng, mã kiểm tệp, thu hồi phiên giữa tạo và phát tệp.
- `npm.cmd run web:build` rồi `node --env-file=.env scripts/oc07-team-smoke.mjs --overview`. Chromium 159, kích thước 1440×900, 1024×768, 768×1024, 390×844 và 320×680. Đã thử bàn phím, cảm ứng mô phỏng, giảm chuyển động, danh sách rỗng, mở chi tiết, tải cả hai tệp và kiểm mã đợt, hai KTV trong Excel. Phiên Điều phối chuyên trách không tải được danh sách, chi tiết hay Excel ra viện. Dùng lại bảng, bộ lọc, ngăn chi tiết và hộp thoại lưu chung. Chưa thử thiết bị vật lý, Safari, Firefox hoặc Excel desktop.

## Kết quả kiểm tra chung với POS-29

Trên nền `main` tại `f41284a` cùng các thay đổi đang review, 407 kiểm thử unit, HTTP và giao diện cùng 148 kiểm thử tích hợp PostgreSQL đều đạt. Kiểm tra kiến trúc, kiểu dữ liệu và build web thành công. Hai đường dẫn báo cáo trả trang web trên localhost:5173. API danh sách ra viện trả HTTP 401 khi chưa đăng nhập.

`openspec validate --all --strict --json --no-interactive`, `openspec schema validate intent-driven --json`, `openspec doctor --json`, 9 kiểm tra của `node scripts/check-process.mjs` và `git diff --check` đều đạt. Đã đánh dấu 2.28, 4.40, 4.47 và 7.53. Xem thêm [kịch bản bổ sung giữa lượt và chuyển giường](oc07-remaining-treatment.md).

## Ranh giới dữ liệu

Chưa có mẫu ẩn danh từ khách hàng. Đây là bản nội bộ theo quyết định đã chốt. Báo cáo không sinh thêm lượt, chẩn đoán, giờ làm hoặc kết quả. Thủ thuật chưa thực hiện không thành dòng dịch vụ. Không suy việc từ chối từ trạng thái bỏ qua. Cần nguồn xác nhận trước khi thêm kết quả điều trị, hướng tiếp theo hoặc ánh xạ các mã nghiệp vụ bên ngoài. Chưa có luồng mới để nhập bệnh kèm trong đợt này.

Đã tra [Quyết định 3556/QĐ-BYT](https://bvdkbaclieu.gov.vn/van-ban-phap-quy/quyet-dinh-3556-qd-byt-2026-sua-doi-bo-sung-mot-so-truong-du.html) và [phụ lục trường liên kết](https://cdn.thuvienphapluat.vn/uploads/phapluat/2022-2/NTMH/TVPL_BAI/quyet-dinh-3556qd-byt-2026-sua-doi-bo-sung.pdf#page=3) để phân biệt mã đợt nội bộ và mã liên kết hồ sơ. Chưa làm xác nhận tuân thủ BHYT, xuất XML, cấp giấy ra viện, tự động gửi cổng, tính công hoặc vật tư. Khi nhận mẫu thực tế đã ẩn danh cần so lại bảng ngày, hồ sơ ra viện và trường nhập bên phần mềm đích.
