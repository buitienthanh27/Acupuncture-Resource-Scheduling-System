# 07 — KIỂM TOÁN CƠ SỞ DỮ LIỆU & TÍNH TOÀN VẸN DỮ LIỆU (POSTGRESQL 18)

- **Chuyên gia chủ trì:** `AGENT 06 — Database & Data Integrity Reviewer` (Phối hợp `AGENT 04 BA`, `AGENT 09 QA`)
- **Môi trường kiểm chứng thực nghiệm:** `PostgreSQL 18.7 on x86_64` với `btree_gist` và `pg_trgm`
- **Bằng chứng trích xuất trực tiếp từ `pg_catalog`:** [evidence/db-schema-audit.json](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/evidence/db-schema-audit.json)

---

## 1. TỔNG QUAN SCHEMA VẬT LÝ, RÀNG BUỘC & PHÂN QUYỀN TẦNG CSDL

Kết quả khởi chạy đủ **44 tệp migration SQL** (`001_extensions.sql` → `097_patient_identity_images.sql`, khóa băm `batchSha256 = 9d06f343...`) cùng chính sách khóa ảnh Đợt 1 (`disableDemoImages` theo `5.14A`) trên cụm PostgreSQL 18.7 cô lập ghi nhận các thông số định lượng chính xác:

| Chỉ số cấu trúc CSDL | Số lượng xác minh (`TC-DB-01`) | Đánh giá chất lượng thiết kế |
| --- | ---: | --- |
| Tổng số tệp Migration SQL | **44** (`6` base + `38` workstation) | Kiểm soát chặt bằng manifest SHA-256, không dùng ORM schema push. |
| Tổng số bảng vật lý (`physicalTables`) | **62 bảng** | Phân tách chuẩn hóa cao (3NF+), mỗi bảng chỉ có duy nhất 1 miền sở hữu ghi. |
| Tổng số ràng buộc (`pg_constraint`) | **1.084 ràng buộc** | Mật độ bảo vệ toàn vẹn dữ liệu ở tầng CSDL thuộc nhóm **xuất sắc**. |
| — Khóa chính (`PRIMARY KEY`, `p`) | **62** | 100% bảng có khóa chính định danh rõ ràng. |
| — Khóa ngoại (`FOREIGN KEY`, `f`) | **162** | Bảo đảm toàn vẹn tham chiếu xuyên người bệnh → đợt → lượt → y lệnh → bước → báo cáo. |
| — Ràng buộc duy nhất (`UNIQUE`, `u`) | **41** | Gồm chống trùng CCCD, mã BN, phiên token, khóa idempotency, 1 Owner duy nhất. |
| — Ràng buộc miền giá trị (`CHECK`, `c`) | **309** | Chặn dữ liệu sai trạng thái, sai thứ tự thời gian (`started_at <= completed_at`), sai vai trò ngay tại CSDL. |
| — Ràng buộc loại trừ không-thời gian (`EXCLUDE USING gist`, `x`) | **6** | Ngăn chặn tuyệt đối trùng lịch giữ giường/máy/nhân viên và trùng khoảng hiệu lực giá/chứng chỉ. |
| Tổng số chỉ mục (`pg_indexes`) | **177 chỉ mục** | Có chỉ mục `GIN (pg_trgm)` cho tìm kiếm tên không dấu và partial indexes cho hàng đợi nóng. |

### 1.1. Sáu ràng buộc `EXCLUDE USING gist` cốt lõi đã xác minh trên PostgreSQL 18.7
1. `ex_no_overlapping_active_resource` trên `resource_reservations`:
   `EXCLUDE USING gist (resource_kind WITH =, resource_id WITH =, reservation_phase WITH =, occupied_range WITH &&) WHERE (status = 'ACTIVE')` — **Chốt chặn cuối cùng ở tầng vật lý** đảm bảo không bao giờ có 2 lượt cùng chiếm 1 giường, 1 máy hoặc 1 ca thao tác trực tiếp của nhân viên trong cùng khoảng thời gian.
2. `ex_bed_single_machine` & `ex_machine_single_station` trên `station_device_assignments`: Chặn gắn 1 máy cố định vào 2 giường hoặc 2 máy cố định cùng loại trùng khoảng hiệu lực.
3. `ex_qualification_period` trên `employee_qualifications`: Chặn chồng lấn khoảng hiệu lực chứng chỉ kỹ năng của cùng 1 nhân viên trên cùng 1 thủ thuật.
4. `employee_work_windows_employee_id_tstzrange_excl` trên `employee_work_windows`: Chặn khai báo trùng khung giờ làm việc cá nhân.
5. `service_prices_kind_coalesce_effective_excl` trên `service_prices` (`096_service_values.sql`): Chặn 2 đơn giá cùng hiệu lực tại một thời điểm cho cùng công khám/thủ thuật/máy.

### 1.2. Phân tách đặc quyền Runtime Role (Least-Privilege Database ACL)
Kiểm chứng `has_table_privilege` đối với tài khoản ứng dụng `runtime_role` (`NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE`, không có quyền `CREATE` trên schema):
- `audit_logs`: `SELECT = true`, `INSERT = true`, **`UPDATE = false`**, **`DELETE = false`**, kèm trigger `trg_immutable_audit_logs` chặn cả chủ bảng sửa/xóa nhật ký.
- `patient_identity_images` & `patient_image_events` (theo `5.14A`): **`SELECT = false`**, **`INSERT = false`** (khóa cứng toàn bộ truy cập ảnh căn cước từ tiến trình web kể cả sau khi phục hồi bản sao lưu).

---

## 2. KIỂM TOÁN 21 TÌNH HUỐNG RỦI RO DỮ LIỆU CAO (MỤC 7)

| STT | Tình huống rủi ro cao | Khả năng Ngăn chặn / Phát hiện / Phục hồi & Truy vết trong CSDL + Backend | Kết luận |
| :-: | --- | --- | :---: |
| 1 | **Một bệnh nhân bị tạo hai hồ sơ** | `patient_national_ids` khóa `UNIQUE` số CCCD chuẩn hóa; khi chưa có CCCD, `WebDesk` bắt buộc chạy bước kiểm trùng họ tên không dấu + ngày/năm sinh + SĐT và hiển thị cảnh báo đối chiếu trước khi mở nút `Tạo và tiếp nhận`. | **ĐẠT (Tốt)** |
| 2 | **Một bệnh nhân bị tính hai buổi do gửi lại yêu cầu** | Khóa `idempotency_keys` chặn request lặp; bảng `patient_today` (`073`) & `patient_day_limits` (`085`) chặn mở lượt trùng không qua bác sĩ duyệt `APPROVE_DAY`; đếm buổi đợt điều trị gắn khóa phiên duy nhất (`exactly-once`). | **VERIFIED PASS** |
| 3 | **Một thủ thuật bị ghi nhận hai lần** | Mỗi bước `treatment_steps` gắn `id` và `sessionVersion` cố định từ `signed_order_items`; chuyển sang `COMPLETED` kiểm tra trạng thái hiện tại trong giao dịch `FOR UPDATE`, bấm lặp trả kết quả idempotent hoặc `409`. | **VERIFIED PASS** |
| 4 | **Một nhân viên được phân hai việc trực tiếp cùng lúc** | Kiểm tra kép tại `validate.ts` (miền) và `ex_no_overlapping_active_resource` (`STAFF_DIRECT`) tại PostgreSQL 18. | **VERIFIED PASS** |
| 5 | **Một máy hoặc giường bị sử dụng trùng** | Kiểm tra kép tại bộ giải và GiST `ex_no_overlapping_active_resource` (`BED`, `MACHINE`) tại PostgreSQL 18. | **VERIFIED PASS** |
| 6 | **Bệnh nhân chưa có chỉ định hợp lệ được phân điều trị** | `cohort()` và `VisitWorkflow` kiểm tra `guard === 'ELIGIBLE'` (phải có `order_revisions` đã ký còn hiệu lực + đã đo HA + xong hướng dẫn) ngay trong giao dịch khóa trước khi ghi `resource_reservations`. | **VERIFIED PASS** |
| 7 | **Thủ thuật hết thời gian tự động chuyển thành hoàn tất** | Không có bất kỳ cron/timer nào tự ghi `COMPLETED`; đồng hồ về `0` chỉ đổi nhãn hiển thị sang `Quá giờ` và phát nhắc việc cho KTV/Điều phối. | **VERIFIED PASS** |
| 8 | **Bệnh nhân được ra viện khi chưa đủ điều kiện** | `web-flow.ts:251-271` chặn `RECORD_DISCHARGE` nếu đợt chưa được bác sĩ `CLOSE_COURSE`, hoặc còn lượt/công đoạn/vệ sinh mở, hoặc còn câu hỏi `course_record_queries` chưa trả lời, hoặc chưa `COMPLETE_RECORD`. | **VERIFIED PASS** |
| 9 | **Hồ sơ đã ra viện bị thay đổi dữ liệu lịch sử ngoài quy trình** | Đợt đã đóng chặn mở lượt mới hay sửa trực tiếp; mọi đính chính hậu kiểm (`course_execution_reviews`, `081`) bắt buộc quyền riêng, giữ bản ghi trước, bắt buộc lý do, ghi `audit_logs` và bật cờ `RECHECK` cho kỳ xuất/W9. | **VERIFIED PASS** |
| 10 | **Nhân viên mất quyền nhưng vẫn còn giao diện đang mở** | Thu hồi quyền tăng phiên bản / thu hồi phiên trong DB và gọi `revokeStreams()` đóng kết nối SSE tức thì; mọi request tiếp theo bị chặn `401/403` khi tái kiểm DB trong `current()`. | **VERIFIED PASS** |
| 11 | **Thay đổi người phụ trách khiến công việc bị bỏ quên** | Bài tích hợp `POS-30-S1` & `4.41` (`TC-PG18-01`) chứng minh bàn giao hồ sơ chuyển nguyên vẹn các truy vấn/việc treo sang người nhận mới trong cùng giao dịch, không bao giờ để `recipient = NULL`. | **VERIFIED PASS** |
| 12 | **Báo cáo và hồ sơ không khớp** | Báo cáo ngày, kỳ 7 ngày, `W9` và Giá trị dịch vụ đều truy vấn trực tiếp từ cùng nguồn `treatment_steps` / `order_revisions` theo múi giờ chuẩn `Asia/Ho_Chi_Minh`; Web chặn xuất Excel nếu dữ liệu vừa đổi khác bản đang xem (`current.md:31`). | **VERIFIED PASS** |
| 13 | **Một thủ thuật bắt đầu trước 00:00 và kết thúc sau 00:00** | Đã kiểm chứng trực tiếp bằng suite `tests/integration/execution-midnight.test.ts` trên PG18.7 (`TC-PG18-01 PASS`): quy tắc cửa sổ ngày báo cáo (`095_report_windows.sql`) gán nhất quán không nhân đôi cũng không bỏ sót ca qua nửa đêm. | **VERIFIED PASS** |
| 14 | **Đính chính thời gian khiến thủ thuật chuyển ngày** | Hệ thống tự động phát hiện mục rời khỏi ngày cũ (`removed = item.value === null` trong `LegacyEntry.tsx:125`) bắt xác nhận đối chiếu mục chuyển ngày ở cả ngày cũ và ngày mới. | **VERIFIED PASS** |
| 15 | **Đính chính khiến dữ liệu chuyển kỳ xuất 7 ngày** | Bài kiểm `8.20` qua 3 kỳ chứng minh: tổng cả đợt không đổi (`410.000 đ`), chỉ đúng 2 kỳ bị dịch chuyển biên ngày mới bật cờ nhắc xuất lại, kỳ thứ 3 giữ nguyên (`oc07-42-local.md:52`). | **VERIFIED PASS** |
| 16 | **Xuất lại tệp cũ làm mất nhắc việc cần xử lý** | `record_period_files` (`092`) và `record_period_saves` (`094`) tách rõ hành động *Tải lại tệp cũ theo phiên* với *Phát hành phiên bản kỳ mới sau đính chính* và *Xác nhận bên nhận đã lưu*; tải tệp cũ không xóa cờ nhắc xuất lại. | **VERIFIED PASS** |
| 17 | **Nhập Excel một phần thành công và một phần thất bại** | Nạp lịch sử Excel (`HistoryImport`) kiểm tra và ghi theo lô giao dịch có xem trước (`PREVIEW` → `CONFIRM`); nhóm lỗi bị giữ lại để sửa riêng, gửi lại cùng khóa ghi đúng 1 lần cho các nhóm hợp lệ (`oc07-ux-web-p123-2027-01-01.md:37`). | **VERIFIED PASS** |
| 18 | **Mất mạng ngay sau khi server ghi dữ liệu** | Trình duyệt giữ khóa yêu cầu trong phiên, khi có mạng trở lại đối chiếu trạng thái phiên và replay cùng idempotency key → nhận lại biên nhận cũ, không sinh bản ghi trùng. | **VERIFIED PASS** |
| 19 | **Chênh lệch thời gian giữa thiết bị client và server** | Toàn bộ dấu thời gian nghiệp vụ (`started_at`, `completed_at`, `signed_at`, hạn phiên, kỳ báo cáo) đều lấy từ đồng hồ máy chủ / PostgreSQL (`clock_timestamp()` / server clock); client chỉ nhận mốc server để vẽ đồng hồ đếm ngược tương đối. | **VERIFIED PASS** |
| 20 | **Dữ liệu cũ bị thay đổi khi cập nhật chính sách hoặc bảng giá** | Mọi thay đổi thủ thuật, gói, chính sách, lịch và bảng giá tạo bản ghi phiên bản/khoảng `tstzrange` mới; dữ liệu lịch sử bất biến. | **VERIFIED PASS** |
| 21 | **Mất dữ liệu khi chuyển ca hoặc tải lại trang** | Trạng thái ca và nháp chỉ định bác sĩ đã lưu (`083_order_drafts.sql`) nằm trên PostgreSQL nên tải lại trang không mất; **riêng thao tác bấm Đổi vị trí (`POS-01`) hiện gọi `window.location.reload()` và hủy phiên trạm nên sẽ xóa nháp form client chưa lưu** (đã có `DraftGuard` cảnh báo xác nhận bỏ nháp, nhưng nên tối ưu theo `FIND-017`). | **PARTIALLY VERIFIED** |

---

## 3. HIỆU NĂNG TRUY VẤN BẢNG LỚN & TUÂN THỦ GIỚI HẠN DRIZZLE ORM

1. **Ranh giới Drizzle ORM (`OC-07 Phương án B` / `ADR-0006`):**
   - Kiểm tra mã nguồn xác nhận `drizzle-orm` **chỉ xuất hiện duy nhất** trong `PgConditions` cho CRUD `condition_groups`, `condition_details`, `clinic_rooms` và phép đếm trạm của phòng, luôn mượn đúng `PoolClient` của giao dịch hiện hành từ `PgUnitOfWork`. Không có pool riêng, không có schema push.
2. **Chỉ mục và hiệu năng bảng tăng liên tục (`patients`, `treatment_visits`, `treatment_steps`, `audit_logs`, `service_prices`):**
   - Tìm kiếm bệnh nhân (`072_patient_lookup_indexes.sql`) dùng chỉ mục `pg_trgm` và khóa chuẩn hóa đã thử nghiệm tới `1.200+` hồ sơ phân trang mượt; truy vấn giá trị dịch vụ (`096_service_values.sql`) đã đo `EXPLAIN (ANALYZE, BUFFERS)` trên `30.000` dòng giả giảm số khối đọc từ `7.503` xuống còn `5–6` khối (`oc07-42-local.md:26`).
   - **Một khoảng trống schema cần bổ sung trước Pilot (`FIND-008`):** Bảng `employees` cần thêm các cột `license_number VARCHAR(64)`, `license_scope VARCHAR(255)`, `license_issued_at DATE`, `license_issued_by VARCHAR(160)` (và cột `bhyt_service_code VARCHAR(40)` trên `procedures`) để phục vụ tuân thủ `Luật KCB 15/2023` và đối chiếu `W9` / BHYT.
