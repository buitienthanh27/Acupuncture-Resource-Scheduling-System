# 06 — KIỂM TOÁN KIẾN TRÚC HỆ THỐNG, CHẤT LƯỢNG KỸ THUẬT & ĐỒNG THỜI

- **Chuyên gia chủ trì:** `AGENT 06 — Senior Solution Architect & Backend Reviewer`
- **Mốc mã nguồn kiểm toán:** `HEAD = 3cbf202` (`2027-01-02`) · Node `24.21.0` · TypeScript `6.0.3` · Express `5.3.0` · PostgreSQL `18.7`
- **Nguyên tắc đánh giá:** Đối chiếu kiến trúc với **quy mô thực tế của phòng khám (~9 giường, ~10–15 nhân sự, ~20 phiên đồng thời, ~120 lượt/ngày)**. Tuyệt đối không đề xuất Microservices, Message Queue, Redis hay hạ tầng phân tán không cần thiết.

---

## 1. ĐÁNH GIÁ CẤU TRÚC DỰ ÁN, RANH GIỚI MIỀN & PHÙ HỢP QUY MÔ (RIGHT-SIZING)

### 1.1. Kiến trúc 5 tầng & 3 chủ sở hữu bảng (Modular Monolith)
Kiểm tra bằng công cụ phân tích AST `scripts/architecture.mjs` (`npm run lint` đạt `EXIT=0` trên 268 tệp TS backend và 340 tệp frontend) xác nhận hệ thống tuân thủ nghiêm ngặt kiến trúc **Modular Monolith 5 tầng**:
- `domain` → Không phụ thuộc Express, `pg`, Drizzle hay hạ tầng bên ngoài; chứa logic thuần (`scheduling`, `clinical`, `identity`, `resources`).
- `application` → Điều phối use-cases qua `TransactionContext` và các cổng giao tiếp (`ports`, `contracts`), không nhập chéo nội bộ giữa 3 miền (`resources-catalog`, `clinical-operations`, `identity-audit-reporting`).
- `infrastructure` → Cài đặt `PgUnitOfWork`, SQL repositories, Argon2id/scrypt, JWT, trình xuất Excel `fflate`/`saxes`.
- `presentation` → Express 5 routers, xác thực Zod strict schemas (`12kb` body limit), CSRF, cookie HttpOnly và bộ phát SSE `BoardEvents`.
- `bootstrap` → Khởi tạo dependency injection thuần không dùng IoC reflection framework nặng nề.

**Đánh giá sự phù hợp quy mô (Right-Sizing Verdict):**
- Việc chọn **1 tiến trình Node.js (Express 5) + 1 cụm PostgreSQL 18 trên cùng 1 máy chủ Linux VPS + SSE trong bộ nhớ phát sau commit** là **LỰA CHỌN KIẾN TRÚC TỐI ƯU NHẤT** cho quy mô 1 phòng khám 9 giường (~20 kết nối SSE, vài chục giao dịch ghi/phút). Không cần và không nên thêm Redis, Kafka/RabbitMQ hay tách Microservices vì chỉ làm mất tính nguyên tử ACID của giao dịch phân giường.
- Bộ phụ thuộc sản xuất (`package.json:104-121`) cực kỳ gọn sạch (chỉ 16 packages cốt lõi: `express`, `pg`, `zod`, `jsonwebtoken`, `pino`, `react`, `react-router`, `@radix-ui/*`, `fflate`, `saxes`, `yauzl`, `drizzle-orm`), giảm tối đa rủi ro chuỗi cung ứng (supply-chain risk).

### 1.2. Khuyết tật kiến trúc nghiêm trọng nhất: "Split-Brain Runtime" giữa Loopback và Remote HTTPS (`FIND-001` — `P0`)

```mermaid
flowchart TD
    subgraph LOOPBACK["Chế độ Thử cục bộ (scripts/web.mjs -> localPortal)"]
        L1["Trình duyệt localhost:5173"] --> L2["webAccessRouter (local != undefined)"]
        L2 -->|"6 vị trí"| L3["VisitWorkflow + positions.ts"]
        L2 -->|"OWNER / ADMIN"| L4["api.administration + local.desk (protectedApi cũ)"]
        L4 --> L5["WebSystem + Danh mục + Nguồn lực + Báo cáo + permissions.ts (còn quyền lâm sàng desk cũ!)"]
    end
    subgraph REMOTE["Chế độ Đích VPS Linux (scripts/web/site.mjs serve -> serveStationHost)"]
        R1["Trình duyệt HTTPS từ xa (mTLS)"] --> R2["webAccessRouter (local === undefined)"]
        R2 -->|"6 vị trí"| R3["VisitWorkflow + positions.ts (OK)"]
        R2 -.->|"OWNER / ADMIN / Báo cáo / Danh mục"| R4["BỊ NGẮT HOÀN TOÀN (403 / 404 NOT_FOUND)"]
        R5["Quản trị viên gõ SSH TTY: site.mjs resource/account file.json"] --> R6["PostgreSQL 18 (Không có lệnh xuất Báo cáo Excel trên CLI!)"]
    end
```

- Tại `src/backend/presentation/routers/web-access.ts:173-180, 191-198`, cả `api.administration` lẫn `local.desk` đều nằm dưới điều kiện `if (local)`.
- Khi chạy thực tế trên Linux (`scripts/web/site.mjs:81` → `serveStationHost`), `local` là `undefined`. Kết quả kiểm chứng trực tiếp `TC-ARCH-01` (`VERIFIED FAIL`) chứng minh: trên máy chủ HTTPS đích, **Chủ phòng khám không thể đăng nhập qua trình duyệt, toàn bộ trang Quản trị hệ thống, Danh mục, Nguồn lực/Lịch trực, Bảng điều phối `/board` và toàn bộ Báo cáo/Giá trị dịch vụ đều trả về `404`/`403`**. Việc bắt phòng khám vận hành danh mục và điểm danh đi làm hằng ngày bằng lệnh SSH + tệp JSON thô (`deploy/production/README.md:54-101`) là không thể chấp nhận khi bàn giao sản phẩm thương mại.

---

## 2. KIỂM TOÁN 10 KỊCH BẢN TRANH CHẤP, ĐỒNG THỜI & NHẤT QUÁN BẮT BUỘC

| STT | Kịch bản kiểm toán bắt buộc | Cơ chế bảo vệ thực tế trong mã nguồn | Kết quả xác minh |
| :-: | --- | --- | :---: |
| 1 | **Hai người cùng phân một giường** | Giao dịch `PgUnitOfWork` khóa hàng đợi/nguồn lực theo thứ tự tất định + kiểm tra `expectedVersion` + ràng buộc tầng CSDL `EXCLUDE USING gist` (`ex_no_overlapping_active_resource` trên `resource_reservations`). Quầy đến sau nhận `409 STALE_REVISION`. | **VERIFIED PASS** (`TC-PG18-01`, `S18`) |
| 2 | **Hai người cùng sử dụng một máy** | Máy cố định khóa `ex_bed_single_machine` & `ex_machine_single_station`; khi phân bổ máy cố định hoặc lưu động đều ghi `resource_reservations` (`resource_kind = 'MACHINE'`) có GiST chống chồng lấn thời gian. | **VERIFIED PASS** (`TC-DB-01`, `TC-PG18-01`) |
| 3 | **Một nhân viên bị phân công trùng thời gian** | Kiểm tra `STAFF_DIRECT` không giao nhau và tổng số ca `MACHINE_RUN` đồng thời không vượt `max_concurrent_monitored_beds` trong `validate.ts`, tái kiểm trong giao dịch trước khi `COMMIT` + GiST trên `resource_reservations`. | **VERIFIED PASS** (`0` vi phạm qua 20 kịch bản `S01..S20`) |
| 4 | **Hai người cùng cập nhật một hồ sơ / y lệnh / bàn giao** | Optimistic concurrency (`expectedVersion` / `sessionVersion` / `orderRevision`) kết hợp khóa dòng `SELECT ... FOR UPDATE` trong `PgUnitOfWork`. Bài `POS-30-S1` & `4.41` chứng minh bàn giao hồ sơ đồng thời không làm rơi câu hỏi treo. | **VERIFIED PASS** (`TC-PG18-01`) |
| 5 | **Dữ liệu thay đổi sau khi thuật toán đưa ra phương án** | Phương án `WebPlan` gắn mã phiên bản/dấu trạng thái snapshot; nếu trạng thái giường/nhân viên/y lệnh đổi trước khi Điều phối bấm `Phân nhóm`, server từ chối `409` và buộc xem lại phương án mới (`POS-28-S5/S6`, `S18`). | **VERIFIED PASS** (`S18 staleRejected=true`) |
| 6 | **Mất phản hồi mạng ngay sau khi server đã ghi dữ liệu** | Bảng `idempotency_keys` (`020_identity_audit.sql`) khóa theo `(recovery_epoch, actor_user_id, key)` kèm `request_sha256`. Gửi lại cùng khóa trả lại đúng kết quả đã lưu, không tạo lượt thứ 2 hay hoàn tất lần 2 (`oc07-two-stations-replay.md`). | **VERIFIED PASS** |
| 7 | **Người dùng gửi lại yêu cầu với nội dung đã bị sửa** | Đối chiếu `request_sha256` trên khóa idempotency đang tồn tại: nếu trùng `key` nhưng khác payload hoặc đã đổi `recovery_epoch`, hệ thống từ chối `409 CONFLICT`. | **VERIFIED PASS** |
| 8 | **Quyền thao tác thay đổi khi người dùng đang mở giao diện** | Mọi lệnh ghi gọi `current()` trong `web-sessions.ts` đọc lại trạng thái `users.is_active`, `user_positions`, `position_templates.version` và `EmployeeLink` ngay trong giao dịch; đồng thời `SaveWebAccount`/`ManageTemplate` gọi `revokeStreams()` cắt SSE trong `< 1s` để UI xóa dữ liệu nhạy cảm. | **VERIFIED PASS** (`TC-PG18-01`, `oc07-42-local.md:38`) |
| 9 | **Dữ liệu Frontend và Backend không đồng nhất / Nhầm tab** | Không lưu nháp khám vào `localStorage`/`IndexedDB`; ràng buộc header `X-ClinicFlow-Dataset`, `X-ClinicFlow-Protocol` và `X-ClinicFlow-Viewer` (`web-access.ts:109, 159`) chặn tab cũ đọc nhầm dữ liệu khi tab khác đăng nhập người mới. | **VERIFIED PASS** (`TC-SEC-02`) |
| 10 | **Thay đổi cấu hình / bảng giá ảnh hưởng dữ liệu lịch sử** | Thủ thuật, gói, chính sách, mẫu nhóm bệnh, lịch mở ca, quy tắc kỳ 7 ngày và bảng giá dịch vụ (`096_service_values.sql`) đều **bất biến theo phiên bản / khoảng hiệu lực (`tstzrange`)**. Lượt/bước lịch sử trỏ tới `version_id` cũ và giữ nguyên đơn giá gốc kể cả khi sửa giờ qua mốc giá cho tới khi xác nhận riêng (`8.20`). | **VERIFIED PASS** |

---

## 3. PHÂN QUYỀN, NHẬT KÝ KIỂM TOÁN, SAO LƯU KHÔI PHỤC & QUAN SÁT VẬN HÀNH

1. **Authorization & Session Security:**
   - Cookie `__Host-clinicflow-web` (15 phút) + `__Host-clinicflow-refresh` (`HttpOnly`, `Secure`, `SameSite=Strict`), CSRF HMAC gắn với session digest (`TC-SEC-01 VERIFIED PASS`), mật khẩu băm `Argon2id` / `scrypt` an toàn bộ nhớ, khóa tài khoản tạm thời khi đăng nhập sai liên tiếp.
   - **Điểm cần chỉnh:** Khóa ký JWT hiện khởi tạo bằng `randomBytes(64)` trong RAM (`src/backend/infrastructure/security/jwt.ts:6`), khiến mọi lần `systemctl restart clinicflow` đều đánh văng toàn bộ access token đang mở (buộc trình duyệt chạy vòng xin lại CSRF + refresh, hoặc văng nếu rớt đúng lúc gửi lệnh — `FIND-017`). Ngoài ra cần vá thiếu sót kiểm tra `!!link` cho `GUIDE` tại `positions.ts:87-92` và quyền router của `DECIDE_CLINICAL_REVIEW` tại `clinical-flow.ts:654` (`FIND-016`).
2. **Audit Logging:**
   - Ghi nhật ký `audit_logs` nằm **bên trong cùng giao dịch `PgUnitOfWork`** với thay đổi nghiệp vụ (không bao giờ mất vết khi commit thành công), bảo vệ kép bằng trigger `trg_immutable_audit_logs` và `REVOKE UPDATE, DELETE, TRUNCATE` đối với runtime role (`TC-DB-01 VERIFIED PASS`).
3. **Backup, PITR, Migration & Rollback:**
   - Thiết kế sao lưu đêm `00:00` giờ Việt Nam (`pg_basebackup` + `pg_verifybackup` + mã hóa bất đối xứng khóa công khai, chỉ `OWNER` giữ khóa riêng giải mã), giữ 2 thế hệ tốt trên VPS + nối tiếp chuỗi WAL mã hóa đẩy lên **OneDrive Microsoft 365 tổ chức (`8.8`)** là thiết kế rất chín chắn cho hệ thống y tế nhỏ.
   - `scripts/web-migrations.mjs` kiểm tra cứng mã băm `batchSha256` của toàn bộ 44 tệp SQL trước khi nâng cấp.
   - **Giới hạn hiện tại:** Mới diễn tập trên thư mục giả local (`14,9 giây`), chưa kết nối tenant OneDrive thật và chưa có đèn cảnh báo trạng thái sao lưu trên giao diện Web cho Chủ phòng khám (`FIND-018`).
4. **Observability (Khả năng quan sát):**
   - Có endpoint `/health/*`, pino structured logging (không ghi PII/token) và script `wal-status.mjs`, `nfr.mjs`. Cần bổ sung một thẻ tóm tắt *"Bản sao lưu gần nhất & Trạng thái đồng bộ OneDrive"* ngay trên trang Hệ thống Web để Chủ phòng khám không cần mở terminal kiểm tra cron.
