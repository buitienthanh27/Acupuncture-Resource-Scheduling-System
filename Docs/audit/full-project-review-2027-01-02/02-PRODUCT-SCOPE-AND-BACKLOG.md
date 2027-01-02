# 02 — ĐỊNH HƯỚNG SẢN PHẨM, PHẠM VI NGHIỆP VỤ & BACKLOG MOSCOW

- **Chuyên gia chủ trì:** `AGENT 02 — Senior Product Owner (PO)` (Đối chiếu phản biện chéo với `AGENT 01 PA`, `AGENT 03 PM`, `AGENT 04 BA`)
- **Mốc mã nguồn kiểm toán:** `HEAD = 3cbf202` (`2027-01-02`)
- **Phạm vi:** Rà soát Product Vision, giá trị kinh doanh qua 7 gói OpenSpec (`OC-01`..`OC-07`), phân tích nguồn gốc yêu cầu & Scope Creep (4 nhóm), phân loại MoSCoW toàn bộ backlog còn mở (`42/260` mục `OC-07` + `5/88` mục `OC-06`), kiểm toán quyền theo vị trí và xây dựng điều kiện nghiệm thu phân tầng (`Demo → UAT → Pilot → Production`).

---

## 1. ĐÁNH GIÁ PRODUCT VISION & GIÁ TRỊ KINH DOANH TỪNG OPENSPEC CHANGE

### 1.1. Tầm nhìn sản phẩm & Cú xoay trục kiến trúc (Product Pivot Analysis)
Dự án ClinicFlow trải qua hai giai đoạn định hình sản phẩm rất khác biệt:
1. **Giai đoạn Baseline (`OC-01` → `OC-06`, hoàn thành `351/356` đầu việc = `98,6%`):** Xây dựng trên giả định **ứng dụng Electron Windows chạy trên 1 máy tính duy nhất tại quầy**, với 3 vai trò quầy (`OWNER`, `ADMIN`, `TEAM_LEAD`) nhập liệu thay toàn bộ bác sĩ và kỹ thuật viên.
2. **Giai đoạn Thực địa (`OC-07`, hoàn thành `218/260` đầu việc = `83,8%` đến `01/01/2027`):** Sau buổi khảo sát ghi âm trực tiếp với khách hàng ngày `22/12/2026`, dự án xoay trục sang **Website đa thiết bị trên VPS Linux (`W1B`)**, một đăng nhập cá nhân, tách **6 vị trí vận hành độc lập** (`Tiếp nhận`, `Điều phối`, `Bác sĩ`, `Hướng dẫn`, `Kỹ thuật viên`, `Hồ sơ`) và **2 vai trò quản lý** (`Chủ phòng khám`, `Quản trị viên`).

| Gói OpenSpec | Trạng thái Task | Giá trị kinh doanh thực giữ lại cho Web `OC-07` | Phần bị thay thế / Chi phí chìm (Sunk Cost) | Kết luận của PO |
| --- | :---: | --- | --- | --- |
| **`OC-01`** `establish-clinicflow-local-foundation` | `33/33` (100%) | **~75%:** Kiến trúc 5 tầng, 3 chủ bảng, `PgUnitOfWork`, chống lặp `idempotency_keys`, health/recovery gate. | **~25%:** Vỏ Electron (`src/desktop/*`), IPC cục bộ, `X-ClinicFlow-Launch`. | Nền tảng giao dịch CSDL rất vững; chỉ dư lớp vỏ desktop. |
| **`OC-02`** `define-core-clinical-resources-and-catalog` | `50/50` (100%) | **~90%:** Nguồn lực động (phòng, giường, máy cố định/lưu động), chứng chỉ theo pha, đệm vệ sinh 2p, lịch ca & ngày nghỉ. | **~10%:** Luật khóa cứng mã bệnh 7 ngày cũ phải nới sang nhắc nhóm bệnh ngày 21 (`W3A`). | Tài sản miền có giá trị tái sử dụng cao nhất dự án. |
| **`OC-03`** `implement-course-intake-and-initial-exam` | `66/66` (100%) | **~75%:** Đếm buổi `exactly-once` qua mốc vệ sinh, tách suất ngày khỏi đợt, kiểm phiên bản y lệnh, nhập Excel lịch sử. | **~25%:** Luồng quầy khám/ký thay bác sĩ bị thay bằng bàn khám tự ghép & mẫu nhóm bệnh. | Bảo vệ tốt tính chính xác số buổi điều trị. |
| **`OC-04`** `introduce-configurable-automatic-dispatch` | `66/66` (100%) | **~80%:** Bộ giải điều phối khả thi xét đồng thời giường + máy + năng lực + giờ cá nhân + đệm; dự báo cuối ca. | **~20%:** Trang Mô phỏng A/B (`/simulation`) vượt nhu cầu vận hành; cần sửa nổ tổ hợp `>= 6` NV (`FIND-002`). | Trái tim tạo lợi thế cạnh tranh, cần vá hiệu năng ca đông. |
| **`OC-05`** `build-station-dashboard-and-execution-workflow` | `53/53` (100%) | **~65%:** Máy trạng thái pha thực hiện, tách đoạn thời gian khi bàn giao, phát SSE sau commit kèm `epoch + revision`. | **~35%:** Mô hình "quầy bấm hộ toàn phòng trên 1 bảng trung tâm + khay hệ thống Windows". | Backend thực thi tái dùng tốt; UI phải tách về 6 vị trí. |
| **`OC-06`** `harden-security-rbac-reporting-and-ops` | `83/88` (94,3%) | **~55%:** Nhật ký bất biến `audit_logs` (trigger + ACL), khóa phục hồi thuộc `OWNER`, chống formula injection Excel, KPI vận hành. | **~45%:** Bộ cài Windows 11 offline (`6.27`), Windows Task Scheduler (`6.28`), Cloudinary (`6.30, 6.32`), RBAC mảng `desk` cũ (`permissions.ts`). | 5 mục mở của `OC-06` đã lỗi thời, cần đánh dấu `Superseded by OC-07` (`FIND-022`). |
| **`OC-07`** `enable-multi-workstation-clinic-workflow` | `218/260` (83,8%) | **100% bám sát vận hành thật:** 6 vị trí, đối chiếu sổ, QR có dự phòng nhập tay (`5.14A`), chồng pha `W7A`, kỳ 7 ngày `W2`, sao chép `W9`, giá trị dịch vụ nội bộ (`1.17A`), OneDrive (`8.8`). | **Nợ ghép nối:** Chưa gắn Web Admin, Danh mục & Báo cáo lên Remote HTTPS (`FIND-001`); mTLS di động & 61 vi quyền quá nặng (`FIND-009`, `FIND-015`). | Hướng đi hoàn toàn đúng, nhưng phải nối thông kênh quản trị HTTPS trước UAT/Pilot. |

---

## 2. TRUY VẾT NGUỒN GỐC YÊU CẦU & PHÁT HIỆN SCOPE CREEP (4 NHÓM TƯỜNG MINH)

Phân biệt rạch ròi giữa: **(1) Yêu cầu khách hàng**, **(2) Quyết định đã chốt của Chủ dự án**, **(3) Suy luận / tự mở rộng của đội phát triển**, và **(4) Đề xuất mới**:

| Hạng mục / Quy tắc | Phân nhóm nguồn gốc | Căn cứ đối chiếu | Nhận định của PO về Scope Creep |
| --- | --- | --- | --- |
| Truy cập trình duyệt từ nhiều máy & điện thoại qua HTTPS; tách 6 vị trí vận hành | **(1) Khách hàng** → **(2) Chủ dự án chốt `W1B`, `Q01A`, `ADR-0001..0003`** | Ghi âm `1.m4a`, `2.m4a`, `5.m4a` (25:00–38:00), `6.m4a` (05:00–07:00). | **Đúng phạm vi cốt lõi.** |
| Mẫu theo nhóm bệnh (Cổ/Vai/Gáy/Lưng/Chân/Tai biến), bác sĩ chỉnh & ký; nhắc ngày 21 (`W3A`); chồng pha có điều kiện (`W7A`) | **(1) Khách hàng** → **(2) Chủ dự án chốt `Q15C`, `W3A`, `W7A`** | Ghi âm `5.m4a` (31:00, 49:25), `6.m4a` (01:00–11:00), `9.m4a` (05:55–11:00). | **Đúng phạm vi cốt lõi.** |
| Mở lại Giá trị dịch vụ nội bộ & phân bổ A/C (`1.17A` / `ADR-0005`); Mở QR CCCD có dự phòng nhập tay nhưng khóa cứng ảnh CCCD thật (`5.14A`); Đổi sao lưu sang OneDrive M365 tổ chức (`8.8`) | **(1) Khách hàng** (`2.m4a` 03:55, `5.m4a` 17:20, `1.m4a` 00:40) → **(2) Chủ dự án chốt ngày 31/12/2026 – 01/01/2027** | `Docs/process/current.md:17-37`, `oc07-g3-values-identity.md`, `oc07-onedrive.md`. | **Điều chỉnh phạm vi hợp lệ đã được Chủ dự án phê duyệt.** Giữ đúng ranh giới không lấn sang tính lương/thu ngân/ảnh thật. |
| Tiếp tục tạm hoãn Vật tư y tế tiêu hao, Tính lương/Hoa hồng chi trả, Quyết toán BHYT trực tiếp | **(2) Chủ dự án chốt giữ hoãn** | `AGENTS.md:10`, `current.md:35-37`. | **Kỷ luật phạm vi tốt.** Không tự ý đưa trở lại backlog Đợt 1. |
| **Bắt buộc chứng thư máy trạm mTLS (`requestCert: true`) trên từng điện thoại cá nhân của nhân viên** | **(3) Suy luận kỹ thuật của đội phát triển** *(Chủ dự án chỉ mới cho thử có điều kiện `1.11A`)* | `web-host.ts:22-23`, `ADR-0004: Proposed`, `deploy/production/README.md:102-109`. | **VƯỢT YÊU CẦU KHÁCH HÀNG (`FIND-009`):** Gây rủi ro vận hành rất lớn trên iOS/Android và mạng 4G tại phòng khám không có IT riêng. |
| **Vận hành toàn bộ Quản trị, Danh mục, Lịch trực trên Linux qua SSH TTY + tệp JSON thô (`site.mjs`) thay vì Web UI** | **(3) Suy luận phòng thủ cực đoan của đội phát triển** | `web-access.ts:173-180`, `scripts/web/site.mjs:81-118`, `deploy/production/README.md:54-101`. | **LỆCH MỤC TIÊU SẢN PHẨM (`FIND-001`):** Trái nguyên tắc *"Một website, một đăng nhập"* và không khả thi cho Chủ phòng khám sử dụng hằng ngày. |
| **Cấm tài khoản `OWNER`/`ADMIN` giữ vị trí `DOCTOR` (XOR `web-admin.ts:65`) & Hủy toàn bộ phiên trạm khi đổi vị trí** | **(3) Suy luận kỹ thuật quá cứng của đội phát triển** | `web-admin.ts:65`, `web-sessions.ts:55, 199`. | **GÂY MA SÁT NGHIỆP VỤ (`FIND-005`, `FIND-017`):** Chủ phòng khám YHCT thường chính là Bác sĩ khám chính. |
| **Chia vụn 61 cờ quyền mặc định TẮT (`system.ts`), 9 modal xác nhận/lượt ở `W9`, giao thức thoát 2 pha & thí điểm Drizzle ORM 3 bảng** | **(3) Tự mở rộng kỹ thuật (Over-engineering)** | `system.ts:13-77`, `LegacyEntry.tsx:124-150`, `ADR-0006`, `SimulationPage.tsx`. | **SCOPE CREEP KỸ THUẬT (`FIND-006`, `FIND-015`, `FIND-021`):** Tăng chi phí cấu hình và thao tác mà không tăng giá trị lâm sàng. |
| **PIN chuyển nhanh KTV trên máy phòng chung, Nút bỏ nhanh thủ thuật khách không làm, Bảng đối soát W9 toàn ngày** | **(4) Đề xuất cải tiến từ Hội đồng Kiểm toán** *(bám sát lời khách trong `5.m4a`)* | `FIND-003`, `FIND-006`, `FIND-012`. | **Cần bổ sung có kiểm soát** để bảo vệ độ chính xác dữ liệu thực tế tại phòng thủ thuật và bàn Hồ sơ. |

---

## 3. PHÂN LOẠI BACKLOG THEO MOSCOW (ĐỐI KHỚP ĐỦ `260` MỤC `OC-07` & `88` MỤC `OC-06`)

Tại mốc `HEAD = 3cbf202`, `OC-07` đã đánh dấu **`218/260`** mục local và còn **`42`** mục mở (`Docs/process/evidence/oc07-42-local.md`); `OC-06` còn **`5/88`** mục mở. Bảng MoSCoW dưới đây phân bổ không trùng, không sót:

### 3.1. `Must Have` (Bắt buộc trước Pilot / Phát hành Đợt 1)
1. **5 bản vá chặn nghiệm thu từ kết quả kiểm toán mã nguồn:**
   - **`FIND-001` (`P0`):** Gắn an toàn các tuyến Web Admin, Danh mục, Nguồn lực/Lịch trực và Báo cáo/Giá trị dịch vụ lên `webAccessRouter` HTTPS từ xa cho `OWNER`/`ADMIN` (dùng `BrowserTokens` + RBAC tường minh) và xóa quyền lâm sàng quầy cũ khỏi mảng `desk` trong `permissions.ts`.
   - **`FIND-002` + `FIND-007` (`P1`):** Cắt tỉa đối xứng nhân viên theo pha & ngân sách theo lượt trong `solve.ts`/`generate.ts` để xóa nghịch lý nghẽn ca đông `>= 6` NV, đồng thời mở chồng pha `Điện châm + Cứu` cho đơn `>= 3` thủ thuật.
   - **`FIND-004` + `FIND-005` (`P1`):** Gỡ khóa chéo `W5A` (Bác sĩ phụ trách hồ sơ được dùng W9 & xuất kỳ 7 ngày) và cho phép Chủ phòng khám/Quản trị là Bác sĩ giữ cả ngữ cảnh Quản trị lẫn vị trí `DOCTOR` trên 1 tài khoản (chuyển ngữ cảnh, không cộng quyền).
   - **`FIND-008` (`P1`):** Bổ sung trường Số CCHN/GPHN trên danh mục Nhân viên và ký biên bản danh mục kỹ thuật – phạm vi hành nghề theo `QĐ 486/QĐ-BYT`.
2. **Toàn bộ `42` đầu việc mở còn lại của `OC-07` (xác minh thực địa & hạ tầng đích):**
   - **Nhóm chốt quy trình, pháp lý & mẫu cơ sở (`15` mục):** `1.2, 1.3, 1.4, 1.5, 1.6, 1.11, 1.13, 1.14, 1.16, 1.17, 1.19, 1.20, 5.3, 8.15, 8.20` (đối chiếu đầu đọc QR thẻ giả tại quầy, mẫu ẩn danh phần mềm HIS cũ cho `W9`, bảng giá trị nội bộ `1.17`, lịch nghỉ & kỳ 7 ngày).
   - **Nhóm hạ tầng VPS khách hàng & M365 OneDrive tổ chức thật (`14` mục):** `1.18, 8.1, 8.2, 8.3, 8.4, 8.6, 8.7, 8.8, 8.9, 8.10, 8.21, 8.22, 8.23, 8.24` (dựng VPS riêng, HTTPS, cron 00:00 giờ VN, đẩy bản mã hóa + chuỗi WAL lên OneDrive tổ chức thật, diễn tập Owner khôi phục trên máy Linux độc lập đạt `OPS-05`).
   - **Nhóm thiết bị thật, đo tải nghiệm thu & UAT 6 vị trí (`10` mục):** `6.11, 7.41, 8.11, 8.12, 8.13, 8.14, 8.16, 8.19, 8.25, 9.3` (kiểm PC quầy + điện thoại iOS/Android thật qua Wi-Fi & 4G, đo NFR 2 lượt độc lập, đại diện 6 vị trí trực tiếp thao tác và ký UAT).
   - **Nhóm cổng phát hành (`3` mục):** `9.4` (Hội đồng G6 Go/No-Go), `9.5` (Cắt chuyển có phép), `9.6` (G7 hậu kiểm 6 vị trí & bàn giao vận hành).

### 3.2. `Should Have` (Nên hoàn thiện ngay trước hoặc trong tuần đầu Pilot để triệt tiêu ma sát)
- **Giảm ma sát phòng thủ thuật (`FIND-003`, `FIND-012`):** Dung sai hoàn tất sớm `<= 3 phút` không bắt gõ văn bản (dùng chip lý do 1 chạm), bỏ khóa đứng chờ 120s nút `Xác nhận sạch`, thêm nút *"Khách không làm mục này hôm nay"* và chuyển nhanh KTV bằng PIN trên máy phòng dùng chung.
- **Bảng đối soát `W9` toàn ngày xác nhận 1 chạm/lượt (`FIND-006`)** và bổ sung `PORTABLE_POOL` vào `gapFinder` (`FIND-010`).
- **Thay mTLS trên điện thoại cá nhân bằng Device Approval Token trên HTTPS 443 chuẩn (`FIND-009`)** và gom 61 cờ quyền thành 6 gói mẫu vai trò bật sẵn (`FIND-015`).

### 3.3. `Could Have` (Tinh chỉnh sau khi Pilot vận hành ổn định)
- Hợp nhất hoàn toàn mã nguồn giao diện `/board` + `/intake` cũ và chuyển nốt các thư mục `features/` sang cấu trúc ShopeeClone `pages/` (`FIND-011`).
- Cải thiện tie-breaker giảm tính cận thị tham lam `OPT-4` trong bộ giải điều phối (`FIND-019`) và chuẩn hóa toàn bộ nút phụ đạt `>= 44 × 44 px` (`FIND-020`).

### 3.4. `Won't Have (Current Release)` (Chính thức loại trừ / Đóng chuyển tiếp trong Đợt 1)
- **Ảnh chụp căn cước công dân thật (`5.14A`):** Giữ khóa cứng `REVOKE ALL` trên `patient_identity_images` / `patient_image_events`.
- **Quản lý kho vật tư y tế tiêu hao, Tính lương/Hoa hồng chi trả, Thu ngân tiền mặt & Kết nối API tự động cổng BHYT.**
- **Trang `/simulation` trên menu phòng khám** và **5 mục mở lỗi thời của `OC-06` (`6.27, 6.28, 6.30, 6.32, 7.1` — bộ cài Windows 11 offline & Cloudinary, đã được thay thế hoàn toàn bởi `OC-07 8.2..8.12`)**.

---

## 4. TÍNH HỢP LÝ CỦA TRẠNG THÁI & QUYỀN THAO TÁC (RBAC & STATE SANITY)

*(Chi tiết ma trận đầy đủ xem tại tệp [permission-matrix.csv](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/permission-matrix.csv)).*

1. **Điểm rất mạnh cần giữ nguyên:**
   - Trên luồng Web 6 vị trí (`positions.ts` → `VisitWorkflow`), **không có bất kỳ quyền quản trị nào (`OWNER`/`ADMIN`) được phép vượt rào thực hiện hành động lâm sàng**.
   - Tách bạch tuyệt đối 4 chủ thể trên mọi bản ghi CSDL và nhật ký: **Người chỉ định** (`signerId` có `canExamine`), **Người thực hiện thật** (`employeeId` có `canTreat` + chứng chỉ pha còn hạn), **Người nhập thay** (`actor.accountId` có `CONFIRM_FOR_OTHER` + nguồn + lý do), và **Người kiểm hồ sơ** (`recipient`).
2. **Ba điểm bất hợp lý bắt buộc sửa:**
   - **Đứt kênh quản trị HTTPS từ xa & tồn dư mảng `desk` trên Loopback (`FIND-001`):** Đã xác minh thực nghiệm qua `TC-ARCH-01` (`VERIFIED FAIL`).
   - **Khóa chéo `W5A` vs `W9`/`POS-26` (`FIND-004`):** Đã xác minh thực nghiệm qua `TC-RBAC-01` (`VERIFIED FAIL` — `selectPosition` lọc rỗng `delivery = []` khi `position === 'DOCTOR'`).
   - **Cấm XOR `Owner/Admin + Doctor` (`FIND-005`) & thiếu kiểm `!!link` cho `GUIDE` trong `selectPosition` (`FIND-016`).**

---

## 5. ĐIỀU KIỆN NGHIỆM THU SẢN PHẨM THEO 4 CẤP ĐỘ

| Cấp độ | Trạng thái hiện tại | Điều kiện bắt buộc để đạt chuẩn nghiệm thu (Exit Criteria) |
| --- | :---: | --- |
| **1. Demo (Trình diễn nội bộ / Khách xem luồng)** | **GO** *(trên máy thử Loopback)* | Chạy trực tiếp `npm run web -- --dispatch` với 100% dữ liệu giả; trình diễn trọn luồng 6 vị trí, chồng pha `Điện châm + Cứu`, kỳ 7 ngày, nhắc ngày 21, QR dự phòng nhập tay và báo cáo Giá trị dịch vụ `1.17A`. |
| **2. UAT (Nghiệm thu người dùng trên môi trường giống đích)** | **CONDITIONAL GO** *(chỉ mở sau khi vá `FIND-001, 002, 004, 005, 007`)* | **(1)** `OWNER`/`ADMIN` đăng nhập và dùng đủ Hệ thống, Danh mục, Báo cáo trên HTTPS từ xa (`local = undefined`); **(2)** Bộ giải không còn nghẽn ở mức 6–9 nhân viên; **(3)** Đã lấy mẫu ẩn danh HIS cũ cho `W9`; **(4)** Đại diện thật của 6 vị trí thao tác trên PC + điện thoại thật qua 2 mạng (Wi-Fi + 4G) với dữ liệu giả và ký biên bản `8.14` & `9.3`. |
| **3. Pilot (Vận hành thử tại phòng khám 1–2 tuần)** | **NO-GO ở thời điểm hiện tại** | Đạt toàn bộ UAT + **(1)** Phụ trách chuyên môn ký duyệt danh mục kỹ thuật/chứng chỉ theo `QĐ 486/QĐ-BYT`, nhãn ngoại trú và thông báo dữ liệu cá nhân (`NĐ 356/2025/NĐ-CP`); **(2)** VPS Linux riêng của khách hàng đã nối kho **M365 OneDrive tổ chức thật**, cron 00:00 chạy tự động và Owner diễn tập khôi phục PITR sang máy độc lập đạt `RPO <= 15p, RTO <= 30p`; **(3)** Vận hành chế độ `Gợi ý (RECOMMEND_ONLY)` kèm phiếu giấy dự phòng in sẵn. |
| **4. Production (Triển khai chính thức & thanh toán)** | **NO-GO ở thời điểm hiện tại** | Hoàn tất Pilot tối thiểu **5–10 ngày làm việc liên tiếp** (qua ít nhất 1 kỳ xuất 7 ngày thực tế khớp 100% số buổi, báo cáo ngày, giá trị dịch vụ và dữ liệu nhập HIS ngoài), 0 lỗi `P0/P1` mở, Hội đồng ký cổng **G6 (`9.4`)** và hoàn thành smoke test **G7 (`9.6`)**. |
