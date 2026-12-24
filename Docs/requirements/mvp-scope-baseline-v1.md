# MVP Scope Baseline v1.11 — Phạm Vi & Quy Tắc Đã Chốt

> **OC-07 · đề xuất 22/12/2026**. [Yêu cầu thay đổi](../process/records.md#cr-oc07-web-20261222) đưa website một cơ sở, sáu vị trí gồm hướng dẫn, các quyền hẹp, quy trình và báo cáo vào [v0.4 để review](oc07-web-review.md). Những điều khoản một máy, ba vai trò, giới hạn, thuật toán và báo cáo bên dưới vẫn là mốc OC-01–06. Chưa thay hiệu lực bằng dự thảo web. Không mang quyền cũ hoặc kết quả nghiệm thu sang OC-07. Với Điều phối web, xem [điều kiện mới của OC-07](oc07-dispatch-review.md) và [cấu hình cặp theo loại chính](configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính).

[Quyết định 18/12/2026 · ba vai trò](../process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn. Chỉ Owner/Admin chỉnh tham số và ưu tiên thuật toán. Cả ba chọn chế độ, điều phối hàng chờ, đổi trạng thái đi làm, xác nhận vượt và dùng báo cáo theo phạm vi đã triển khai.

| Thuộc tính | Giá trị |
| --- | --- |
| **Mã tài liệu / Phiên bản** | `MVP-SCOPE-BASELINE-001` / `v1.11` (17/12/2026, vận hành tại quầy và điều phối theo cấu hình) |
| **Ngày khóa phạm vi** | `27/11/2026` (`Asia/Ho_Chi_Minh`) |
| **Căn cứ quyết định** | `DEC-PRODUCT-022..050`, `DEC-TECH-001..003` và các quyết định 90A–107A và 108B tại [Hồ sơ quyết định](../process/records.md) |
| **Báo cáo kiểm toán gốc** | [Bộ 12 báo cáo Production Readiness Audit](../_archive/audits/production-readiness/01-executive-summary.md) |
| **Trạng thái** | Nội dung nghiệp vụ trình bày trong BUSINESS-REVIEW-001 v1.0 đã được chủ dự án chốt theo [BUSINESS-CONFIRM-20261202](../process/records.md#business-confirm-20261202). HLD/LLD, ADR kỹ thuật mới và readiness bước 3–4 chờ review kiến trúc E:/travel-agent theo stack ClinicFlow; G3 In Review, G4 On Hold. Implementation và thực thi AC/NFR vẫn Not Run. |

---

Đọc tổng thể hành trình, dữ liệu và màn hình cần thiết kế tại [Hướng dẫn review nghiệp vụ](business-review-guide.md). Chủ dự án đã chốt BUSINESS-REVIEW-001 v1.0 và BIZ-REV-01..13 theo [BUSINESS-CONFIRM-20261202](../process/records.md#business-confirm-20261202), ngày 02/12/2026. Đây là xác nhận nội dung nghiệp vụ hiện hành, không thay rule hoặc phê duyệt kiến trúc/NFR và triển khai.

## 1. Các Quyết Định Nghiệp Vụ & Vận Hành Hiện Hành

1. **Nguồn lực cấu hình động 100% (`DEC-PRODUCT-022`):**
   - Số lượng Giường điều trị ($N$), Bàn khám ban đầu ($E$), Máy điện châm ($M$) và Nhân sự ($K$) hoàn toàn cấu hình động trên UI Quản trị, không giới hạn cứng trong code hay thuật toán.
   - Dữ liệu khởi tạo ban đầu (`seed`): **9 giường điều trị (`G01..G09`) + 1 bàn khám ban đầu (`EXAM-01`)**. Khi phòng khám mở rộng thêm giường/máy/nhân viên chỉ cần thêm bản ghi trên UI.
2. **Cơ chế gắn Máy điện châm – Giường kết hợp (`DEC-PRODUCT-023`):**
   - Ưu tiên máy gắn tại trạm (`FIXED_TO_STATION`), có thể điều máy lưu động (`PORTABLE_POOL`) tương thích. Đổi máy đang dùng cần xác nhận thực tế và lưu lịch sử.
   - Bảng `station_device_assignments` lưu toàn bộ lịch sử gắn/tháo/thay máy; ngưng dùng/bảo trì không xóa dữ liệu lịch sử.
3. **Định mức 3 Thủ thuật cốt lõi & Bước Rút kim `Closeout` (`DEC-PRODUCT-024`):**
   - Thời lượng khởi tạo theo `procedure_versions` là giả định để lập lịch, có thể điều chỉnh bằng phiên bản được duyệt sau khi đo thực tế. Giữ nguyên lịch sử của phiên bản đã dùng.
     - **Điện châm:** `5 phút` đặt kim (`SETUP_DIRECT`) $\rightarrow$ `20 phút` máy chạy (`MACHINE_RUN`) $\rightarrow$ **`2 phút` tắt máy & rút kim (`CLOSEOUT` — thao tác nhân viên trực tiếp)**. Bước `CLOSEOUT` ưu tiên nhân viên đã đặt kim, nhưng cho phép nhân viên đủ chứng chỉ khác rút thay nếu người chính đang bận thao tác dài.
     - **Cứu:** `15 phút` thao tác trực tiếp (`DIRECT`).
     - **Xoa bóp:** `20 phút` thao tác trực tiếp (`DIRECT`).
4. **Giám sát máy chạy & Quy tắc kết hợp Scenario A / B (`DEC-PRODUCT-025`, `DEC-PRODUCT-026`):**
   - Mỗi giường đang chạy máy cần một người giám sát. `OWNER/ADMIN` đặt trần `max_concurrent_monitored_beds` riêng từng nhân viên. Chưa có trần được duyệt thì không giao giám sát mới. Có thể nhận việc trực tiếp khác nếu đủ điều kiện và vẫn bảo đảm giám sát, lịch rút kim và thời gian đệm.
   - **Mặc định tuần tự (Scenario A)**. Chỉ ghép song song các bước thuộc cặp đã duyệt trong chính sách, gói và chỉ định, đủ đệm và có xác nhận của OWNER/ADMIN theo ca. Cứu trong lúc máy chạy là trường hợp mẫu của Scenario B.
5. **Phạm vi vật lý của khoảng đệm `1 phút` và `2 phút` (`DEC-PRODUCT-027`):**
   - **Giường và người thực sự dọn** cùng bận trong khoảng cấu hình, mặc định chuyển thủ thuật 1 phút hoặc vệ sinh cuối phiên tối thiểu 2 phút. Nhân viên vừa thực hiện mặc định dọn, có ngoại lệ theo 94A. Tính từ lúc thực sự dọn. Không cộng riêng lượt dọn, cũng không cộng cả 1 và 2 ở cuối phiên. Giường đã dùng chỉ có thể về `READY` khi đủ thời gian, đã xác nhận vệ sinh và đủ điều kiện hoạt động.
   - **Nhân viên (`STAFF_DIRECT`)** mặc định cần 1 phút chuyển việc trực tiếp. Nếu cùng khoảng dọn, lấy hợp thời gian bận, không cộng chồng. `CLOSEOUT` vẫn là công việc trực tiếp trước khi dọn.
   - **Máy lưu động.** Giữ cả máy và người chuyển trong cùng khoảng cấu hình, mặc định 1 phút khi chuyển sang giường khác. Không cộng lần thứ hai ở đích. Chỉ chuyển máy không tính là người điều trị.
6. **Liệu trình, Khám ban đầu 5 phút & 7 Gói dịch vụ (`DEC-PRODUCT-028`, `DEC-PRODUCT-030`):**
   - Mỗi bệnh nhân có tối đa một liệu trình mở và một lượt hoạt động. Buổi đầu cần khám ở bàn riêng (mặc định 5 phút) hoặc y lệnh ngoài đã xác minh. Tái khám không bắt khám đầu lại khi còn đủ căn cứ, vẫn phải kiểm chỉ định và các giới hạn trước khi xếp.
   - Người khám cấu hình qua cờ năng lực `can_examine` dùng chung bộ khóa lịch `STAFF_DIRECT` (hỗ trợ cả Bác sĩ chuyên trách bàn khám lẫn Bác sĩ kiêm nhiệm điều trị tại giường không trùng lịch).
   - **Thứ tự thủ thuật** mặc định `FIXED` theo chỉ định. Chỉ xét `FLEXIBLE` khi y lệnh cho phép rõ ràng, trong giới hạn gói và chính sách. Điều phối được thu hẹp phạm vi. Cho đảo thứ tự không đồng nghĩa cho làm đồng thời.
7. **Kỹ năng nhân sự, Ưu tiên nhân viên cũ & Vận hành theo ca (`DEC-PRODUCT-029`, `DEC-PRODUCT-031`, `DEC-PRODUCT-032`):**
   - Ma trận kỹ năng động theo từng nhân viên – từng thủ thuật (`employee_qualifications`); cho phép chuyển giao bước (`Step Handoff`) khi khác chuyên môn hoặc kẹt lịch.
   - **Đi làm / Nghỉ (`DEC-PRODUCT-036`):** Admin/Owner/Leader có công tắc từng nhân viên: `Đi làm = ON_DUTY`, `Nghỉ = OFF_DUTY`, thêm `Tạm nghỉ = ON_BREAK`. Chỉ người `ACTIVE`, `ON_DUTY`, không chờ nghỉ/bàn giao mới nhận việc mới. Yêu cầu nghỉ chặn nhận mới ngay; việc đang làm/giám sát được giữ đến khi hoàn tất hoặc bàn giao hợp lệ rồi mới xác nhận nghỉ. Lưu người thay đổi, thời điểm, lý do; đồng bộ Dashboard; độc lập tài khoản đăng nhập.
   - **Trống lịch trước, ưu tiên người cũ sau (`DEC-PRODUCT-037`):** Lọc nhân viên đang đi làm, đủ kỹ năng, trống lịch đủ thời lượng và đệm cho các bước dự kiến nhận, tải giám sát còn chỗ trước. Xét đồng thời các giường, không làm chậm người trước. So số lượt kịp và thời gian chờ. Giữa các lịch tương đương, 100A cho chọn cân bằng tải trước lịch sử. Mặc định ưu tiên người đã từng phục vụ thực tế bệnh nhân; tiếp theo ưu tiên primary của buổi `COMPLETED` gần nhất theo DEC-PRODUCT-002, rồi giữ cùng nhân viên trong buổi. Người từng phục vụ ở buổi xa hơn vẫn được ưu tiên hơn người chưa từng phục vụ nếu primary gần nhất bận. Không giữ bệnh nhân chờ người cũ đang bận khi có người đủ điều kiện đang rảnh. Chờ thủ công là thao tác riêng có lý do và mốc xét lại trong ca của Leader.
   - **Vận hành theo ca (`DEC-PRODUCT-041` thay phần giờ nhận của 031):** người có quyền mở thủ công từng ca. Nhận mới ngừng trước hết ca 20 phút: sáng 11:10 nếu hết 11:30; chiều 16:40 nếu hết 17:00. OPEN không vượt hạn, PAUSED chặn mới; queue còn lại chỉ xếp kế hoạch kịp cả điều trị/vệ sinh trong ca. Owner/Admin/Leader được gia hạn nhận có lý do và hạn cụ thể không quá giờ kết thúc ca, không tự kéo dài ca. Việc đã bắt đầu tiếp tục an toàn, không tự dừng hoặc nhả nguồn lực theo đồng hồ; duty vẫn độc lập ca/login. Xem [đặc tả giờ nhận và dự báo](shift-intake-and-capacity-forecast.md).
   - **Walk-in Queue 100% ở MVP:** Chỉ xếp giường khi khách đã có mặt tại phòng khám; nếu dừng ngang sau khi bắt đầu điều trị thì bắt buộc chuyển giường sang `CLEANING` và cho chọn nhanh *"Tính hoàn tất 1 buổi"* hoặc *"Bảo lưu buổi"*.
   - **Chờ giường** xét người có mặt, sẵn sàng, chờ lâu nhất có thể phục vụ trước. Xem quy tắc vượt lượt, tạm vắng và sự cố tại mục 5.
8. **Sử dụng trên một máy Windows tại quầy** theo [ADR-0012](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0012-windows-standalone.md), điều chỉnh kênh sử dụng của 033–035.
   - **Màn hình trung tâm có 100% chức năng theo quyền:** tiếp nhận/khám, Dashboard, Đi làm/Nghỉ, Auto/Recommend và tiến độ/vệ sinh mọi trạm. [Ma trận quyền](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) phân biệt quyền quản lý với việc ghi nhận quyết định chuyên môn tại quầy. Không cần điện thoại nhân viên.
   - **Chỉ dùng màn hình trung tâm.** Bỏ `/my-tasks`, công tắc Mobile, luồng đăng nhập KTV và quyền thao tác cá nhân trên bản Windows. KTV vẫn có hồ sơ, lịch, năng lực, trạng thái đi làm và lịch sử thực hiện. Người đủ quyền xác nhận tại quầy phải chọn đúng người thực hiện. Quyền chuyên môn vẫn kiểm độc lập.
   - Tiếp nhận trực tiếp siêu tốc trên UI ClinicFlow (kèm nạp CSV danh sách khách ban đầu đơn giản nếu cần).

---

## 2. Ranh Giới Kiến Trúc & Danh Sách 6 Gói OpenSpec Của MVP

- **Kiến trúc kỹ thuật (`DEC-TECH-001..003`):** Node.js 24 LTS + Express + strict TypeScript + Zod, React19/Vite8, PostgreSQL18; 3 module nội bộ và **26 bảng vật lý** theo [manifest](../architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc). Dependency `presentation -> application -> domain <- infrastructure`, bootstrap constructor DI. UnitOfWork dùng opaque transaction context và module-scoped ports; GiST tách PLANNED/ACTUAL cộng khóa capacity/freshness. Đóng gói ứng dụng chạy tại một máy Windows theo [thiết kế triển khai](../architecture/05-windows-standalone.md). Mất Internet vẫn tiếp tục vận hành. Khi máy không sử dụng được mới chuyển sang giấy và nhập bù.
- **6 Gói OpenSpec cấu thành toàn bộ phạm vi MVP (`openspec/changes/`):**
  1. `establish-clinicflow-local-foundation` (`OC-01`) — Khung dự án Clean Architecture với [năm tầng tập trung](../architecture/03-backend-lld.md#1-cấu-trúc-và-dependency), Docker PostgreSQL 18 cho phát triển, health và startup, OpenAPI, ESLint và kiểm ranh giới bằng TypeScript, PgUnitOfWork thực tế và kiểm chứng Electron tối thiểu.
  2. `define-core-clinical-resources-and-catalog` (`OC-02`) — Giường, Bàn khám, Máy, Trạm gắn máy, Nhân sự/Kỹ năng/Trạng thái trực, 3 Thủ thuật (`Closeout`), 7 Gói dịch vụ, Chính sách điều phối.
  3. `implement-course-intake-and-initial-exam` (`OC-03`) — Tiếp nhận nhanh, Liệu trình `TreatmentCourse`, Khám ban đầu 5 phút trên bàn khám riêng, Hàng đợi Walk-in & cổng Mở/Ngưng nhận khách.
  4. `introduce-configurable-automatic-dispatch` (`OC-04`) — Động cơ điều phối tất định (`FIXED/FLEXIBLE`, `Continuity`, `Scenario A/B`, trần giám sát), khóa nguyên tử `PgUnitOfWork` + `GiST Exclusion` và bộ mô phỏng công suất.
  5. `build-station-dashboard-and-execution-workflow` (`OC-05`) — Dashboard 3 nhóm thời gian thực (`SSE`), thao tác 1-nhấp tại Bàn điều phối, cảnh báo rút kim, đổi máy hỏng, vắng mặt đột xuất, dừng ngang.
  6. `harden-security-rbac-reporting-and-ops` (`OC-06`) — Auth/Session, Action RBAC ba vai trò tại quầy, `AuditLog` bất biến, 11 Business KPIs (`BKPI-01..11`), logical dump mã hóa + physical base/off-host WAL/PITR, đối chiếu trạng thái trước mở lại và nhập bù sau sự cố.
- **Đã chuyển chính thức sang Phase 2 / Out of Scope:** Đồng bộ/Import đa file phức tạp với phần mềm ngoài (`US-INT-02/03`), Đặt lịch giữ giường từ xa theo giờ hẹn, Đóng gói thanh tra nâng cao (`US-RPT-04/05`), truy cập từ điện thoại hoặc máy khác, đồng bộ hai chiều với đám mây, Microservices, Multi-tenant, EMR/HIS, Kế toán/Thu ngân, AI/CP-SAT phức tạp.

## 3. Bổ Sung Sau Review Ngày 01/12/2026

- **Excel thực hiện hằng ngày (DEC-PRODUCT-038):** xuất .xlsx, một dòng cho một lần thực hiện phương pháp + một nhân viên thực sự phục vụ. Có bệnh nhân/nhân viên, actual ngày giờ, phương pháp và mã bệnh snapshot; cùng method nhiều phase/cùng người gộp dòng, khác người tách dòng. Không lấy actor Leader bấm hộ làm performer. Đây là export vận hành cơ bản được bổ sung, khác gói thanh tra/đối soát nâng cao vẫn Phase 2.
- **CRUD mã bệnh và hồ sơ theo bệnh nhân (DEC-PRODUCT-039):** thêm diagnosis_codes và patient_diagnoses có clinical confirmation/effective time/audit; 26 bảng vật lý cuối cùng (24 từ review + 2 theo yêu cầu mới). Theo 81A, bắt buộc rà soát riêng từng lượt khi đạt ngưỡng đã duyệt (mặc định 42) tính theo lượt hoàn tất liên tiếp cùng mã chính, không tự đảo mã để né kiểm tra bảo hiểm. Chỉ thay đổi chẩn đoán phản ánh tình trạng thật, người chuyên môn xác nhận, giữ lịch sử. Đây là dữ liệu tham chiếu tối thiểu, không mở toàn bộ EMR/HIS; ngưỡng chưa được xác minh là quy định bảo hiểm.
- **Giới hạn thủ thuật (DEC-PRODUCT-040, thay ngưỡng 14 ban đầu):** mỗi patient/method tối đa L lần đã hoàn tất (mặc định 21), lần L+1 bị chặn kèm count/limit/reason. Khi đạt hoặc vượt L, phải hoàn tất thủ thuật khác và đủ ít nhất D × 24 giờ (mặc định D = 7) kể từ lần đổi thực tế đó mới cho quay lại phương pháp ban đầu, bộ đếm mới bắt đầu khi quay lại hợp lệ. Không đổi nhân viên/course/version/tên để reset; không có alternate thực hiện thì chưa có mốc mở lại. UI/API/evaluate/commit/start kiểm cùng guard, có patient lock chống race. Nhiều phase/participant vẫn chỉ một lần method.

[Verification contracts](verification-contracts.md) là nguồn BKPI-01..11, Excel grain, fixture 21/7-day và NFR profiles để review. Ngưỡng mới là yêu cầu dự án, không kết luận bảo hiểm chi trả hoặc thay clinical judgement. Các lựa chọn kiến trúc 12–20 và làm rõ 21–27 được ghi tại [ARCH-REVIEW-Q12-Q27-20261203](../process/records.md#arch-review-q12-q27-20261203); năm ADR nền đã được chấp thuận riêng. Review toàn bộ thiết kế/G3 vẫn tiếp tục, G4 On Hold; runtime AC/NFR vẫn Not Run.

## 4. Giờ nhận và dự báo cuối ca — 03/12/2026

- **DEC-PRODUCT-041:** mở thủ công từng ca, cutoff mặc định end−20 phút; gia hạn theo quyền/lý do/hạn; kế hoạch mới phải kịp điều trị, đệm và vệ sinh trước hết ca. Người chưa kịp được điều phối xác minh và đóng lượt chờ có lý do để hẹn lại, không tự cộng buổi. Không chặn xử lý an toàn phiên đã bắt đầu.
- **DEC-PRODUCT-042:** Dashboard tách đang chờ, có phương án kịp ca, chưa có phương án kịp và có thể nhận mới thêm. Điều phối chọn gói/cơ cấu gói và tỷ lệ cần khám đầu; hiển thị giả định, thời điểm, độ mới và phần thiếu dữ liệu. Dự báo bằng 0 trước cutoff chỉ cảnh báo; không tự ngừng nhận. Không tạo reservation hoặc thay y lệnh thật từ dự báo.

Chi tiết nguồn dữ liệu, ví dụ và kiểm tra biên ở [SHIFT-CAPACITY-001](shift-intake-and-capacity-forecast.md). Hành vi được chốt qua câu 21–26; chi tiết thuật toán/hiệu năng vẫn cần review và đo khi triển khai.

## 5. Điều phối và sự cố ngày 16/12/2026

| Quyết định | Quy tắc có hiệu lực |
|---|---|
| DEC-PRODUCT-043 · 35A | Giữ Điện châm 5 + 20 + 2, Cứu 15, Xoa bóp 20 phút làm cấu hình ban đầu. Đo thực tế trước khi hiệu chỉnh. |
| DEC-PRODUCT-044 · 36B | Owner/Admin ghi quyết định chuyên môn về trần giám sát riêng từng người. Số 3 trong ví dụ chỉ áp dụng cho nhân viên đã được duyệt mức 3. |
| DEC-PRODUCT-045 · 37C | Ưu tiên thứ tự vào hàng chờ giường trong số người đủ điều kiện. Chỉ vượt nếu người trước chưa thể được phục vụ tại cơ hội đó hoặc có ngoại lệ được xác nhận, có lý do và lưu vết. Tăng số lượt hoàn thành chỉ là tiêu chí phụ. |
| DEC-PRODUCT-046 · 38C | Mặc định báo Leader ngay khi bị vượt từ 2 lượt hoặc chờ từ 30 phút, tùy mốc nào đến trước. Hiển thị lý do để rà soát, không tự ép gán. |
| DEC-PRODUCT-047 · 39A | Leader xác nhận khách tạm vắng trước khi dùng giường, trả tài nguyên chưa dùng, giữ lượt và mốc chờ ban đầu. Khi có mặt trong cùng ca lại thì xét lại theo điều kiện hiện tại. Không chiếm lại giường đã giao. |
| DEC-PRODUCT-048 · 40A | Theo mặc định, nhân viên vừa phục vụ dọn trong đệm 1 phút giữa thủ thuật hoặc tối thiểu 2 phút giữa khách. Giữ cả giường và người, chỉ tính khoảng đó một lần. |
| DEC-PRODUCT-049 · 41A | Thiếu quyền đảo rõ ràng trên chỉ định thì giữ nguyên thứ tự. Phê duyệt Scenario B là điều kiện độc lập. |
| DEC-PRODUCT-050 · 42A | Nếu không có máy thay phù hợp, giường không dùng được hoặc mất người giám sát, báo ngay Leader và phụ trách chuyên môn. Giữ dấu vết và phần đang chiếm thực tế. Chỉ đổi giường vì sự cố sau xác nhận chuyên môn, kiểm đủ nguồn lực và ghi nhận bàn giao thực tế. Giường đã dùng phải dọn. Nếu chưa xử lý được thì tiếp tục cảnh báo và ghi nhận quyết định xử lý hoặc gián đoạn theo thẩm quyền. |

Xem [bảng quy tắc, ví dụ và việc cần xác minh tại phòng khám](business-rules.md) và [hồ sơ quyết định](../process/records.md#business-review-q35-q42-20261216). Các mục này cập nhật phần tương ứng của 023–030 và 042. Các quy tắc khác giữ nguyên.

## 6. Bản cài Windows một máy ngày 16/12/2026

Áp dụng [quyết định triển khai](../process/records.md#local-windows-20261216) thay phần Mobile của DEC-PRODUCT-035 và đích VPS. Electron mở React, Node.js và Express chạy nội bộ, PostgreSQL 18 cục bộ làm nguồn dữ liệu duy nhất. Máy khác không truy cập được. Phân quyền, lịch sử, nghiệp vụ điều phối và cách tính Excel giữ nguyên.

Mỗi 00:00 giờ Việt Nam tạo bản sao trên ổ đĩa máy, duy trì ít nhất hai phiên bản thành công, tự gửi bản mã hóa lên một đích Cloudinary qua API. Mất Internet vẫn làm việc và sao lưu tại máy. Cảnh báo tại máy là chính, email tùy chọn khi có mạng. Xem [cài đặt và phục hồi](../architecture/05-windows-standalone.md).

[Các câu 34C và 43–54](../process/records.md#arch-review-q34c-q43-q54-20261216) bổ sung các điều kiện bàn giao sau.

- Chỉ hỗ trợ Windows 11 x64. Đăng nhập Windows chung tự mở trang đăng nhập riêng của ClinicFlow. Không tự mở ca. Khi đang điều trị, X thu nhỏ và tiếp tục nhắc. Mở lại giữ phiên hợp lệ trong giới hạn 30 phút không hoạt động và 10 giờ tuyệt đối. Thoát hẳn phải xác nhận.
- Owner tự đặt mật khẩu khi bàn giao và giữ mã khôi phục dùng một lần, riêng với khóa giải mã bản sao. Admin không cấp lại mật khẩu Owner.
- Phòng khám sở hữu và thanh toán Cloudinary. Kỹ thuật giao gói cập nhật thủ công ngoài giờ và dùng công cụ phục hồi riêng khi thay máy. Owner trực tiếp mở khóa. Chốt ngưỡng hiệu năng sau khi đo trên máy thật.
- **Câu 52 đã chốt**. Không thêm công tắc. Trong ca hợp lệ khi ứng dụng còn chạy, Auto đã bật cho phép hệ thống gán khách chờ kể cả khi người trực đăng xuất hoặc hết phiên. Gợi ý luôn chờ duyệt. Mọi bước điều trị vẫn cần xác nhận theo quyền.
- **[60A–65A](../process/records.md#arch-review-q60-q66-20261216)**. Trạng thái khởi động tách khỏi health. Chờ PostgreSQL tối đa 30 giây tự động, tối đa 3 giây mỗi lần, sau đó thử lại thủ công. Đối chiếu định danh trong cấu hình máy và bộ dữ liệu trước khi ghi. Khởi tạo Owner một lần trong phiên bàn giao được phép. Lỗi dữ liệu không mở lại thiết lập.
- **66B**. Sau mất điện hoặc ứng dụng dừng bất thường, giữ dữ liệu, chế độ và ca đã ghi. Tạm dừng Auto gán mới đến khi người trực có quyền xác nhận, sau đó xét lại điều kiện thực tế. Không tự mở ca hoặc dừng điều trị. Phục hồi backup vẫn cần đối chiếu riêng.
- **[67A–69A](../process/records.md#arch-review-q67-q74-20261216)**. Chỉ Owner, Admin và Leader có quyền đổi chế độ được xác nhận tiếp tục Auto sau sự cố. Phụ trách chuyên môn duyệt các kỳ kỹ năng không chồng nhau theo nhân viên và thủ thuật. Tách làm trực tiếp, thiết lập, giám sát và kết thúc. Từng bước phải đủ kỹ năng suốt thời gian thực hiện, trần giám sát và lịch trống vẫn kiểm riêng trước ưu tiên người cũ.
- **70A–72A**. Lưu từng phiên bản gói và mã bệnh. Bản nháp không thay bản đang dùng. Đổi tên giữ mã logic, lịch sử và bộ đếm. Ngừng thủ thuật thì giữ phần liên quan chưa bắt đầu để chuyên môn xử lý. Sửa chỉ định chỉ duyệt lại phần bị ảnh hưởng và các phụ thuộc. Khi không rõ phạm vi, duyệt lại toàn bộ. Không tự thay thủ thuật, ngắt điều trị hoặc nhả giường.
- **73A–74A**. Chốt pg và SQL tham số hóa qua Repository cùng PgUnitOfWork, migration bằng SQL. [Ngoại lệ thử nghiệm OC-07](../process/current.md#oc07-catalog) giới hạn Drizzle ở ba danh mục. Ứng dụng đối chiếu cặp thủ thuật và phiên bản, PostgreSQL bảo vệ thêm bằng khóa ngoại ghép tại bước điều trị.
- **[75A–77A](../process/records.md#arch-review-q75-q82-20261216)**. Hoãn do không kịp ca thì xác minh, đóng lượt chờ có lý do, không tăng buổi. Lượt mới khi thực sự trở lại ca khác bắt đầu vị trí chờ mới và giữ liên kết cũ. Chỉ một liệu trình đang chờ khám hoặc điều trị. Ghi tiếp xúc giường sớm hoặc cùng lúc bắt đầu, chưa rõ phải xác minh. Đã nằm thì luôn cần dọn trước khi dùng lại. Rời trước khi thực hiện thì bảo lưu, không cộng buổi.
- **78A–79A**. Chờ xác minh y lệnh ngoài không giữ bàn hoặc giường. Đủ căn cứ bỏ qua khám, thiếu thì chuyển khám đầu. Khi đã khám xong mà thiếu gói hoặc tổng số buổi, lưu kết quả, trả bàn và người sau đệm, chờ chuyên môn bổ sung. Chưa đủ điều kiện không xếp giường.
- **80A–82A**. Kiểm cả chỉ định trước khi xếp, không tự cắt phần vượt giới hạn. Rà soát từng lượt trên ngưỡng đã duyệt. Cho xác minh hồ sơ cũ có mã hoặc người xác nhận đã ngừng ngay khi nhập. Tách căn cứ gốc, người xác minh hiện tại và người duyệt ghi. Không kích hoạt lại danh mục.
- **[83A–86A](../process/records.md#arch-review-q83-q89-20261216)**. Xét các giường đồng thời trước ưu tiên người cũ, giữ mốc sớm nhất của người chờ trước. Khi nhân viên nghỉ đột xuất, Auto chỉ tự thay với lượt do Auto gán, đã xác minh chưa dùng giường và giữ nguyên khách, giường, chỉ định, giờ bắt đầu. Báo người trực và lưu lý do. Leader hẹn xét lại có lý do trong ca, không giữ tài nguyên hay tự duyệt vượt. Giữ cả người thực sự chuyển và máy trong cùng khoảng, mẫu một phút.
- **87B**. Buổi lịch sử nhiều nhân viên phải đối chiếu đúng người phụ trách chính trước khi ghi cả nhóm bệnh nhân. Không xác định được thì giữ lỗi nhóm đó, giữ quyền nhập các nhóm khác.
- **88A+B và 89A**. Khi hết thời gian, chỉ dùng phương án đã kiểm đủ điều kiện và thứ tự. Áp dụng theo chế độ hiện hành. Auto kiểm lại trước khi chốt, Gợi ý chờ duyệt. Khi thiếu chỉ định của một phần hàng chờ, vẫn hiện dự báo có điều kiện trên phần đủ dữ kiện và nêu số chưa tính. Không coi đó là công suất chắc chắn.
- **54B và [55A–59A](../process/records.md#arch-review-q55-q59-20261216)**. [Nhập lịch sử Excel](business-review-guide.md#nhập-lịch-sử-khi-chuyển-sang-clinicflow) là tùy chọn. Không có dữ liệu cũ thì dùng mới ngay, có thể bổ sung sau. Khi có dữ liệu, kiểm toàn bộ lịch sử đối chiếu được của mọi bệnh nhân. Cả ba chuẩn bị, xem trước và xác nhận nhóm hợp lệ. Giữ danh sách lỗi để sửa, không ghi dở từng người và không nhân đôi số buổi hay lần thực hiện. Giữ quyền chuyên môn riêng. Không dùng tùy chọn này để xóa lịch sử hoặc bỏ qua phục hồi sau sự cố.

## 7. Vận hành và cấu hình ngày 17/12/2026

- **[90A–92A](../process/records.md#arch-review-q90-q96-20261217).** Giờ thực hiện khác giờ nhập. Ghi muộn cần lý do và kiểm lịch. Khi tạm dừng máy chỉ tiếp tục sau xác nhận chuyên môn. Ghi nhận từng đoạn bàn giao trong bước, giữ một lần thực hiện.
- **93A–96A.** Tính từ lúc bắt đầu dọn, gộp thao tác khi dọn ngay. Leader chỉ định người dọn thay khi có ngoại lệ. Owner/Admin/Leader đính chính giờ hoặc người sau chốt có căn cứ và giữ bản cũ. Quá hạn nhắc ngay rồi gộp theo chu kỳ, mặc định hai phút đến khi đã thấy hoặc xử lý.
- **[97A–99A](../process/records.md#arch-review-q97-q102-20261217).** Gói gợi ý tổng buổi, chuyên môn chốt riêng. Lượt dự kiến vượt cần cảnh báo và xác nhận có lý do từng lần, lưu số thực kể cả 11/10. Giữ chỉ định đã duyệt, kiểm điều kiện hiện hành cho phần chưa làm.
- **100A–102A.** Chọn ưu tiên lịch sử hoặc cân bằng tải khi lịch ngang nhau. Giá trị 21, 7 và 42 là mức khởi tạo, được thay đổi cả hai chiều theo bản duyệt chuyên môn. Ngừng nguồn lực sẽ chặn giao mới ngay, giữ việc thật và tính lại phần chưa chạy. [Hợp đồng cấu hình](configurable-dispatch.md) quy định phạm vi thay đổi ngay tại quầy.
- **[103A–107A, 108B](../process/records.md#arch-review-q103-q108-20261217).** Owner/Admin/Leader xác nhận riêng từng lượt dự kiến vượt có lý do. Chỉ Owner/Admin có thể đổi tiêu chí phụ ngay trong ca, lưu người đổi và phiên bản. Người trực ghi nhận kết thúc theo xác nhận chuyên môn khi đợt đã xong và không còn việc mở. Giữ nguyên số thực, lịch sử và quyền chuyên môn riêng.
- **Báo cáo và bản sao.** Danh sách vượt thực tế lọc riêng, một dòng mỗi liệu trình. Giữ nguyên Excel ngày. Đính chính ảnh hưởng báo cáo đã xuất thì giữ nhắc từng ngày, kể cả ngày cũ và mới, tới khi lưu trọn bản mới nhất. Cảnh báo tại máy khi dung lượng trống dưới ngưỡng GB cấu hình hoặc thiếu chỗ cho bản kế. Không dự báo số ngày hay tự xóa bản tốt.
