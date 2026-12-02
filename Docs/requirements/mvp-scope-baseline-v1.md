# MVP Scope Baseline v1.1 — Phạm Vi & Quy Tắc Đã Chốt

| Thuộc tính | Giá trị |
| --- | --- |
| **Mã tài liệu / Phiên bản** | `MVP-SCOPE-BASELINE-001` / `v1.1` (bổ sung DEC-PRODUCT-036..040; chốt checkpoint tài liệu 02/12/2026) |
| **Ngày khóa phạm vi** | `27/11/2026` (`Asia/Ho_Chi_Minh`) |
| **Căn cứ quyết định** | `DEC-PRODUCT-022..040`, `DEC-TECH-001..003` tại [Hồ sơ quyết định](../process/records.md) |
| **Báo cáo kiểm toán gốc** | [Bộ 12 báo cáo Production Readiness Audit](../_archive/audits/production-readiness/01-executive-summary.md) |
| **Trạng thái** | Yêu cầu sản phẩm được xác nhận cho checkpoint planning theo DOC-CHECKPOINT-20261202. HLD/LLD, ADR kỹ thuật mới và readiness bước 3–4 chờ review kiến trúc E:/travel-agent theo stack ClinicFlow; G3 In Review, G4 On Hold. Implementation và thực thi AC/NFR vẫn Not Run. |

---

## 1. Các Quyết Định Nghiệp Vụ & Vận Hành Hiện Hành

1. **Nguồn lực cấu hình động 100% (`DEC-PRODUCT-022`):**
   - Số lượng Giường điều trị ($N$), Bàn khám ban đầu ($E$), Máy điện châm ($M$) và Nhân sự ($K$) hoàn toàn cấu hình động trên UI Quản trị, không giới hạn cứng trong code hay thuật toán.
   - Dữ liệu khởi tạo ban đầu (`seed`): **9 giường điều trị (`G01..G09`) + 1 bàn khám ban đầu (`EXAM-01`)**. Khi phòng khám mở rộng thêm giường/máy/nhân viên chỉ cần thêm bản ghi trên UI.
2. **Cơ chế gắn Máy điện châm – Giường kết hợp (`DEC-PRODUCT-023`):**
   - Hỗ trợ đồng thời máy gắn mặc định tại trạm (`FIXED_TO_STATION`, ưu tiên dùng ngay trên giường đó) và máy lưu động (`PORTABLE_POOL`, tự động điều sang giường chưa có máy cố định hoặc thay nóng khi máy hỏng).
   - Bảng `station_device_assignments` lưu toàn bộ lịch sử gắn/tháo/thay máy; ngưng dùng/bảo trì không xóa dữ liệu lịch sử.
3. **Định mức 3 Thủ thuật cốt lõi & Bước Rút kim `Closeout` (`DEC-PRODUCT-024`):**
   - Tất cả thời lượng đều cấu hình động theo phiên bản (`procedure_versions`), khởi tạo mặc định:
     - **Điện châm:** `5 phút` đặt kim (`SETUP_DIRECT`) $\rightarrow$ `20 phút` máy chạy (`MACHINE_RUN`) $\rightarrow$ **`2 phút` tắt máy & rút kim (`CLOSEOUT` — thao tác nhân viên trực tiếp)**. Bước `CLOSEOUT` ưu tiên nhân viên đã đặt kim, nhưng cho phép nhân viên đủ chứng chỉ khác rút thay nếu người chính đang bận thao tác dài.
     - **Cứu:** `15 phút` thao tác trực tiếp (`DIRECT`).
     - **Xoa bóp:** `20 phút` thao tác trực tiếp (`DIRECT`).
4. **Giám sát máy chạy & Quy tắc kết hợp Scenario A / B (`DEC-PRODUCT-025`, `DEC-PRODUCT-026`):**
   - Trong 20 phút máy Điện châm tự chạy, kỹ thuật viên được rời tay làm giường khác; mỗi giường chạy máy luôn gắn 1 nhân viên chịu trách nhiệm giám sát với trần cấu hình động `max_concurrent_monitored_beds` (mặc định **`3 giường máy / 1 nhân viên`**).
   - **Mặc định cứng toàn hệ thống là `Scenario A` (làm tuần tự, `allow_concurrent_moxibustion = false`)**; chỉ xếp `Scenario B` (làm Cứu trong lúc máy Điện châm đang chạy) khi Phụ trách chuyên môn (`MEDICAL_LEAD`) bật cho phép ở cấu hình và xác nhận trên ca điều trị.
5. **Phạm vi vật lý của khoảng đệm `1 phút` và `2 phút` (`DEC-PRODUCT-027`):**
   - **Trên Giường (`BED`):** khóa `1 phút` chuyển tiếp giữa 2 thủ thuật trong cùng phiên + khóa tối thiểu `2 phút` trạng thái `CLEANING` giữa 2 bệnh nhân (giường chỉ về `READY` sau khi Điều phối viên bấm xác nhận đã vệ sinh xong).
   - **Trên Nhân viên (`STAFF_DIRECT`):** khóa `1 phút` rửa tay/di chuyển giữa 2 thao tác trực tiếp liên tiếp.
   - **Trên Máy lưu động (`MACHINE`):** giải phóng ngay sau `CLOSEOUT` nếu dùng tại chỗ, hoặc cộng `1 phút` nếu điều chuyển sang giường khác.
6. **Liệu trình, Khám ban đầu 5 phút & 7 Gói dịch vụ (`DEC-PRODUCT-028`, `DEC-PRODUCT-030`):**
   - Quản lý trọn vòng đời **`TreatmentCourse` (Liệu trình)**: buổi đầu tiên (`session #1`) bắt buộc qua bước **Khám ban đầu (mặc định `5 phút` trên bàn khám riêng)** để xác nhận gói dịch vụ (`PKG-01..07`) và tổng số buổi (trừ khi tích nhập mã y lệnh đã khám sẵn hợp lệ); các buổi tái khám `2..N` vào thẳng hàng đợi xếp giường.
   - Người khám cấu hình qua cờ năng lực `can_examine` dùng chung bộ khóa lịch `STAFF_DIRECT` (hỗ trợ cả Bác sĩ chuyên trách bàn khám lẫn Bác sĩ kiêm nhiệm điều trị tại giường không trùng lịch).
   - **Thứ tự thủ thuật (`sequence_mode`):** Điều phối viên có quyền chọn chế độ **`FIXED`** (giữ đúng thứ tự chỉ định / tự sắp xếp tay) hoặc **`FLEXIBLE`** (cho phép bộ lập lịch tự động đảo hoán vị giữa `Điện châm`, `Cứu`, `Xoa bóp` để hoàn thành sớm nhất).
7. **Kỹ năng nhân sự, Ưu tiên nhân viên cũ & Vận hành không rào chắn giờ ca (`DEC-PRODUCT-029`, `DEC-PRODUCT-031`, `DEC-PRODUCT-032`):**
   - Ma trận kỹ năng động theo từng nhân viên – từng thủ thuật (`employee_qualifications`); cho phép chuyển giao bước (`Step Handoff`) khi khác chuyên môn hoặc kẹt lịch.
   - **Đi làm / Nghỉ (`DEC-PRODUCT-036`):** Admin/Owner/Leader có công tắc từng nhân viên: `Đi làm = ON_DUTY`, `Nghỉ = OFF_DUTY`, thêm `Tạm nghỉ = ON_BREAK`. Chỉ người `ACTIVE`, `ON_DUTY`, không chờ nghỉ/bàn giao mới nhận việc mới. Yêu cầu nghỉ chặn nhận mới ngay; việc đang làm/giám sát được giữ đến khi hoàn tất hoặc bàn giao hợp lệ rồi mới xác nhận nghỉ. Lưu người thay đổi, thời điểm, lý do; đồng bộ Dashboard; độc lập tài khoản và Mobile.
   - **Trống lịch trước, ưu tiên người cũ sau (`DEC-PRODUCT-037`):** Lọc nhân viên đang đi làm, đủ kỹ năng, trống lịch đủ thời lượng và đệm cho các bước dự kiến nhận, tải giám sát còn chỗ trước. Chỉ trong nhóm đã hợp lệ mới ưu tiên người đã từng phục vụ thực tế bệnh nhân; tiếp theo ưu tiên primary của buổi `COMPLETED` gần nhất theo DEC-PRODUCT-002, rồi giữ cùng nhân viên trong buổi. Người từng phục vụ ở buổi xa hơn vẫn được ưu tiên hơn người chưa từng phục vụ nếu primary gần nhất bận. Không giữ bệnh nhân chờ người cũ đang bận khi có người đủ điều kiện đang rảnh. Chờ thủ công là thao tác riêng có lý do của Leader.
   - **Vận hành theo trạng thái thực tế:** Quầy bật **`Mở nhận khách (OPEN)`** thì tiếp nhận và xếp lịch liên tục theo danh sách nhân viên đang **`Đang trực (ON_DUTY)`**; bấm **`Ngưng nhận khách (PAUSED)`** thì giải quyết hết hàng đợi hiện tại rồi nghỉ — **không dùng mốc giờ ca `07:30–11:30` / `13:30–17:00` để tự động chặn khách hay tự đóng ca** (khung giờ ca chỉ dùng lọc báo cáo).
   - **Walk-in Queue 100% ở MVP:** Chỉ xếp giường khi khách đã có mặt tại phòng khám; nếu dừng ngang trên giường thì bắt buộc chuyển giường sang `CLEANING` và cho chọn nhanh *"Tính hoàn tất 1 buổi"* hoặc *"Bảo lưu buổi"*.
8. **Mô hình thao tác Kép: 100% Tập trung trên Màn hình Admin/Leader + Kênh Mobile Nhân viên Đề xuất (`DEC-PRODUCT-033`, `DEC-PRODUCT-034`, `DEC-PRODUCT-035`):**
   - **Màn hình trung tâm có 100% chức năng theo quyền:** tiếp nhận/khám, Dashboard, Đi làm/Nghỉ, Auto/Recommend và tiến độ/vệ sinh mọi trạm. [Ma trận quyền](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) giữ tách clinical approval với điều phối và hỗ trợ kiêm nhiệm DEC-PRODUCT-007; không phụ thuộc điện thoại nhân viên.
   - **Giao diện Mobile Web cá nhân cho Kỹ thuật viên (`/my-tasks` — Tính năng đề xuất cho khách hàng):** Phát triển sẵn ngay trên cùng ứng dụng React SPA (bật/tắt qua cấu hình `enable_practitioner_mobile`). Khi bật và cấp tài khoản `PRACTITIONER` gắn với hồ sơ nhân viên, kỹ thuật viên mở trình duyệt điện thoại sẽ chỉ thấy các bước được giao cho mình + các giường mình đang giám sát chạy máy, nhận báo nhắc hết 20 phút và bấm 1-chạm xác nhận tiến độ (đồng bộ tức thời lên màn hình Admin/Leader qua `SSE`).
   - Tiếp nhận trực tiếp siêu tốc trên UI ClinicFlow (kèm nạp CSV danh sách khách ban đầu đơn giản nếu cần).

---

## 2. Ranh Giới Kiến Trúc & Danh Sách 6 Gói OpenSpec Của MVP

- **Kiến trúc kỹ thuật (`DEC-TECH-001..003`):** Node.js 24 LTS + Express + strict TypeScript + Zod, React19/Vite8, PostgreSQL18; 3 module nội bộ và **26 bảng vật lý** theo [manifest](../architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc). Dependency `presentation -> application -> domain <- infrastructure`, bootstrap constructor DI. UnitOfWork dùng opaque transaction context và module-scoped ports; GiST tách PLANNED/ACTUAL cộng khóa capacity/freshness. Docker Compose Caddy/App/PG18 trên Cloud VPS Việt Nam.
- **6 Gói OpenSpec cấu thành toàn bộ phạm vi MVP (`openspec/changes/`):**
  1. `establish-clinicflow-local-foundation` (`OC-01`) — Khung dự án Clean Architecture, Docker PostgreSQL 18, Health/OpenAPI, ESLint boundaries.
  2. `define-core-clinical-resources-and-catalog` (`OC-02`) — Giường, Bàn khám, Máy, Trạm gắn máy, Nhân sự/Kỹ năng/Trạng thái trực, 3 Thủ thuật (`Closeout`), 7 Gói dịch vụ, Chính sách điều phối.
  3. `implement-course-intake-and-initial-exam` (`OC-03`) — Tiếp nhận nhanh, Liệu trình `TreatmentCourse`, Khám ban đầu 5 phút trên bàn khám riêng, Hàng đợi Walk-in & cổng Mở/Ngưng nhận khách.
  4. `introduce-configurable-automatic-dispatch` (`OC-04`) — Động cơ điều phối tất định (`FIXED/FLEXIBLE`, `Continuity`, `Scenario A/B`, trần giám sát), khóa nguyên tử `PgUnitOfWork` + `GiST Exclusion` và bộ mô phỏng công suất.
  5. `build-station-dashboard-and-execution-workflow` (`OC-05`) — Dashboard 3 nhóm thời gian thực (`SSE`), thao tác 1-nhấp tại Bàn điều phối, cảnh báo rút kim, đổi máy hỏng, vắng mặt đột xuất, dừng ngang.
  6. `harden-security-rbac-reporting-and-ops` (`OC-06`) — Auth/Session, Action RBAC 7 vai trò (6 vai trò bàn điều hành + `PRACTITIONER` giới hạn phạm vi cá nhân trên Mobile), `AuditLog` bất biến, 11 Business KPIs (`BKPI-01..11`), Backup `pg_dump` mã hóa tự động & nhập bù sau mất điện.
- **Đã chuyển chính thức sang Phase 2 / Out of Scope:** Đồng bộ/Import đa file phức tạp với phần mềm ngoài (`US-INT-02/03`), Đặt lịch giữ giường từ xa theo giờ hẹn, Đóng gói thanh tra nâng cao (`US-RPT-04/05`), Ứng dụng Native iOS/Android cài đặt qua chợ ứng dụng (vì Mobile Web `/my-tasks` đã giải quyết gọn trên trình duyệt), Microservices, Multi-tenant, EMR/HIS, Kế toán/Thu ngân, AI/CP-SAT phức tạp.

## 3. Bổ Sung Sau Review Ngày 01/12/2026

- **Excel thực hiện hằng ngày (DEC-PRODUCT-038):** xuất .xlsx, một dòng cho một lần thực hiện phương pháp + một nhân viên thực sự phục vụ. Có bệnh nhân/nhân viên, actual ngày giờ, phương pháp và mã bệnh snapshot; cùng method nhiều phase/cùng người gộp dòng, khác người tách dòng. Không lấy actor Leader bấm hộ làm performer. Đây là export vận hành cơ bản được bổ sung, khác gói thanh tra/đối soát nâng cao vẫn Phase 2.
- **CRUD mã bệnh và hồ sơ theo bệnh nhân (DEC-PRODUCT-039):** thêm diagnosis_codes và patient_diagnoses có clinical confirmation/effective time/audit; 26 bảng vật lý cuối cùng (24 từ review + 2 theo yêu cầu mới). Bản thiết kế đề xuất clinical review trước phiên thứ 43 sau 42 phiên cùng primary code; không tự đảo mã để né kiểm tra bảo hiểm. Chỉ thay đổi chẩn đoán phản ánh tình trạng thật, người chuyên môn xác nhận, giữ lịch sử. Đây là dữ liệu tham chiếu tối thiểu, không mở toàn bộ EMR/HIS; ngưỡng chưa được xác minh là quy định bảo hiểm.
- **Giới hạn thủ thuật (DEC-PRODUCT-040, thay ngưỡng 14 ban đầu):** mỗi patient/method tối đa 21 lần đã hoàn tất; lần 22 bị chặn kèm count/limit/reason. Sau lần thứ 21, phải hoàn tất thủ thuật khác và đủ ít nhất 7*24h kể từ lần đổi thực tế đó mới cho quay lại phương pháp ban đầu, bộ đếm mới bắt đầu khi quay lại hợp lệ. Không đổi nhân viên/course/version/tên để reset; không có alternate thực hiện thì chưa có mốc mở lại. UI/API/evaluate/commit/start kiểm cùng guard, có patient lock chống race. Nhiều phase/participant vẫn chỉ một lần method.

[Verification contracts](verification-contracts.md) là nguồn BKPI-01..11, Excel grain, fixture 21/7-day và NFR profiles để review. Ngưỡng mới là yêu cầu dự án, không kết luận bảo hiểm chi trả hoặc thay clinical judgement. Các chi tiết kỹ thuật sửa RV-01..13 và ADR mới Proposed chờ review; runtime AC/NFR vẫn Not Run, không tự nâng G3/G4/Production readiness.
