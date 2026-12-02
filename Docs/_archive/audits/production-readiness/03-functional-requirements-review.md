# 03. Functional Requirements Review — Kiểm Toán Yêu Cầu Chức Năng (FR-01 → FR-08)

> [!IMPORTANT]
> **Nguyên tắc đối chiếu thực tế:** Toàn bộ 8 phân hệ chức năng dưới đây hiện có **mức triển khai mã nguồn Production = `0%`** (`src/` chưa tồn tại). Bản `Docs/ClinicFlow_Demo_v2.html` chỉ là giao diện mẫu chạy trên `localStorage` để minh họa luồng màn hình, không được tính là chức năng đã hoàn thành.

---

## Tổng Quan Mức Độ Đáp Ứng Yêu Cầu Chức Năng

| Mã module | Tên phân hệ | Mức độ đặc tả OpenSpec / `Docs/` | Khớp yêu cầu gốc? | Lỗ hổng nghiệp vụ lớn nhất | Mức ưu tiên xử lý |
|---|---|---|---|---|---|
| **FR-01** | Tiếp nhận bệnh nhân | Khá chi tiết về tham chiếu & chống trùng (`US-INT-01..06`, `DSP-02`) | **Một phần (65%)** | Thiếu quản lý **Liệu trình (`TreatmentCourse`) + số buổi**, thiếu hàng đợi **Bàn khám đầu 5 phút** tường minh, chưa chốt mẫu Excel thực tế. | **P0** |
| **FR-02** | Quản lý giường | Có quy tắc giữ chỗ & drain (`US-RES-02/03`, `DSP-01`) | **Khá tốt (80%)** | Tách trạng thái danh mục và trạng thái điều trị ở mức khái niệm nhưng chưa chốt máy trạng thái chuẩn hóa duy nhất xuyên suốt các tài liệu. | **P1** |
| **FR-03** | Quản lý máy | Có khả dụng & bảo trì (`US-RES-02`, `BR-10/11`) | **Một phần (60%)** | **Thiếu nghiệp vụ gắn/tháo máy khỏi trạm/giường** và bảo toàn lịch sử luân chuyển thiết bị giữa các trạm. | **P1** |
| **FR-04** | Quản lý nhân viên | Tốt về kỹ năng, ca, nghỉ/vắng (`US-RES-01`, `DSP-08`) | **Tốt (85%)** | Thiếu luồng **đổi ca / bàn giao ca khi đang có phiên điều trị dở dang** và chưa tách vai trò Bác sĩ khám ban đầu. | **P1** |
| **FR-05** | Điều phối và lập lịch | Rất sâu về ràng buộc & bất biến (`DSP-01..09`, `BR-06..26`) | **Một phần (70%)** | Thiếu thời lượng **tháo kim (`Closeout`)**, tràn ca sáng đè ca chiều, chưa gắn `Continuity` vào hàm mục tiêu tự động, chưa chốt thuật toán cụ thể (`Proposed`). | **P0** |
| **FR-06** | Dashboard vận hành | Mô tả bảng trực ban nhân viên (`US-SCH-05`, `operational-workflows.md`) | **Lệch bố cục (55%)** | Tài liệu đặc tả bảng theo dòng nhân viên + ẩn tên BN, trong khi khách hàng yêu cầu **Dashboard 3 nhóm thẻ trạm (`Đang điều trị / Sẵn sàng / Đang vệ sinh`)** hiện đủ Giường–Máy–NV–BN. | **P1** |
| **FR-07** | Phân quyền (RBAC) | Rất chặt chẽ về nguyên tắc tách quyền & kiêm nhiệm (`US-IAM-01..03`, `BR-04/19`) | **Tốt về đặc tả (85%)** | Chưa chốt quyền của `Examiner` (người khám đầu), quyền `System Actor` khi auto-dispatch, và cơ chế xác thực phiên trên thiết bị dùng chung tại phòng điều trị. | **P0** |
| **FR-08** | Báo cáo & dự báo công suất | Có 3 báo cáo cơ bản + spec mô phỏng (`US-RPT-01..03`, `SIM-01..05`) | **Một phần (65%)** | Thiếu đối chiếu kịch bản **9 vs 10 giường**, **5 nhân viên**, **7 gói dịch vụ**, chỉ số năng suất biên `+1 NV` và lượt khách bị từ chối do quá tải. | **P1** |

---

## Đánh Giá Chi Tiết Từng Module

### FR-01. Tiếp Nhận Bệnh Nhân (Patient Intake & Queue)
- **Bằng chứng tài liệu:** `Docs/requirements/product-backlog.md` (`US-INT-01..06`), `Docs/requirements/operational-workflows.md` (mục 1), `openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md` (`DSP-02`).
- **Điểm đã đặc tả tốt:**
  - Phân biệt rõ định danh nội bộ (`PatientRefId`) với mã hồ sơ nguồn (`SourceNamespace + SourcePatientCode`), giữ nguyên số `0` ở đầu mã (`AC-INT-03C`) và không tự gộp hai bệnh nhân trùng họ tên (`BR-12`, `BR-29`).
  - Ghi nhận giờ có mặt thực tế (`ArrivedAt`) tách khỏi giờ sẵn sàng vào giường (`ReadyAt`) và không cho phép bệnh nhân chỉ mới đặt hẹn (`chưa có mặt`) chiếm giường điều trị (`DSP-02-S2`).
  - Chặn lập lịch khi chỉ định chưa được xác minh hợp lệ (`BR-01`, `AC-INT-01B`).
- **Khoảng trống & mâu thuẫn cần bổ sung (Gaps):**
  1. **Thiếu quản lý Liệu trình (`TreatmentCourse`) và đếm số buổi:** Khi bệnh nhân đến, lễ tân cần biết ngay đây là **Buổi 1/10 của liệu trình mới** (bắt buộc đẩy vào hàng đợi **Bàn khám ban đầu 5 phút**) hay **Buổi 4/10 của liệu trình đang mở** (đã có chỉ định gói thủ thuật từ buổi 1, vào thẳng **Hàng đợi điều trị** mà không phải khám lại trừ khi có yêu cầu đổi chỉ định). Hiện tại `data-and-state-contracts.md` hoàn toàn thiếu bảng/trạng thái này.
  2. **Thiếu quản lý Hàng đợi 2 tầng (`ExamQueue` -> `TreatmentQueue`) và trạng thái rời hàng đợi:** Chưa có thao tác ghi nhận bệnh nhân *Hủy chờ / Bỏ về do chờ lâu / Hẹn lại buổi sau* để tính KPI `BKPI-09`.
  3. **Quá tải phạm vi ở kênh Import Excel (`US-INT-02/03`):** Trong khi khách hàng chưa cung cấp được file mẫu từ phần mềm cũ (`2026-11-13-dispatch-interview-source.txt` câu 3.1), việc xây bộ parser Excel đa nhóm ngay trong tuần đầu MVP dễ gây chậm tiến độ. Nên ưu tiên **Tiếp nhận nhanh trên giao diện (chọn gói 1 chạm + dán mã hồ sơ)** ở MVP và mở Import CSV/Excel chuẩn hóa khi có mẫu thật.

---

### FR-02. Quản Lý Giường (Bed Management & State Machine)
- **Bằng chứng tài liệu:** `US-RES-02`, `US-RES-03`, `BR-10`, `BR-11`, `BR-26`, `DSP-01`, `Docs/requirements/business-rules-and-model.md` (dòng 130), `Docs/requirements/data-and-state-contracts.md` (dòng 28, 73).
- **Đánh giá các tiêu chí bắt buộc:**
  - CRUD giường, mã giường duy nhất, gắn phòng/khu vực, ngừng sử dụng an toàn (`drain` — ngừng nhận bệnh nhân mới nhưng giữ nguyên ca đang nằm trên giường theo `DSP-01-S2`) và bảo toàn lịch sử điều trị: **Đã có quy tắc đầy đủ trong đặc tả.**
- **Kiểm tra Máy trạng thái (State Machine) của Giường:**
  - Tài liệu hiện tại đang trộn lẫn **trạng thái vận hành danh mục (Inventory lifecycle)** và **trạng thái phiên điều trị tức thời (Operational occupancy)** trong một dòng mô tả (`AVAILABLE / RESERVED / OCCUPIED / CLEANING / UNAVAILABLE` tại `business-rules-and-model.md` dòng 130; còn Demo HTML dùng `free / busy / cleaning / maint`).
  - **Đề xuất chuẩn hóa tách 2 chiều trạng thái rõ ràng cho Giường để kiểm thử chặt chẽ:**
    1. **Trạng thái cấu hình tài sản (`AdministrativeStatus`):** `ACTIVE` (Đang khai thác) | `DRAINING` (Ngừng nhận ca mới, chờ xong ca hiện tại để bảo trì/ngừng dùng) | `MAINTENANCE` (Đang bảo trì/khóa trạm) | `RETIRED` (Ngừng sử dụng vĩnh viễn — giữ nguyên khóa ngoại lịch sử).
    2. **Trạng thái vận hành trực ban (`OperationalStatus` khi giường `ACTIVE`/`DRAINING`):**

```mermaid
stateDiagram-v2
    [*] --> READY
    READY --> RESERVED : "Được giữ chỗ cho phiên sắp bắt đầu (Optional short hold)"
    RESERVED --> READY : "Hủy phiên trước khi bệnh nhân lên giường"
    READY --> IN_TREATMENT : "Xác nhận bắt đầu điều trị (Start Session)"
    RESERVED --> IN_TREATMENT : "Bệnh nhân lên giường & bắt đầu thủ thuật"
    IN_TREATMENT --> CLEANING : "Xác nhận kết thúc toàn bộ thủ thuật & rút kim (Closeout Done)"
    CLEANING --> READY : "Xác nhận đã vệ sinh xong VÀ hết Buffer đổi người (2 phút)"
    READY --> MAINTENANCE : "Khóa giường / Báo hỏng (chặn phân bổ mới)"
    IN_TREATMENT --> DRAINING : "Yêu cầu bảo trì khi đang có bệnh nhân"
    DRAINING --> MAINTENANCE : "Hoàn tất điều trị & rời giường -> khóa bảo trì"
    MAINTENANCE --> READY : "Mở khóa sau bảo trì & xác nhận sạch"
    READY --> RETIRED : "Ngừng sử dụng an toàn (kiểm tra không còn lịch tương lai)"
    MAINTENANCE --> RETIRED : "Thanh lý / Ngừng sử dụng vĩnh viễn"
```

- **Đánh giá ngoại lệ chuyển trạng thái:**
  - `IN_TREATMENT -> CLEANING` **tuyệt đối không tự động kích hoạt khi đồng hồ đếm ngược về 0** (`BR-26`, `AC-EXE-02A`).
  - Nếu giường được bấm ngừng sử dụng/bảo trì trong khi có lịch hẹn tương lai chưa chạy, hệ thống phải liệt kê danh sách phiên bị ảnh hưởng và kích hoạt tái điều phối (`AC-RES-02B`, Edge Case #16).

---

### FR-03. Quản Lý Máy Điện Châm (Machine Management & Station Attachment)
- **Bằng chứng tài liệu:** `US-RES-02`, `BR-10`, `BR-11`, `data-and-state-contracts.md` (dòng 28), `ClinicFlow_Demo_v2.html` (dòng 155, 669).
- **Khoảng trống quan trọng phát hiện khi kiểm toán (P1 Gap):**
  - Khách hàng yêu cầu rõ tại `FR-03` và `3.2`:
    - *"Gắn hoặc tháo máy khỏi trạm"*,
    - *"Bảo trì hoặc thay máy"*,
    - *"Bảo toàn lịch sử thay đổi thiết bị"*,
    - *"Một trạm chỉ khả dụng khi có giường, thiết bị phù hợp, nhân sự được phân công và điều kiện vận hành hợp lệ"*.
  - Trong `data-and-state-contracts.md` và `cutoff-comparison.mjs`, máy (`Device`) đang được mô hình hóa như **một bể tài nguyên trôi nổi hoàn toàn độc lập với giường** (bất kỳ máy `M01..M09` nào rảnh cũng có thể gán tức thời cho bất kỳ giường `B01..B09` nào ở bất kỳ phòng nào).
  - Trong thực tế phòng khám châm cứu, máy điện châm thường được **đặt cố định tại đầu giường/kệ giữa 2 giường (Trạm)**, và chỉ khi máy hỏng mới tháo máy đó đi bảo trì rồi lấy máy dự phòng gắn thay vào trạm!
  - **Đề xuất khắc phục đơn giản, không overengineer:** Bổ sung thuộc tính `assigned_bed_id (nullable)` (hoặc bảng lịch sử gắn thiết bị `DeviceStationAssignment(device_id, bed_id, assigned_from, unassigned_at, assigned_by, reason)`) và cờ `mobility_mode = FIXED_TO_BED | ROOM_MOBILE | CLINIC_MOBILE`. Nếu máy đang gắn cố định với Giường 01, bộ lập lịch chỉ cấp máy đó cho Giường 01; khi thay máy M10 vào Giường 01 do M01 hỏng, lịch sử các ca cũ trên Giường 01 vẫn giữ tham chiếu `M01`, còn các ca mới dùng `M10`.

---

### FR-04. Quản Lý Nhân Viên (Staff, Qualifications & Shifts)
- **Bằng chứng tài liệu:** `US-RES-01`, `BR-09`, `DSP-08`, `AC-RES-01A/B`, `data-and-state-contracts.md` (dòng 27).
- **Điểm đạt:** Đã tách `Staff` (nhân sự hành nghề) khỏi `UserAccount` (tài khoản đăng nhập); có quản lý danh sách kỹ năng/phạm vi chuyên môn có thời hạn (`StaffQualification`), ca trực (`StaffShift`) và khoảng nghỉ/vắng mặt xen kẽ trong ca (`StaffUnavailability` — ví dụ xin về sớm từ 16:40 tại `DSP-08-S2`); xóa mềm giữ nguyên lịch sử phiên cũ.
- **Khoảng trống cần bổ sung (P1):**
  1. **Nghiệp vụ Đổi ca / Thay người giữa chừng (`Shift Swap & Mid-session Handover`):** `US-EXE-03` đã mô tả bàn giao `MonitorDuty` (nghĩa vụ giám sát máy), nhưng chưa mô tả đầy đủ quy trình khi một nhân viên đột xuất vắng mặt lúc `09:30` làm ảnh hưởng đồng thời: (a) máy đang chạy cần người khác tiếp nhận giám sát & rút kim, và (b) hàng loạt công đoạn tiếp theo (`Cứu`, `Xoa bóp`) của bệnh nhân đang nằm giường phải được tự động chuyển giao sang nhân viên đủ kỹ năng khác.
  2. **Đánh dấu năng lực Khám ban đầu (`CAN_PERFORM_INITIAL_EXAM`):** Cần cờ năng lực rõ ràng để biết nhân sự nào được phân vào bàn khám đầu liệu trình.

---

### FR-05. Điều Phối Và Lập Lịch — Core Domain Quan Trọng Nhất
*(Phân tích toán học, kịch bản A/B và thuật toán chi tiết xem tại tài liệu chuyên đề `05-scheduling-logic-review.md`; dưới đây là tóm tắt kiểm toán chức năng).*
- **Bằng chứng tài liệu:** `openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md` (`DSP-01..09`), `design.md`, `Docs/requirements/business-rules-and-model.md` (`BR-06..26`).
- **Đánh giá các năng lực cốt lõi:**
  - Tiếp nhận hàng đợi chỉ từ bệnh nhân thực tế có mặt & đủ điều kiện khám đầu (`DSP-02`): **Đạt ở mức đặc tả.**
  - Xét đồng thời việc tiếp theo trên giường đang có người (`occupied-bed continuation`) và nhận bệnh nhân mới vào giường trống (`DSP-03-S1`): **Đạt — tư duy thiết kế rất sắc bén.**
  - Tách bộ đánh giá thuần (`Pure Evaluator` + `Independent Validator`) khỏi giao dịch ghi (`Authoritative Commit` với kiểm tra revision & idempotency tại `ADR-0001` của change dispatch): **Kiến trúc xuất sắc, rất dễ kiểm thử.**
  - Không tự động giải phóng giường khi hết đồng hồ (`BR-26`, `DSP-07-S1`): **Đạt.**
- **Các lỗ hổng P0/P1 trong FR-05:**
  1. **Thiếu công đoạn `Closeout` (tắt máy, rút kim) bắt buộc cho Điện châm:** Nguy cơ tạo lịch xung đột nhân sự ở phút thứ 25.
  2. **Thiếu giới hạn thời gian nhận ca cuối trước giờ nghỉ trưa (`11:30`) và cuối ngày (`17:00`):** `DEC-PRODUCT-021` bỏ chặn cứng khiến ca sáng có thể tràn qua 13:30 đụng trực tiếp ca chiều. Cần cơ chế **Cảnh báo vượt ca (`Overtime Warning`) + Chặn tràn sang ca kế tiếp** nếu cùng giường/nhân viên có ca chiều lúc 13:30!
  3. **Thuật toán cụ thể vẫn ở trạng thái `Unknown / Proposed` (`design.md` dòng 64):** Chưa chốt hàm tính thời gian chờ, trọng số/thứ tự ưu tiên **Nhân viên cũ (`Continuity`)** trong chế độ tự động, cách chống "đói việc" (starvation) cho bệnh nhân chỉ làm 1 thủ thuật ngắn vs 3 thủ thuật dài, và giới hạn thời gian tìm kiếm (`Search Budget`, ví dụ `≤ 200ms`).

---

### FR-06. Dashboard Vận Hành Trực Quan
- **Yêu cầu gốc của khách hàng:**
  - Tập trung vào **3 nhóm trạng thái trực quan**:
    1. **Đang điều trị (`IN_TREATMENT`)**
    2. **Sẵn sàng (`READY`)**
    3. **Đang vệ sinh (`CLEANING`)**
    *(kèm khu vực phụ hoặc bộ lọc cho trạm đang Bảo trì/Ngừng dùng và Hàng đợi bệnh nhân đang chờ)*.
  - Mỗi thẻ (Card) hiển thị rõ: **Giường + Máy + Nhân viên + Người bệnh** (và tiến độ công đoạn / đồng hồ đếm thời gian dự kiến còn lại / cảnh báo quá giờ).
  - Các nút thao tác chuyển trạng thái ngay trên thẻ phải kiểm tra quyền và điều kiện nghiệp vụ.
- **Đối chiếu với tài liệu hiện tại (`Docs/requirements/operational-workflows.md` mục 2 & `US-SCH-05`):**
  - **Phát hiện lệch thiết kế (UI/UX Mismatch — P1):**
    1. `operational-workflows.md` đang thiết kế Bàn trực ban xoay quanh **dòng Nhân viên** thay vì **3 nhóm thẻ Giường/Trạm**. Trong thực tế phòng khám 9–10 giường, cái nhìn vật lý tự nhiên nhất của điều phối viên và kỹ thuật viên là nhìn theo **Sơ đồ 3 nhóm Giường/Trạm** (kèm thanh trạng thái nhân viên bên cạnh).
    2. `operational-workflows.md` dòng 50 ghi *"không mặc định hiển thị tên/chẩn đoán trên màn hình chung; dùng mã giả danh"*. Chẩn đoán bệnh lý thì đúng là cần ẩn trên màn hình chung, nhưng nếu **ẩn cả họ tên bệnh nhân trên thẻ giường điều trị** đối với tài khoản Điều phối và Kỹ thuật viên đang làm việc thì nhân viên rất dễ **nhầm bệnh nhân giữa các giường** (vi phạm nguyên tắc an toàn xác minh đúng người bệnh tại giường — xem `ClinicFlow_Demo_v2.html` dòng 26–42 đã phải sửa ở bản v1.1 để hiện rõ tên + năm sinh + mã BN ngay trên thẻ công việc!). Chỉ nên che tên nếu màn hình đặt công khai ở sảnh chờ khách hàng; màn hình tác nghiệp nội bộ có đăng nhập của `Team Lead` / `Practitioner` bắt buộc phải hiển thị Họ tên + Năm sinh + Mã BN để chống nhầm người!

---

### FR-07. Phân Quyền Theo Vai Trò Và Hành Động (Action-Based RBAC)
- **Bằng chứng tài liệu:** `Docs/requirements/business-rules-and-model.md` (mục 3, `BR-04`, `BR-19`), `acceptance-criteria.md` (`US-IAM-01..03`), `NFR-04`.
- **Ma trận kiểm toán quyền theo 7 câu hỏi của FR-07:**

| Hành động nghiệp vụ | Vai trò được phép (Đề xuất chuẩn hóa) | Trạng thái trong OpenSpec hiện tại | Nhận xét kiểm toán |
|---|---|---|---|
| **1. Tiếp nhận bệnh nhân & đưa vào hàng đợi** | `Front Desk`, `Team Lead` | Đã có (`BR-19`, mục 3 `business-rules-and-model.md`) | Cần bổ sung quyền xác nhận kết quả **Khám ban đầu 5p** cho `Examiner` / `Medical Lead`. |
| **2. Phân giường / xếp lịch thủ công** | `Team Lead` (và `System Auto-Dispatcher` khi ca bật chế độ tự động) | Đã có (`DSP-05`, `BR-20`) | Cần chốt ai có quyền bật/tắt công tắc `Auto-Dispatch` đầu ca (`Team Lead` hay `Owner`). |
| **3. Duyệt lịch / Điều phối lại (Reschedule)** | `Team Lead` (không được vượt Hard Constraints) | Đã có (`BR-04`, `BR-20`, `AC-IAM-02A..E`) | Tách bạch rất tốt với `Medical Lead`; cho phép 1 tài khoản kiêm nhiệm nếu được gán cả 2 role. |
| **4. Bắt đầu / Kết thúc công đoạn & phiên điều trị** | `Practitioner` được phân công trực tiếp vào bước đó; `Team Lead` khi xử lý thay có ghi lý do | Đã có (`BR-26`, `AC-EXE-01A/B`) | Demo HTML hiện cho bất kỳ `Lead`/`Owner` bấm kết thúc không cần lýudio làm thay; backend thật phải bắt buộc ghi `actor_id` + `on_behalf_reason` nếu làm thay. |
| **5. Xác nhận hoàn tất vệ sinh giường** | `Practitioner` (hoặc nhân sự vệ sinh được giao) và `Team Lead` | Đã có (`US-EXE-02`, `AC-EXE-05B`) | Tách rõ nút `Acknowledge nhắc việc` với nút `Xác nhận đã vệ sinh xong` (`BR-31`). |
| **6. Quản lý danh mục Giường, Máy, Nhân viên & Ca trực** | Danh mục tài sản/nhân sự gốc: `Owner`/`Admin`; Lịch ca trực, báo nghỉ đột xuất, khóa máy/giường hỏng trong ca: `Team Lead` + `Owner`; Xác nhận kỹ năng/SOP chuyên môn: `Medical Lead` | Đã có (`business-rules-and-model.md` dòng 63–67) | Demo HTML đang khóa cứng chỉ `Owner` mới sửa được trạng thái giường/nhân viên vắng (`dòng 410–411`), gây bất tiện nếu Chủ phòng khám vắng mặt mà máy hỏng giữa ca — bản thật phải cấp quyền báo hỏng/vắng ca cho `Team Lead`! |
| **7. Quản lý tài khoản, phân quyền & xem báo cáo** | Tài khoản & Role: `Admin`/`Owner` (có chống tự tước quyền Admin cuối cùng); Báo cáo vận hành ca: `Team Lead` + `Owner`; Báo cáo toàn phòng khám & Audit log: `Owner` | Đã có (`US-IAM-01..03`, `US-RPT-01..03`) | Backend thực thi 100% qua Guard + UseCase authorization check (`NFR-04`), tuyệt đối không tin `role` gửi từ client như `role-switch` của bản Demo. |

---

### FR-08. Báo Cáo Và Dự Báo Công Suất (Reporting & Capacity Forecasting)
- **Bằng chứng tài liệu:** `Docs/requirements/report-catalog.md`, `openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md` (`SIM-01..05`), `Docs/simulations/cutoff-comparison.md`.
- **Đánh giá các yêu cầu cụ thể của khách hàng:**
  - **Phân biệt 3 loại công suất:** Tài liệu `SIM-01..04` và `CR-DISPATCH-001` (mục 5) thực hiện **rất nghiêm túc và chuẩn mực** việc tách biệt:
    1. *Công suất lý thuyết (Theoretical Capacity / Workload Lower Bound)*,
    2. *Công suất tìm được bằng mô phỏng heuristic (`Simulated Best-Found / ResourceFeasibleOnly`)* — tuyệt đối không tự nhận là tối ưu toàn cục (`SIM-04-S1`),
    3. *Công suất vận hành thực tế (`Actual Operational Throughput`)* tính từ lịch sử `COMPLETED`.
  - **Khoảng trống kịch bản cần bổ sung vào ma trận mô phỏng (`FIX-D01..08`):**
    1. Kịch bản hiện tại (`SIM-01-S1`, `FIX-D05`) đang ghi `9 / 12 / 15 giường` và `6 / 7 / 8 / 9 nhân viên`, **thiếu kịch bản đối chiếu trực tiếp `9 giường vs 10 giường`** và **`5 nhân viên`** theo đúng yêu cầu mục `FR-08` của khách hàng!
    2. Cần bổ sung bảng báo cáo **So sánh Nhu cầu vs Năng lực phục vụ (Demand vs Capacity Gap)** và **Đề xuất định biên nhân sự tối thiểu theo nhu cầu mục tiêu** (ví dụ: muốn phục vụ 65 lượt/ngày với cơ cấu gói X ở Scenario A thì cần tối thiểu bao nhiêu nhân viên và bao nhiêu giường để thời gian chờ trung bình `≤ 15 phút` và không tràn ca).
