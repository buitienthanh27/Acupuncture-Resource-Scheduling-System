# 07. Security, Patient Privacy & Production Reliability Review

## 1. Kiểm Toán Bảo Mật Hiện Trạng & Lỗ Hổng Trong Tài Liệu / Bản Mẫu

### 1.1. Bằng chứng kiểm tra thực tế trong kho mã nguồn
Đã đối chiếu toàn bộ `Docs/requirements/nonfunctional-requirements.md` (`NFR-04`, `NFR-05`, `NFR-06`, `NFR-07`, `NFR-08`), `Docs/requirements/review-resolution.md` (`RR-03`), `openspec/changes/establish-clinicflow-local-foundation/design.md` và mã nguồn giao diện mẫu `Docs/ClinicFlow_Demo_v2.html` (677 dòng).

### 1.2. Đánh giá hiện trạng bảo mật (`Điểm: 2.0 / 5 — P0 Blocker`)
1. **Chưa có bất kỳ lớp bảo mật thực thi nào ở phía máy chủ (`0%` backend code):**
   - Trong `NFR-04` (`Docs/requirements/nonfunctional-requirements.md`, dòng 47–59), tài liệu mới ghi nhận yêu cầu mức cao ("xác thực người dùng trước khi truy cập", "thu hồi quyền hiệu lực ngay"), nhưng **chưa chọn cơ chế xác thực** (Session Cookie hay JWT, thuật toán băm mật khẩu, thời gian hết hạn phiên, cơ chế chống tấn công vét cạn mật khẩu).
2. **Các lỗ hổng nghiêm trọng trong bản mẫu `Docs/ClinicFlow_Demo_v2.html` tuyệt đối KHÔNG được mang sang bản thật:**
   - **Mật khẩu văn bản thuần (Plaintext Password) gắn cứng trong mã nguồn:** Tất cả tài khoản mẫu trong `ClinicFlow_Demo_v2.html` (dòng 180, 198) lưu trực tiếp `password: '123456'` không băm.
   - **Lưu trữ toàn bộ dữ liệu bệnh nhân và phiên đăng nhập trong `localStorage`:** Biến `DBKEY = 'clinicflow-demo-v5'` (dòng 162) ghi toàn bộ danh sách bệnh nhân, lịch điều trị và nhật ký hệ thống dưới dạng chuỗi JSON không mã hóa trên trình duyệt; bất kỳ ai mở DevTools hoặc dùng chung máy tính đều đọc/sửa được toàn bộ dữ liệu.
   - **Chuyển đổi vai trò ở phía trình duyệt (`Client-side Role Bypass`):** Phần tử `#role-switch` (dòng 307) và hàm `switchRole()` (dòng 482) cho phép đổi quyền từ Nhân viên (`staff`) sang Chủ phòng khám (`owner`) ngay trên giao diện mà không qua kiểm tra máy chủ. Ngoài ra, bản mẫu chỉ có 3 vai trò (`owner`, `lead`, `staff`), bỏ sót `Medical Lead` (Phụ trách chuyên môn), `Front Desk` (Tiếp nhận) và `Examiner` (Người khám ban đầu).
   - **Xuất dữ liệu PII không kiểm soát:** Tính năng xuất CSV/JSON trên trình duyệt xuất thẳng thông tin bệnh nhân ra tệp tải về mà không kiểm tra quyền xuất dữ liệu và không ghi nhận nhật ký kiểm toán phía máy chủ.

---

## 2. Thiết Kế Kiến Trúc Bảo Mật Mục Tiêu Cho Production (Đơn Giản, Thực Dụng, Chặt Chẽ)

Áp dụng nguyên tắc không phức tạp hóa hạ tầng (không dùng Keycloak/OAuth2 server rời hay cổng SSO doanh nghiệp cho phòng khám 9–20 giường), kiến trúc bảo mật nội bộ của `ClinicFlow` được thiết kế gọn nhẹ ngay trong module `identity-audit-reporting` của NestJS:

### 2.1. Xác thực & Quản lý phiên đăng nhập (Authentication & Session Lifecycle)
- **Băm mật khẩu:** Sử dụng **`Argon2id`** (cấu hình chuẩn OWASP: `memoryCost = 19456 KiB`, `timeCost = 2`, `parallelism = 1`) thông qua port `PasswordHasher` ở tầng `application` và adapter tại `infrastructure/security/`. Tuyệt đối không lưu mật khẩu gốc hoặc MD5/SHA-256 đơn thuần.
- **Cơ chế phiên đăng nhập (`Server-backed Session Cookie` hoặc `Short-lived JWT + Refresh Session`):**
  - Khuyến nghị tối ưu cho ứng dụng nội bộ phòng khám: **Server-side Session lưu trên PostgreSQL** gắn với cookie `HttpOnly; Secure; SameSite=Lax; Path=/api`.
  - **Ưu điểm vượt trội so với Stateless JWT thuần:** Khi Chủ phòng khám khóa tài khoản một nhân viên nghỉ việc hoặc đổi vai trò (`users.is_active = false` hoặc tăng `users.token_version`), quyền truy cập bị **thu hồi tức thời ở request kế tiếp (`< 1 giây`)**, đáp ứng chính xác `NFR-04` mà không cần dựng thêm Redis blacklist!
- **Thời gian sống của phiên & Rủi ro dùng chung thiết bị tại sàn điều trị:**
  - `Absolute Session Timeout`: **10 giờ** (đủ bao phủ 1 ngày làm việc từ `07:00` đến `17:30`, không bắt đăng nhập lại giữa ca gây gián đoạn).
  - `Idle Timeout`: **30 phút** không tương tác trên máy tính lễ tân/quản trị; riêng màn hình TV/Tablet hiển thị **Dashboard Trạm điều trị** ở chế độ chỉ đọc (`Read-Only Board Mode`) có quyền duy trì phiên hiển thị suốt ca nhưng **bắt buộc xác nhận mã PIN nhanh 4–6 số của nhân viên** nếu nhiều kỹ thuật viên dùng chung một máy tính bảng để bấm *"Bắt đầu / Rút kim / Đã vệ sinh"*, tránh tình trạng nhân viên A thao tác nhầm dưới tên tài khoản của nhân viên B.
- **Chống tấn công Brute-force & Bảo vệ đường truyền:**
  - Giới hạn tốc độ đăng nhập (`Rate Limiting` trong bộ nhớ tiến trình NestJS): tối đa **5 lần sai mật khẩu / 15 phút** trên mỗi `username + IP`, tạm khóa 15 phút và ghi vào `audit_logs`.
  - Bắt buộc chạy qua **HTTPS (TLS 1.2/1.3)**: dùng reverse proxy gọn nhẹ (`Caddy` hoặc `Nginx`) đặt trước NestJS, kể cả khi triển khai trên máy chủ mạng LAN nội bộ (dùng chứng chỉ nội bộ tin cậy) để cookie `Secure` và mật khẩu không bao giờ đi dạng rõ qua Wi-Fi phòng khám.

### 2.2. Phân quyền theo Hành động ở tầng Backend (Action-Based RBAC)
Mọi API endpoint bắt buộc đi qua 2 lớp kiểm soát ở máy chủ (giao diện React chỉ ẩn/hiện nút để hỗ trợ UX, không có giá trị bảo mật):
1. **Lớp 1 — `PermissionsGuard` tại `presentation/http/guards/`:** Kiểm tra người dùng có mã quyền hành động cụ thể hay không (ví dụ: `intake:create`, `exam:complete`, `dispatch:commit`, `dispatch:override`, `session:confirm_step`, `session:confirm_cleanup`, `catalog:approve_clinical`, `resource:manage`, `report:view`, `audit:view`).
2. **Lớp 2 — Kiểm tra phạm vi nghiệp vụ (Ownership & Clinical Policy Check) tại `application/use-cases/`:**
   - Vai trò `PRACTITIONER` (Nhân viên điều trị) có quyền `session:confirm_step`, nhưng Use Case `ConfirmSessionStepUseCase` bắt buộc kiểm tra `step.assignedEmployeeId === actor.employeeId` (hoặc có quyền `TEAM_LEAD` điều phối thay kèm lý do `reason`).
   - Thay đổi thời lượng thủ thuật, bật cờ cho phép `Cứu` song song `Điện châm` (`Scenario B`), hoặc xác nhận chứng chỉ hành nghề của nhân viên bắt buộc có quyền `catalog:approve_clinical` của vai trò **`MEDICAL_LEAD`** (`BR-01`, `BR-18`).
   - Hỗ trợ đầy đủ **kiêm nhiệm vai trò (`user_roles` 1-N)**: ví dụ một bác sĩ vừa mang vai trò `MEDICAL_LEAD`, `EXAMINER`, vừa kiêm `TEAM_LEAD` trong ca (`DEC-PRODUCT-007`) mà không phải đăng xuất đổi tài khoản.

---

## 3. Bảo Vệ Dữ Liệu Bệnh Nhân & Đối Chiếu Quy Định Pháp Lý Tại Việt Nam

### 3.1. Bối cảnh pháp lý áp dụng trực tiếp
Thông tin người bệnh đến khám và điều trị châm cứu (họ tên, năm sinh, số điện thoại nếu có, chỉ định thủ thuật, lịch sử buổi điều trị) là **Dữ liệu sức khỏe / Dữ liệu cá nhân nhạy cảm**, chịu sự điều chỉnh của:
1. **Nghị định 13/2023/NĐ-CP** về Bảo vệ dữ liệu cá nhân (phân loại dữ liệu cá nhân cơ bản vs dữ liệu cá nhân nhạy cảm gắn với tình trạng sức khỏe).
2. **Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15** (có hiệu lực từ ngày **01/01/2026**, siết chặt nghĩa vụ bảo mật, phân quyền truy cập tối thiểu, ghi nhật ký xử lý và kiểm soát chuyển giao/xuất dữ liệu nhạy cảm).
3. **Luật Khám bệnh, chữa bệnh số 15/2023/QH15** (nghĩa vụ giữ bí mật thông tin tình trạng sức khỏe và đời tư của người bệnh).

> [!WARNING]
> **Lưu ý ranh giới trách nhiệm pháp lý:** Các biện pháp kiến trúc dưới đây giúp phần mềm đạt **Technical Readiness (Sẵn sàng kỹ thuật)** về bảo mật dữ liệu sức khỏe. Chủ phòng khám vẫn cần hoàn tất thủ tục nội규 bảo mật, thông báo xử lý dữ liệu cá nhân với người bệnh tại quầy tiếp nhận và phê duyệt quy trình lưu trữ theo tư vấn pháp chế/y tế địa phương.

### 3.2. Các biện pháp kỹ thuật bắt buộc (Privacy by Design)
1. **Tối thiểu hóa dữ liệu thu thập (Data Minimization — kế thừa `DEC-PRODUCT-001` & `NFR-05`):**
   - `ClinicFlow` là hệ thống điều phối tài nguyên, **không phải EMR**. Bảng `patients` chỉ lưu: `internal_code` (`BN-2026-xxxx`), `external_his_code` (nếu đối chiếu phần mềm khám), `display_name` (phục vụ gọi tên vào giường để tránh nhầm người bệnh!), `birth_year`, `gender` và `phone_masked/phone` (chỉ hiển thị cho `FRONT_DESK` và `OWNER`).
   - **Không lưu** số CCCD/CMND, địa chỉ chi tiết, tiền sử bệnh lý nhạy cảm không liên quan hoặc hình ảnh y khoa.
2. **Hiển thị an toàn trên màn hình chung & Ẩn danh hóa khi xuất báo cáo (Pseudonymization):**
   - Trên màn hình TV/Dashboard treo tường khu vực chung: chỉ hiển thị **Mã lượt khám + Tên viết tắt** (ví dụ: `BN-014 · Nguyễn V. An`) thay vì lộ đầy đủ thông tin cá nhân và SĐT.
   - Toàn bộ API xuất dữ liệu thống kê, mô phỏng công suất (`SIM-03`, `RC-01..05`) chỉ xuất `patient_internal_code` và `visit_id`, tuyệt đối không xuất họ tên và số điện thoại.
3. **Nhật ký kiểm toán bất biến (Immutable Audit Log — đáp ứng `NFR-06`):**
   - Bảng `audit_logs` ghi lại 100% thao tác nhạy cảm: đăng nhập/đăng xuất, khóa tài khoản, thay đổi danh mục thủ thuật/chứng chỉ nhân viên, chốt điều phối, ghi đè thủ công (`Manual Override`), hủy/đổi giường giữa chừng, chỉnh sửa dữ liệu lịch sử, và xuất báo cáo.
   - Ở cấp PostgreSQL, tài khoản kết nối của ứng dụng (`clinicflow_app`) chỉ được cấp quyền `SELECT, INSERT` trên bảng `audit_logs` (`REVOKE UPDATE, DELETE, TRUNCATE ON TABLE audit_logs FROM clinicflow_app`).
4. **Che dấu dữ liệu nhạy cảm trong Application Logs (Log Redaction):**
   - Cấu hình `pino` structured logger tại `src/backend/common/logging.ts` tự động che (`[REDACTED]`) các trường: `password`, `pin`, `cookie`, `authorization`, `fullName`, `phone`.

---

## 4. Độ Tin Cậy Production: Kiểm Soát Đồng Thời, Sao Lưu & Quy Trình Khi Mất Điện/Mất Mạng

### 4.1. Giải quyết triệt để Tranh chấp đồng thời (Concurrency & Double-Booking Prevention)
Khắc phục điểm nghẽn mở `Open Q08` / `RR-03` (`Docs/requirements/review-resolution.md`, dòng 19) bằng kiến trúc khóa 3 tầng trong một giao dịch ACID duy nhất (`PgUnitOfWork` học từ `E:\travel-agent\app\infrastructure\database\unit_of_work.py`):

| Tình huống rủi ro thực tế | Cơ chế bảo vệ kỹ thuật | Mã lỗi Domain & Phản hồi HTTP chuẩn |
|---|---|---|
| Mạng Wi-Fi phòng khám chập chờn, Lễ tân/Điều phối bấm nút *"Chốt xếp giường"* 2 lần liên tiếp | Header `Idempotency-Key` lưu trong bảng `idempotency_keys` cùng giao dịch với `treatment_sessions`. Request lặp trả lại đúng kết quả đầu tiên. | `200 OK` (trả lại bản ghi đã tạo, không nhân đôi phiên) |
| Điều phối viên A và Điều phối viên B cùng mở màn hình lúc `08:00:00` và cùng gán 2 bệnh nhân khác nhau vào giường `G03` hoặc máy `M02` | Ràng buộc vật lý PostgreSQL `EXCLUDE USING gist (resource_kind WITH =, resource_id WITH =, occupied_range WITH &&) WHERE (status = 'ACTIVE')` trên bảng `resource_reservations`. Người đến sau 1 mili-giây bị DB từ chối ngay lập tức. | `RESOURCE_CONFLICT` -> `409 Conflict` kèm thông báo rõ: *"Giường G03 vừa được phân bổ cho lượt khám khác. Đang tải lại gợi ý mới."* |
| Hai nhân viên cùng bấm cập nhật trạng thái trên cùng một phiên điều trị (`treatment_sessions`) | Cột `version INT NOT NULL` (`UPDATE ... WHERE id = $1 AND version = $2`). Nếu `rowCount === 0`, ném lỗi phiên bản cũ. | `STALE_REVISION` -> `409 Conflict` kèm trạng thái mới nhất của trạm |
| Quá trình chạy máy hoặc thủ thuật kéo dài quá giờ dự kiến (`Overrun`) đè lên phiên kế tiếp đang chờ trên cùng giường | Giường chưa chuyển sang `READY` cho đến khi có thao tác xác nhận `Closeout` + `Cleanup` (`BR-21`). Hệ thống phát cảnh báo `OVERDUE` trên Dashboard và đề xuất dời giờ hoặc đổi giường cho phiên kế tiếp. | Cảnh báo chủ động trên Dashboard, không tự động cho bệnh nhân mới đè vào giường đang có người nằm |

### 4.2. Chiến lược Sao lưu, Khôi phục (Backup / Restore) & Tính sẵn sàng
Đối với quy mô 1 phòng khám (khoảng `50–150` lượt điều trị/ngày, dung lượng DB tăng chưa tới `200 MB/năm`), giải pháp sao lưu đơn giản nhưng cực kỳ tin cậy gồm:
1. **Sao lưu tự động 2 lần/ngày + Trước mỗi lần nâng cấp phần mềm:**
   - Chạy tác vụ tự động (cron/scheduled task) lúc **`12:00` (giữa hai ca)** và **`17:45` (sau ca chiều)**: xuất `pg_dump --format=custom` nén và mã hóa (`AES-256` bằng `age` hoặc `gpg`), lưu đồng thời tại ổ đĩa phụ cục bộ và 1 kho lưu trữ đám mây riêng tư (giữ bản ngày trong 30 ngày, bản tháng trong 12 tháng; dữ liệu nghiệp vụ chính trong DB giữ tối thiểu theo thời hạn hồ sơ khám chữa bệnh).
   - Bật chế độ ghi nhật ký giao dịch `WAL archiving` (hoặc snapshot ổ đĩa định kỳ 15 phút) để đạt **`RPO ≤ 15 phút`**.
2. **Diễn tập khôi phục bắt buộc (`Restore Drill — NFR-08`):**
   - Bản sao lưu chưa từng khôi phục thử được coi là chưa có sao lưu. Trước khi Go-Live và định kỳ mỗi quý, chạy script tự động nạp file backup mới nhất vào container PostgreSQL kiểm thử, đối chiếu số lượng `patients`, `treatment_sessions`, `audit_logs` để chứng minh **`RTO ≤ 30 phút`**.

### 4.3. Quy trình Vận hành Dự phòng Thủ công khi Mất điện / Mất mạng / Lỗi máy chủ (Clinic Manual Fallback SOP)
Trong môi trường y tế, **mất điện hoặc lỗi phần mềm không bao giờ được làm gián đoạn việc rút kim đúng giờ hay bỏ mặc bệnh nhân trên giường**:
1. **An toàn thiết bị tại giường (Bắt buộc độc lập với phần mềm):** Mỗi máy điện châm đều có bộ hẹn giờ cơ/điện tử tự ngắt trên thân máy; ngoài ra tại khu điều trị luôn có đồng hồ treo tường và phiếu kẹp đầu giường ghi giờ cắm máy – giờ rút kim dự kiến.
2. **Khi mất mạng/sập máy chủ quá 3 phút:**
   - Nhóm trưởng điều phối chuyển sang sử dụng **Bảng điều phối dự phòng xóa được (Whiteboard 10 dòng `G01–G10`)** + **Tập phiếu tiếp nhận giấy đánh sẵn số thứ tự** đặt cố định tại quầy lễ tân.
   - Mỗi sáng lúc `07:25` (hoặc đầu ca chiều `13:25`), hệ thống có nút **"In nhanh danh sách liệu trình đang theo dõi & lịch ca trực hôm nay (1 trang A4)"** để nếu mất điện giữa chừng, Lễ tân vẫn biết khách tái khám đang ở buổi thứ mấy và chỉ định gì.
3. **Khi hệ thống hoạt động trở lại (Post-Outage Reconciliation):**
   - Lễ tân và Nhóm trưởng nhập bù các lượt điều trị phát sinh trong thời gian sự cố qua chế độ **`Nhập bù sau sự cố (Retroactive Backfill)`**; hệ thống tự động gắn nhãn `is_retroactive = true` và bắt buộc chọn lý do sự cố vào `audit_logs` để dữ liệu báo cáo ngày và số buổi liệu trình của bệnh nhân vẫn chính xác 100% mà không làm sai lệch chỉ số thời gian thực.
