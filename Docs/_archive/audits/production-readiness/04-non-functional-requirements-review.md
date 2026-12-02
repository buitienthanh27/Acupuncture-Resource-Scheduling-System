# 04. Non-Functional Requirements Review — Kiểm Toán Yêu Cầu Phi Chức Năng (NFR-01 → NFR-08)

## 1. Bảng Tổng Hợp Trạng Thái Kiểm Toán 8 Nhóm NFR

Đối chiếu 8 nhóm NFR yêu cầu tại Mục 6 với tài liệu `Docs/requirements/nonfunctional-requirements.md` (`NFR-CLINICFLOW-001 v0.2`, gồm 15 mục `NFR-01..15`) và `openspec/changes/establish-clinicflow-local-foundation/specs/local-runtime-foundation/spec.md`:

| Mã kiểm toán | Nhóm NFR | Đã đặc tả chưa? | Có ngưỡng đo (SLO) chưa? | Có phương pháp kiểm thử chưa? | Bằng chứng triển khai | Đáp ứng Production? |
|---|---|---|---|---|---|---|
| **NFR-01** | **Performance** | Có một phần (`NFR-01`, `NFR-13`) | Có đề xuất cho đọc/duyệt đơn lẻ; **thiếu ngưỡng cho Auto-Dispatch & Simulation** | Có mô tả load test 15 users (`INT-01`) — `Not Run` | `0%` (Chưa có source app) | **CHƯA (`No`)** |
| **NFR-02** | **Scalability** | Có (`NFR-11`, `DSP-01`) | Kiểm trên 9/12/15 giường (thiếu mốc 10 & 20+ giường, thiếu phân trang lịch dài) | Có mô tả fixture — `Not Run` | `0%` | **CHƯA (`No`)** |
| **NFR-03** | **Reliability & Consistency** | Có nguyên tắc tốt (`NFR-03`, `NFR-07`, `DSP-06`) | 50 lượt tranh chấp = 0 trùng, 30 lượt retry = idempotent | Có mô tả test PostgreSQL — nhưng **chưa chốt cơ chế khóa DB (`Open Q08`)** | `0%` | **CHƯA (`No` — P0 Blocker)** |
| **NFR-04** | **Security & Privacy** | Có nguyên tắc (`NFR-04..06`, `POL-02`) | Idle 30p, max session 8h (`Proposed`); thiếu chuẩn mã hóa/mật khẩu/pháp lý VN | Có mô tả negative matrix — `Not Run` | `0%` (Demo dùng mật khẩu rõ `123456`) | **CHƯA (`No` — P0 Blocker)** |
| **NFR-05** | **Backup & Disaster Recovery** | Sơ bộ local (`NFR-08`, mục 3 `nonfunctional-requirements.md`) | RPO ≤ 24h, RTO ≤ 30p (chỉ cho bản thử nội bộ; Production ghi `Unknown`) | Có mô tả restore drill — **thiếu SOP vận hành giấy khi sập hệ thống** | `0%` | **CHƯA (`No` — P1 Gap)** |
| **NFR-06** | **Auditability** | Có (`NFR-09`, `BR-28`, `US-IAM-03`) | 100% lệnh ghi quan trọng có nhật ký bất biến | Có kịch bản `AC-IAM-03A/B` — nhưng thiếu chuẩn lưu `before/after` có chọn lọc PII | `0%` | **CHƯA (`No`)** |
| **NFR-07** | **Usability & Accessibility** | Có sơ bộ (`NFR-10`) | Desktop `1366×768`, Mobile `390×844`, điều hướng bàn phím | Chưa có usability test người thật (`UT-01..05` trống trong Excel) | Chỉ có CSS/HTML mẫu trong `ClinicFlow_Demo_v2.html` | **CHƯA (`No`)** |
| **NFR-08** | **Maintainability & Operability** | Tốt về quy tắc kiến trúc (`NFR-12`, `openspec/config.yaml`) | Mỗi use case ≥ 1 unit test; DB test trên PostgreSQL thật | Có `scripts/check-process.mjs` cho tài liệu; chưa có CI/CD, migration, logging/alerting app | `0%` ứng dụng | **CHƯA (`No`)** |

---

## 2. Phân Tích Chi Tiết Và Đề Xuất Chuẩn Hóa Từng Nhóm NFR

### NFR-01. Performance (Hiệu năng & Đề xuất SLA/SLO có căn cứ thực tế)
- **Hiện trạng tài liệu (`Docs/requirements/nonfunctional-requirements.md` dòng 18–33):**
  - Đã đề xuất cấu hình kiểm thử `INT-01`: 1 cơ sở, 9 giường, 1.000 phiên lịch sử, 100 lượt/ngày, 30 phiên đang chờ/chạy, 15 phiên người dùng đồng thời; ngưỡng đọc Board `p95 ≤ 1s`, duyệt 1 lịch `p95 ≤ 2s`.
  - **Khoảng trống:** Bản cập nhật v0.3 chuyển sang **Tự động điều phối (`Automatic Dispatch`)**, nhưng đầu trang `nonfunctional-requirements.md` (dòng 3) ghi rõ *"latency auto/search budget chưa chốt D-OBJ/Q07"*. Nếu thuật toán vét cạn nhánh tổ hợp thứ tự thủ thuật trên 9–20 giường chạy ngay trên luồng chính của Node.js, nó sẽ làm treo toàn bộ HTTP Event Loop (`openspec/config.yaml` dòng 104).
- **Đề xuất SLO đo được (dựa trên quy mô thực tế 1 phòng khám 9–20 giường, ~100–150 lượt/ngày, máy chủ VPS/Mini-PC chuẩn 2 vCPU – 4 GB RAM, PostgreSQL cục bộ/LAN hoặc Cloud nội địa Việt Nam):**
  1. **Tải Dashboard trực ban (`GET /api/v1/operations/board`):** `p50 ≤ 150ms`, `p95 ≤ 500ms` (dữ liệu trong ngày của 20 giường chỉ khoảng `< 150` bản ghi `TreatmentSession` và `< 500` bản ghi `TaskExecution`/`Reservation` — với index đúng trên `(clinic_date, status)`, truy vấn PostgreSQL chỉ mất `< 10ms`).
  2. **Truy vấn lịch ngày / lịch sử nhân viên cũ (`Continuity lookup`):** `p95 ≤ 300ms` (với index `(patient_ref_id, status, actual_end DESC)`).
  3. **Ghi nhận tiếp nhận / bắt đầu / hoàn tất / xác nhận vệ sinh:** `p95 ≤ 400ms`.
  4. **Đánh giá & Tự động phân bổ lượt tiếp theo (`Auto-Dispatch Next-Work Evaluation + Atomic Commit`):** `p95 ≤ 800ms`, `hard search timeout budget = 500ms` (dùng heuristic xác định + nhánh cận giới hạn cho quy mô 9–20 giường, thực thi nhanh mà không chặn Event Loop).
  5. **Chạy báo cáo mô phỏng so sánh nhiều kịch bản (`Batch Capacity Simulation`):** Chạy bất đồng bộ qua `worker_threads` có giới hạn, thời gian hoàn tất 1 kịch bản ngày `≤ 3 giây`, gói so sánh 10 kịch bản `≤ 15 giây`.

---

### NFR-02. Scalability (Khả năng mở rộng tài nguyên không sửa mã / schema)
- **Hiện trạng:** `DSP-01` và `NFR-11` đã cấm hardcode 9 giường và cấm giả định số máy/nhân viên bằng số giường.
- **Các điểm phải bổ sung để đạt chuẩn mở rộng 9 → 10 → 20+ giường:**
  1. **Database Schema:** Mọi giường (`beds`), máy (`devices`), phòng (`rooms`), bàn khám (`exam_desks`), nhân viên (`staff`) và bước thủ thuật (`procedure_steps`) đều là các dòng dữ liệu có `effective_from` / `status`; thêm giường thứ 10 hay thứ 25 là thao tác `INSERT` dữ liệu danh mục, **0 thay đổi DDL**.
  2. **Giao diện (UI Responsive Layout):**
     - Bản Demo HTML đang dùng `.bed-grid { grid-template-columns: repeat(5, 1fr) }` (vừa khít 10 giường = 2 hàng × 5 cột). Khi tăng lên 20–30 giường hoặc lọc theo nhiều phòng (`Phòng Nam`, `Phòng Nữ`, `Phòng VIP`), Dashboard 3 nhóm (`Đang điều trị / Sẵn sàng / Đang vệ sinh`) phải hỗ trợ **CSS Grid tự co giãn (`auto-fill, minmax(260px, 1fr)`), lọc theo Phòng/Khu vực, tìm kiếm nhanh mã giường/tên bệnh nhân và phân trang (pagination/cursor)** cho bảng lịch sử phiên điều trị (> 20.000 lượt/năm).

---

### NFR-03. Reliability & Consistency (Độ tin cậy & Xử lý 7 tình huống tranh chấp)
*(Chi tiết kiến trúc khóa cơ sở dữ liệu xem thêm tại `06-database-architecture-review.md` và `07-security-reliability-review.md`).*

Bảng kiểm tra 7 tình huống bắt buộc tại Mục 6.3:

| Tình huống rủi ro | Hiện trạng trong OpenSpec | Giải pháp kỹ thuật bắt buộc cho Production |
|---|---|---|
| **1. Hai người cùng phân một giường** | Có AC (`AC-SCH-03B`, `DSP-06-S1`), nhưng cơ chế DB đang bỏ ngỏ (`Open Q08`). | Giao dịch PostgreSQL ACID + ràng buộc loại trừ **`EXCLUDE USING gist (resource_id WITH =, occupied_period WITH &&)`** (kiểu `tstzrange`). Database từ chối vật lý giao dịch thứ 2 với mã lỗi `23P01` -> trả HTTP `409 Conflict`. |
| **2. Hai người cùng sửa lịch** | Có `PlanRevision` trong `data-and-state-contracts.md` dòng 29. | **Optimistic Concurrency Control (`version / revision_number`)**: Câu lệnh `UPDATE ... WHERE id = $1 AND version = $2`; nếu `rowCount = 0` trả `409 StaleSnapshot` buộc tải lại bản mới nhất. |
| **3. Mất kết nối ngay lúc bấm Duyệt / Xếp lịch** | Có mô tả ở `NFR-07` và `BR-22`. | Header **`Idempotency-Key` (UUID v4)** sinh tại Frontend cho mỗi thao tác tạo/duyệt, lưu trong bảng `idempotency_records` cùng transaction với kết quả nghiệp vụ; gửi lại cùng key trả về đúng kết quả cũ, không nhân đôi lượt. |
| **4. Người dùng nhấn nút Lưu hai lần liên tiếp** | Có `AC-SCH-03C` và `AC-EXE-01C`. | Kết hợp vô hiệu hóa nút bấm phía UI (`isSubmitting`) + bắt buộc kiểm tra `Idempotency-Key` và guard chuyển trạng thái (`WHERE status = 'PLANNED'`) tại Backend. |
| **5. Máy đang chạy nhưng người dùng bấm Kết thúc sớm** | Chưa tách rõ "hoàn tất đủ thời gian" vs "kết thúc sớm có chủ đích / sự cố" (`Q05`). | Nếu `now < actual_start + expected_machine_duration - tolerance`: Backend yêu cầu xác nhận tường minh kèm mã lý do (`EARLY_STOP_CLINICAL` / `PATIENT_REQUEST` / `DEVICE_FAULT`), lưu thực tế thời điểm dừng và tạo phiếu dọn giường, không cho bấm nhầm 1 chạm. |
| **6. Nhân viên đổi ca / nghỉ đột xuất khi đang còn phiên điều trị** | Mới có bàn giao giám sát (`US-EXE-03`), thiếu xử lý đồng bộ cả ca. | Không cho phép đóng ca nhân viên khi còn `Active Direct Task` hoặc `Unaccepted MonitorDuty` trừ khi thực hiện giao dịch **Chuyển giao trách nhiệm (`Handover` / `ReassignUnstartedSteps`)** hợp lệ trong cùng một `UnitOfWork`. |
| **7. Hệ thống lỗi (crash/mất điện) giữa giao dịch phân bổ** | Chưa chọn biên giao dịch xuyên module (`RR-03`). | Mọi thao tác giữ giường + giữ máy + gán nhân viên + ghi audit cho một phiên phải nằm trong **một PostgreSQL Transaction duy nhất (`UnitOfWork`)**: thành công toàn bộ hoặc `ROLLBACK` sạch 100%, không để lại giữ chỗ mồ côi (`partial hold`). |

---

### NFR-04. Security, Privacy & Yêu Cầu Pháp Lý Tại Việt Nam
*(Chi tiết kiểm toán xem tại `07-security-reliability-review.md`).*
- **Khoảng trống hiện tại:**
  - Chưa chọn giao thức xác thực (`JWT + Refresh Cookie HttpOnly` hay `Server-side Session`), thuật toán băm mật khẩu (`Argon2id` / `bcrypt`), chính sách khóa tài khoản khi nhập sai mật khẩu (brute-force rate limiting) và TLS/HTTPS cho mạng nội bộ/Internet.
  - **Khung pháp lý tại Việt Nam cần rà soát trước Go-Live:**
    1. **Nghị định 13/2023/NĐ-CP** và **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (có hiệu lực từ 01/01/2026):** Thông tin tình trạng sức khỏe, lịch sử điều trị châm cứu gắn với định danh cá nhân thuộc nhóm **Dữ liệu cá nhân nhạy cảm**. Hệ thống bắt buộc phải áp dụng nguyên tắc *Tối thiểu hóa dữ liệu* (không lưu chẩn đoán bệnh án chi tiết không cần thiết cho điều phối), kiểm soát truy cập theo vai trò, mã hóa đường truyền, ghi nhật ký truy cập/xuất dữ liệu và hỗ trợ cơ sở thực hiện nghĩa vụ thông báo/đồng thuận của người bệnh.
    2. **Luật Khám bệnh, chữa bệnh số 15/2023/QH15** và hướng dẫn quy trình kỹ thuật YHCT của Bộ Y tế (như **QĐ 792/QĐ-BYT**, **QĐ 486/QĐ-BYT** được dẫn chiếu trong `PDF` trang 27): Mọi chỉ định thủ thuật và quy trình chuyên môn phải do người hành nghề có chứng chỉ/giấy phép hợp pháp quyết định; phần mềm không tự ra y lệnh.
  - **Lưu ý bắt buộc:** Kiểm toán kỹ thuật này **không phải là ý kiến tư vấn pháp lý chính thức** và hệ thống hiện tại **chưa đáp ứng tuân thủ pháp luật** cho đến khi hoàn tất triển khai kỹ thuật bảo mật và được chủ cơ sở/pháp chế xác nhận.

---

### NFR-05. Backup, Disaster Recovery & Quy Trình Vận Hành Thủ Công Khi Sự Cố
- **Hiện trạng (`NFR-08` & `nonfunctional-requirements.md` dòng 53):** Mới đề xuất RPO ≤ 24h / RTO ≤ 30p cho bản thử nghiệm nội bộ; phần mất điện/mất mạng/vận hành thủ công tại phòng khám đang ghi `chưa được khảo sát`.
- **Đề xuất chuẩn Production cho quy mô 1 phòng khám:**
  - **RPO mục tiêu:** `≤ 15 phút` trong giờ hành chính (thông qua WAL archiving hoặc định kỳ `pg_dump` nén mã hóa mỗi cuối ca `12:00` và `17:30` đồng bộ sang lưu trữ ngoài máy chủ + 1 bản lưu cục bộ, kết hợp ổ đĩa RAID/Cloud Volume bền vững để khi khởi động lại máy chủ thì `RPO ≈ 0` cho các giao dịch đã commit).
  - **RTO mục tiêu:** `≤ 30 phút` để khôi phục từ bản sao lưu lên máy dự phòng/container mới; kiểm tra khôi phục (`Restore Drill`) định kỳ ít nhất **1 lần/tháng**.
  - **Quy trình dự phòng thủ công (Manual Fallback SOP) bắt buộc khi mất điện / mất mạng / lỗi phần mềm (> 5 phút):**
    1. Đầu mỗi buổi sáng/chiều (và tự động mỗi 30 phút ra file HTML/PDF nhẹ cục bộ), hệ thống cho phép in/lưu nhanh **"Phiếu Trực Ban Hiện Hành"** (gồm trạng thái 9–10 giường, ca nhân viên và danh sách hẹn).
    2. Khi mất hệ thống, Điều phối viên dùng **Bảng trắng 9–10 ô Giường (kẹp thẻ nam châm Nhân viên/Máy) + Phiếu giấy theo dõi lượt** để tiếp tục vận hành không làm gián đoạn điều trị.
    3. Khi hệ thống khôi phục, sử dụng chức năng **"Nhập bù sau sự cố (`Backfill / Reconcile Actuals`)"** có gắn cờ `recorded_mode = POST_OUTAGE_BACKFILL` và lý do để không làm hỏng tính toàn vẹn báo cáo.

---

### NFR-06. Auditability (Khả năng kiểm toán & truy vết thay đổi)
- **Hiện trạng (`NFR-09`, `BR-28`):** Đã yêu cầu lưu `actor`, `action`, `object`, `revision`, `result`, `time` và cấm xóa/sửa qua API thường.
- **Điểm cần làm rõ thêm cho đầy đủ 7 nhóm sự kiện khách hàng yêu cầu:**
  - Phải lưu cấu trúc chuẩn `audit_logs(id, occurred_at, actor_user_id, actor_type [HUMAN|SYSTEM_AUTO], action_code, entity_type, entity_id, correlation_id, reason, before_state_jsonb, after_state_jsonb)` cho toàn bộ:
    1. Tiếp nhận & phân bổ bệnh nhân (`INTAKE_CREATED`, `SESSION_DISPATCHED`),
    2. Thay đổi giường / đổi máy gắn trạm (`BED_REASSIGNED`, `DEVICE_ATTACHED`),
    3. Duyệt / sửa / hủy lịch (`SCHEDULE_APPROVED`, `SCHEDULE_AMENDED`, `SCHEDULE_CANCELLED`),
    4. Thay đổi trạng thái điều trị (`STEP_STARTED`, `STEP_COMPLETED`, `EARLY_STOPPED`),
    5. Xác nhận vệ sinh giường (`CLEANUP_CONFIRMED`),
    6. Thay đổi tài khoản, vai trò, quyền & quy tắc cấu hình (`ROLE_CHANGED`, `RULE_VERSION_ACTIVATED`).
  - Bảo đảm tài khoản kết nối DB của ứng dụng chỉ có quyền `INSERT, SELECT` trên bảng `audit_logs` (thu hồi quyền `UPDATE, DELETE, TRUNCATE` ở tầng PostgreSQL privileges).

---

### NFR-07. Usability & Accessibility (Khả năng sử dụng cho nhân viên y tế)
- **Hiện trạng (`NFR-10` & `ClinicFlow_Demo_v2.html`):**
  - Bản Demo HTML đã có bộ CSS variables (design tokens), sidebar thống nhất, tiếng Việt rõ nghĩa và nhãn văn bản đi kèm chấm màu trạng thái (`.status.green / .blue / .amber / .red`).
  - Tuy nhiên, khi chuyển sang SPA React + Vite thật, cần chuẩn hóa thành **tiêu chí nghiệm thu đo được**:
    1. **Quy tắc 3 chạm (≤ 3 clicks):** Các thao tác lặp lại hàng chục lần mỗi ngày của KTV (`Bắt đầu`, `Kết thúc`, `Xác nhận đã vệ sinh`) phải thực hiện được ngay trên thẻ trạm trong tối đa **2–3 lần chạm**, kích thước vùng chạm nút bấm `≥ 44×44 px` (chuẩn WCAG 2.1 Target Size cho ngón tay khi đeo găng hoặc thao tác nhanh trên tablet/điện thoại).
    2. **Không phụ thuộc màu sắc đơn thuần:** Mọi trạng thái (`Đang điều trị`, `Sẵn sàng`, `Đang vệ sinh`, `Bảo trì`, `Quá giờ`) bắt buộc có cả **Nhãn tiếng Việt + Biểu tượng (Icon) + Màu tương phản đạt tỷ lệ ≥ 4.5:1**.
    3. **Điều hướng bàn phím & chống mất dữ liệu nhập:** Modal tiếp nhận đóng/mở đúng chuẩn `ESC`/`Tab` focus trap, lỗi biểu mẫu chỉ rõ trường cần sửa bằng tiếng Việt đời thường (không hiện mã lỗi kỹ thuật/SQL) và giữ nguyên dữ liệu đã gõ.

---

### NFR-08. Maintainability & Operability (Khả năng bảo trì & vận hành kỹ thuật)
- **Hiện trạng:** Có quy tắc kiến trúc tốt trong `openspec/config.yaml`, nhưng **thiếu toàn bộ hạ tầng vận hành thực thi**:
  1. **Code structure & Separation of Concerns:** Sẽ được chuẩn hóa theo khuôn mẫu `E:\travel-agent` (chi tiết tại `06-database-architecture-review.md`), kiểm soát tự động bằng `eslint-plugin-boundaries` để cấm `domain/` và `application/` import `infrastructure/` hay `@nestjs/*`.
  2. **Database Migrations:** Bắt buộc chọn công cụ migration phiên bản hóa rõ ràng (ví dụ Drizzle Kit / Prisma Migrate / Kysely / node-pg-migrate có kiểm tra `up` và kế hoạch `rollback`/forward-fix theo `REL-04`).
  3. **Logging, Health Checks & Monitoring:** Tách 2 endpoint: `GET /health/live` (tiến trình sống) và `GET /health/ready` (kiểm tra kết nối PostgreSQL với timeout `2s`); sử dụng structured JSON logger (`pino`) tự động che (redact) `Authorization`, `cookie`, `password` và trường nhạy cảm.
  4. **CI/CD & Reproducible Local/Prod Setup:** Thiếu `docker-compose.yml` (khởi tạo PostgreSQL 18 nhanh có healthcheck giống `E:\travel-agent`), thiếu GitHub Actions workflow chạy tự động `lint + typecheck + unit tests + postgres integration tests + openspec validate`, và thiếu tài liệu Runbook xử lý sự cố cho quản trị viên phòng khám.
