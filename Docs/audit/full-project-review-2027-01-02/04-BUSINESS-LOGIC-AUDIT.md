# 04 — KIỂM TOÁN LOGIC NGHIỆP VỤ, VÒNG ĐỜI BỆNH NHÂN & MÁY TRẠNG THÁI

- **Chuyên gia chủ trì:** `AGENT 04 — Senior Business Analyst (BA)` (Đối chiếu phản biện chéo với `AGENT 02 PO`, `AGENT 05 Healthcare`, `AGENT 07 Scheduling`, `AGENT 09 QA`)
- **Mốc mã nguồn kiểm toán:** `HEAD = 3cbf202` (`2027-01-02`)
- **Tham chiếu liên kết:** [business-rules-matrix.csv](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/business-rules-matrix.csv), [requirements-traceability-matrix.csv](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/requirements-traceability-matrix.csv).

---

## 1. ĐỐI CHIẾU QUY TRÌNH AS-IS vs. TO-BE

| Bước quy trình | Hiện trạng thủ công tại phòng khám (AS-IS — Ghi âm 22/12/2026) | Quy trình trên ClinicFlow Web `OC-07` (TO-BE — Mã nguồn `3cbf202`) | Đánh giá khớp nghiệp vụ |
| --- | --- | --- | --- |
| **1. Tiếp nhận** | Tra tên trên HIS cũ (nhiều mã trùng), xem sổ điều trị giấy khách cầm theo, lập bảng Excel theo dõi lượt trong ngày. | Tìm đa trường không dấu / SĐT / ngày-năm sinh hoặc quét QR có đối chiếu (`5.14A`), mở 3 ngày gần nhất tại dòng, `Đối chiếu sổ` 1 bước hoặc gửi xác minh quên sổ. | **Rất tốt** (chỉ vướng cờ `medicalStaff` khi xác nhận đo HA tại quầy — `FIND-014`). |
| **2. Khám & Chỉ định** | Bác sĩ khám, ghi sổ giấy và tờ điều trị theo nhóm vùng bệnh (Cổ/Vai/Gáy/Lưng…), nhắc miệng đánh giá lại sau ~3 tuần. | Bác sĩ tự ghép bàn khám, chọn nhóm bệnh & áp dụng mẫu 1 nhấp, chỉnh/ký theo phạm vi `Buổi` hoặc `Đợt`, duyệt chồng pha `W7A`, nhắc rà soát ngày lịch 21 (`W3A`). | **Chặt chẽ**, nhưng luồng `ReviewQueue` 2 bác sĩ gây kẹt nếu ca chỉ có 1 bác sĩ (`FIND-013`). |
| **3. Điều phối** | Lễ tân/Tổ trưởng gọi bộ đàm hoặc lên phòng nhìn giường trống, ước lượng giờ xong trong đầu để nhận khách cuối buổi. | Bộ giải tự động/gợi ý xét giường, máy cố định/di động, năng lực pha, giờ cá nhân, đệm 1–2 phút và dự báo cuối ca; giao `Hướng dẫn` đón khách. | **Đột phá về khả năng nhìn trước**, nhưng bị nghẽn khi `>= 6` NV (`FIND-002`), chặn chồng pha đơn `>= 3` mục (`FIND-007`) & khóa cứng bởi Hướng dẫn (`FIND-014`). |
| **4. Thực hiện ĐT** | Bác sĩ/Y sĩ/KTV châm kim, cắm máy, hơ ngải, xoa bóp; nhớ giờ rút kim bằng đồng hồ treo tường; khách bận có thể bỏ bớt 1 mục cuối. | KTV bấm `Bắt đầu / Hoàn tất` từng pha trên web, đồng hồ đếm ngược, báo quá giờ, bấm `Rời giường` → chờ 2p → `Xác nhận sạch`; Hướng dẫn/ĐP có thể ghi thay (`W6B`). | **An toàn dữ liệu cao**, nhưng quá nhiều lần bấm, ép gõ lý do sớm, chờ cứng 120s và thiếu nút bỏ nhanh 1 thủ thuật (`FIND-003`, `FIND-012`). |
| **5. Hồ sơ & HIS cũ** | Cuối ngày gom >80 sổ/tờ điều trị để gõ lại vào phần mềm HIS/BHYT cũ; cắt kỳ giấy tờ 7 ngày dễ nhầm khi khách nghỉ xen kẽ. | Tách kỳ 7 ngày (`W2`), nhắc xuất lại khi đính chính xuyên kỳ, sao chép từng trường `W9` có biên nhận, hoàn thiện hồ sơ & chốt kết thúc đợt/ra viện. | **Logic kỳ 7 ngày xuất sắc**, nhưng `W9` thiếu bảng tổng hợp 80 ca toàn ngày, quá tải modal từng trường (`FIND-006`) và kẹt khóa chéo `W5A` (`FIND-004`). |
| **6. Báo cáo & Giá trị** | Tổng hợp thủ công cuối ngày/tháng trên nhiều file Excel; tính tiền thủ thuật & công chia theo người làm rất tốn công. | Xuất `.xlsx` Báo cáo ngày, Ra viện, KPI, Vượt buổi và Báo cáo Giá trị dịch vụ nội bộ + phân bổ A/C (`1.17A`). | **Truy vết số liệu chuẩn xác**, nhưng đang bị gỡ khỏi Remote HTTPS khi `local = undefined` (`FIND-001`). |

---

## 2. KIỂM TOÁN TOÀN BỘ VÒNG ĐỜI BỆNH NHÂN (MỤC 5.1 → 5.6)

### 5.1. Tiếp nhận (`WebDesk.tsx`, `visit-workflow.ts`, migrations `070..075, 097`)
- **Bệnh nhân mới & Bệnh nhân cũ:** Mã `BN-xxxxxx` cấp tự động từ sequence an toàn giao dịch (`070_patient_number.sql`), cho phép đính chính mã số có kiểm quyền (`CORRECT_PATIENT_NUMBER`, `075`).
- **Trùng họ tên / Trùng căn cước / Khác ngày-năm sinh / Người nhà chung SĐT:** Số CCCD được chuẩn hóa, tách bảng riêng `patient_national_ids` (`071`) với ràng buộc `UNIQUE` chống tạo 2 hồ sơ cùng CCCD; họ tên không dấu + năm sinh/ngày sinh hiển thị cảnh báo trùng trực tiếp trước khi tạo; SĐT **không** khóa `UNIQUE` cứng nên hỗ trợ hoàn toàn người cao tuổi/trẻ em dùng chung SĐT người nhà (`BN04A`).
- **Thiếu thông tin định danh & Quét QR (`5.14A`):** Cho phép tạo tiếp nhận khi khách chưa mang CCCD và bổ sung sau (`SUPPLEMENT_IDENTITY`); quét QR hỏng hoặc thiếu thẻ chuyển mượt sang tìm/nhập tay (`oc07-42-local.md:25`); ảnh CCCD thật bị khóa `REVOKE ALL` (`TC-DB-01 VERIFIED PASS`).
- **Đang có đợt mở / Đã hoàn thành đợt cũ / Nhập từ Excel:** Phân biệt rõ đợt `ACTIVE` (cho phép `Đối chiếu sổ` dùng lại y lệnh hoặc yêu cầu bác sĩ khám lại) với đợt đã đóng (mở đợt mới); dữ liệu nhập từ Excel lịch sử (`082_workbook_permissions.sql`) chỉ có hiệu lực lâm sàng sau khi Bác sĩ `HISTORY_VERIFY`.
- **Tiếp nhận nhiều lần trong ngày & Tạm vắng / Bỏ về:** Bảng `patient_today` (`073`) và `patient_day_limits` (`085`) chặn 2 quầy mở trùng 2 lượt hoạt động cùng lúc; lượt sáng dở dang chuyển chiều (`DEFER` → `RETURNING`) hoặc khách bỏ về (`LEFT_WAITING`) phải qua bác sĩ ký duyệt tổng suất ngày (`APPROVE_DAY`) nếu phát sinh thêm lượt trong cùng ngày — chống tuyệt đối lỗi đếm đúp 2 buổi điều trị do bấm lặp.

### 5.2. Khám và chỉ định (`Doctor.tsx`, `ReviewQueue.tsx`, migrations `065..067, 076..078, 083..086`)
- **Đo sinh hiệu (`W4B`):** Bắt buộc xác nhận đã đo trước khi phân giường cho cả khách mới và khách cũ (`POS-09`), 2 chỉ số HA tâm thu/tâm trương tùy chọn nhập; nếu đánh dấu *"Cần hỏi bác sĩ"* (`074_screening_review.sql`) thì khóa phân giường chờ bác sĩ xác nhận.
- **Khám đầu / Tái khám / Mẫu điều trị / Tùy chỉnh:** Bác sĩ áp dụng mẫu theo nhóm bệnh hoặc chọn gói/thủ thuật lẻ, thêm/hủy thủ thuật, chọn phạm vi `Chỉ buổi này` hoặc `Đến hết đợt` (`083_order_drafts.sql`, `084_order_revisions.sql`).
- **Chưa đủ căn cứ / Bổ sung sau / Đính chính / Ngày ký vs Ngày điều trị:** Bắt buộc nhập nhận định & căn cứ trước khi ký (`9.3` ca ngoại lệ 1 & 2); hỗ trợ hoàn tất phần thông tin hành chính treo (`FINISH_PENDING`) và lưu tách biệt thời điểm ký phiên bản y lệnh (`signed_at`) với thời điểm bắt đầu công đoạn thực tế (`started_at`).

### 5.3. Điều phối (`Clinical.tsx`, `Board.tsx`, `solve.ts`, `generate.ts`, migrations `031, 062, 068, 069`)
- **Hàng chờ & Đủ điều kiện:** Chỉ lượt có `guard === 'ELIGIBLE'` (đã có y lệnh hợp lệ + đã đo HA + đã xong Hướng dẫn nếu được giao + không treo rà soát) mới được cấp giường.
- **Tự động / Gợi ý / Thủ công / Phân nhóm:** Hỗ trợ đủ 3 chế độ (`MANUAL`, `RECOMMEND_ONLY`, `AUTO_ASSIGN`); duyệt nhóm `Phân N lượt` kiểm tra nguyên tử phiên bản hàng chờ; xếp tay bắt buộc chọn lý do ghi vào `audit_logs`.
- **Giữ giường / Hủy giữ / Đổi giường-người-máy / Giữ chỗ chuyển giường (`7.60`):** Khóa `PgUnitOfWork` + ràng buộc GiST `ex_no_overlapping_active_resource` chặn tuyệt đối 2 người gán trùng giường/máy; giữ chỗ chuyển giường chuyên dụng có TTL cấu hình (`transferHoldMinutes`).
- **Tạm vắng / Kéo dài / Máy hỏng / Nghỉ giữa ca / Bàn giao / Tăng ca / Ngừng nhận:** Đã kiểm chứng qua 20 kịch bản `S01..S20` (`0` vi phạm ràng buộc cứng; phát hiện lỗi hiệu năng `FIND-002`, lỗi chồng pha 3 mục `FIND-007` và lỗi `gapFinder` máy lưu động `FIND-010`).

### 5.4. Thực hiện điều trị (`Technician.tsx`, `Guidance.tsx`, migrations `040, 079, 088`)
- **Tiếp nhận việc → Xác nhận chạm giường (`BED_CONTACT`) → Thiết lập (`SETUP_DIRECT`) → Chạy máy (`MACHINE_RUN`) → Thủ thuật đồng thời (`DIRECT`) → Thu máy (`CLOSEOUT`) → Rời giường (`VACATE`) → Xác nhận sạch (`CLEAN`):** Chuỗi trạng thái khóa chặt thứ tự vật lý; **khi hết giờ dự kiến, bước chuyển sang trạng thái cảnh báo `Quá giờ` chứ tuyệt đối KHÔNG tự động chuyển thành `COMPLETED`**.
- **Tạm dừng / Dừng điều trị / Bàn giao trực tiếp / Ghi nhận muộn (`W6B`):** Tạm dừng máy yêu cầu bác sĩ độc lập duyệt `APPROVE_RESUME` trước khi `RESUME_STEP`; bàn giao giữa pha cắt lát thời gian thực cho từng nhân viên tham gia; ghi thay/ghi muộn lưu rõ người làm thật và nguồn căn cứ.

### 5.5. Hồ sơ (`MedicalRecords.tsx`, `LegacyEntry.tsx`, migrations `080, 081, 087, 089, 090, 092, 094`)
- **Đối chiếu / Yêu cầu bác sĩ bổ sung / Đính chính:** Nhân viên Hồ sơ mở câu hỏi `REQUEST_DETAIL` gắn đúng bác sĩ phụ trách; bác sĩ trả lời `SUBMIT_DETAIL`; đính chính giờ thực hiện giữ nguyên bản gốc trong lịch sử phiên bản.
- **Hoàn thiện → Chờ ra viện → Ra viện / Kết thúc sớm / Chuyển viện / Đính chính sau ra viện:** Máy trạng thái `web-flow.ts:251-271` chặn hoàn toàn việc ra viện khi đợt chưa đóng chuyên môn hoặc còn công đoạn/vệ sinh/câu hỏi mở; đính chính sau hoàn thiện/sau xuất kỳ tự động đánh dấu `RECHECK` cho trường `W9` và kỳ 7 ngày bị ảnh hưởng.
- **Bàn giao hồ sơ / Đổi người phụ trách / Thu hồi quyền đang mở:** Thu hồi quyền cắt luồng SSE trong `< 1 giây` (`oc07-42-local.md:38`) và chặn tải lại tệp kỳ từ phiên cũ. **Lưu ý lỗi `FIND-004`:** Khi tắt phòng Hồ sơ riêng (`W5A`), Bác sĩ nhận hồ sơ bị thiếu `deliveryGrants` (`W9` & kỳ 7 ngày).

### 5.6. Báo cáo & Bảng phân biệt 11 đơn vị đếm nghiệp vụ (`Reports.tsx`, `daily-workbook.ts`, `095, 096`)
Hệ thống **không trộn lẫn** 11 khái niệm thống kê và mọi con số đều truy ngược được về khóa chính dữ liệu nguồn:

| STT | Đơn vị nghiệp vụ | Định nghĩa chính xác trong ClinicFlow | Nguồn bảng / Cột truy vết |
| :-: | --- | --- | --- |
| 1 | **Số bệnh nhân** | Số hồ sơ định danh duy nhất (`COUNT(DISTINCT patient_id)`) có hoạt động trong kỳ. | `patients.id` |
| 2 | **Số lượt đến** | Số lần bệnh nhân check-in tại quầy trong ngày/kỳ (gồm cả lượt khám rồi về hoặc chuyển chiều). | `treatment_visits.id` |
| 3 | **Số lượt khám** | Số lần bác sĩ thực hiện khám lâm sàng / đánh giá chỉ định có bản ghi khám. | `initial_examinations.id` / `clinical_exam_spans.id` |
| 4 | **Số buổi điều trị** | Số buổi liệu trình hợp lệ được tính `exactly-once` cho đợt điều trị (không tăng đúp khi tách pha/đổi giường). | Tiến độ buổi của `treatment_courses` / `treatment_sessions` |
| 5 | **Số lần thực hiện thủ thuật** | Số hạng mục thủ thuật đã bắt đầu thực hiện thực tế trên người bệnh. | `treatment_steps` nhóm theo `order_item_id` |
| 6 | **Số lần hoàn tất** | Số hạng mục thủ thuật đã hoàn tất đủ các pha bắt buộc (Báo cáo ngày chỉ đếm `1 lần hoàn tất` cho mỗi thủ thuật hoàn thành, không đếm 3 pha Điện châm thành 3 thủ thuật). | `treatment_steps` (`status = 'COMPLETED'` ở pha kết thúc mục) |
| 7 | **Số nhân viên tham gia** | Số nhân sự thực tế trực tiếp thực hiện/bàn giao trên thủ thuật đó (mỗi nhân viên tham gia đếm 1 lần trên mục, không tính người chỉ bấm nhập hộ `W6B`). | `treatment_steps.performed_by_employee_id` / đoạn bàn giao |
| 8 | **Giá trị dịch vụ (`1.17A`)** | Giá trị quy đổi nội bộ tính theo bảng giá hiệu lực tại thời điểm thực hiện (gồm công khám, đơn giá thủ thuật và phụ thu máy độc lập nếu cấu hình). | `service_prices` (`096_service_values.sql`) |
| 9 | **Tiền thực thu** | **KHÔNG TỒN TẠI / KHÔNG SUY DIỄN TRONG CLINICFLOW ĐỢT 1** (thu ngân & đồng chi trả BHYT nằm ở phần mềm HIS/thu viện phí bên ngoài). | Ngoài phạm vi (`AGENTS.md:10`) |
| 10 | **Thời gian điều trị thực tế** | Khoảng thời gian lâm sàng từ `started_at` đến `completed_at` của các pha điều trị trực tiếp/chạy máy (trừ khoảng tạm dừng). | `treatment_steps.started_at` → `completed_at` |
| 11 | **Thời gian chiếm dụng nguồn lực** | Toàn bộ khoảng giữ tài nguyên vật lý từ lúc chạm/nhận giường đến hết bước `Xác nhận sạch` (`CLEAN`) hoặc bao gồm pha di chuyển máy `MOVE` và đệm chuyển việc. | `resource_reservations.occupied_range` & `treatment_sessions` |

---

## 3. PHÂN TÍCH MÁY TRẠNG THÁI, DEAD-END WORKFLOW & XUNG ĐỘT TÀI LIỆU

### 3.1. Sơ đồ máy trạng thái Lượt điều trị & Các điểm nghẽn / Dead-End phát hiện được

```mermaid
stateDiagram-v2
    [*] --> CHECKED_IN: Tiếp nhận / Đối chiếu sổ / QR
    CHECKED_IN --> IN_EXAM: Ghép bàn khám (Khách mới / Tái khám)
    CHECKED_IN --> AWAITING_MEASURE: Dùng lại y lệnh mở
    IN_EXAM --> CLINICAL_REVIEW_HOLD: Thiếu quyền rà 21/42 ngày (Dead-end ca 1 BS - FIND-013)
    CLINICAL_REVIEW_HOLD --> IN_EXAM: Bác sĩ thứ 2 duyệt
    IN_EXAM --> AWAITING_MEASURE: Ký chỉ định thành công
    AWAITING_MEASURE --> AWAITING_GUIDANCE: Đã xác nhận đo HA (Nếu giao Hướng dẫn - FIND-014)
    AWAITING_MEASURE --> ELIGIBLE_FOR_BED: Đã đo HA (Không giao Hướng dẫn)
    AWAITING_GUIDANCE --> ELIGIBLE_FOR_BED: Hướng dẫn bấm Đón + Hoàn tất
    ELIGIBLE_FOR_BED --> ALLOCATED: Tự động / Duyệt gợi ý / Xếp tay
    ELIGIBLE_FOR_BED --> RETURNING: Hẹn quay lại ca chiều (DEFER)
    ALLOCATED --> IN_TREATMENT: KTV bắt đầu bước đầu
    IN_TREATMENT --> PAUSED_MACHINE: Tạm dừng máy (Chờ BS khác duyệt - FIND-013)
    PAUSED_MACHINE --> IN_TREATMENT: Bác sĩ độc lập APPROVE_RESUME
    IN_TREATMENT --> AWAITING_CLEANUP: Hoàn tất bước cuối / Dừng giữa chừng
    AWAITING_CLEANUP --> COMPLETED: Rời giường + Đợi 120s + Xác nhận sạch
```

**Ba luồng có nguy cơ kẹt trạng thái (Workflow Deadlocks) đã phát hiện:**
1. **Dead-End 1 (`FIND-004` — Đã xác minh FAIL):** Tắt phòng Hồ sơ riêng (`dedicatedRecords = false` theo `W5A`) → hồ sơ đợt giao cho `DOCTOR` → `DOCTOR` không có `deliveryGrants` để xác nhận `W9` hoặc xuất kỳ 7 ngày; chuyển sang `RECORDS` thì `assignedRecord()` từ chối truy cập!
2. **Dead-End 2 (`FIND-013`):** Ca trực chỉ có **1 bác sĩ duy nhất** vừa trực tiếp thực hiện/hỗ trợ bước máy (ví dụ giường kéo giãn), khi máy tạm dừng thì `mayApproveResume` (`web-flow.ts:138`) chặn chính bác sĩ đó duyệt chạy tiếp → bước máy treo ở `PAUSED` không ai mở khóa được trừ khi Điều phối hủy/dừng lượt (`INTERRUPT`). Tương tự với `ReviewQueue` khi bác sĩ trực không được tick đủ cờ `REVIEW_CATEGORY` / `REVIEW_DIAGNOSIS`.
3. **Bottleneck bán-Dead-End (`FIND-014`):** Lỡ giao `Hướng dẫn` cho một nhân viên Hướng dẫn vừa rời vị trí/rớt mạng điện thoại → lượt bị khóa phân giường cho tới khi Điều phối phải thu hồi/giao lại người khác, và người mới phải bấm lại từ đầu.

### 3.2. Danh mục mâu thuẫn giữa Tài liệu và Source Code (Conflict Register)

| Mã xung đột | Nội dung trong Tài liệu / Quy tắc | Thực tế trong Mã nguồn (`HEAD = 3cbf202`) | Phân xử dựa trên Quyết định mới nhất |
| --- | --- | --- | --- |
| **CONF-01** | `AGENTS.md:9` & `W1B`: *"Một website, một đăng nhập... cho cả 7 module"* truy cập từ xa qua HTTPS. | `web-access.ts:173-180` gỡ Web Admin, Danh mục, Nguồn lực & Báo cáo khi `local = undefined`; `deploy/production/README.md:54-101` bắt gõ lệnh SSH `site.mjs` với JSON thô. | **Mã nguồn vi phạm mục tiêu kiến trúc Web `W1B` (`FIND-001`).** Phải đưa kênh quản trị & báo cáo không lâm sàng lên HTTPS từ xa. |
| **CONF-02** | `W5A` (`oc07-web-review.md`): Khi không có phòng Hồ sơ riêng, giao Bác sĩ có quyền phụ trách trọn công việc hồ sơ cuối đợt. | `positions.ts:60-61, 98` chỉ cấp `deliveryGrants` (`W9` & kỳ 7 ngày) cho `position === 'RECORDS'`. | **Mã nguồn mâu thuẫn giữa hai đợt cài đặt `4.41` và `4.44` (`FIND-004`).** Cần mở `deliveryGrants` cho Bác sĩ phụ trách hồ sơ khi `dedicatedRecords = false`. |
| **CONF-03** | Ghi âm `5.m4a` (40:00–41:15, 53:50–56:10): KTV chạm chọn phần thực làm hoặc bỏ phần chưa làm, **không gõ lý do dài**, giảm thao tác bước cuối. | `Technician.tsx:547-668` bắt gõ văn bản `earlyReason` ngay cả khi xong sớm vài giây, khóa chờ 120s nút sạch và không có nút bỏ nhanh thủ thuật chưa làm. | **Mã nguồn thắt quá chặt gây phản tác dụng thực địa (`FIND-003`, `FIND-012`).** Cần nới dung sai + chip lý do 1 chạm. |
| **CONF-04** | Các ghi chú cũ trong `oc07-first-release.md` & `current.md` (trước 31/12/2026) ghi hoãn Giá trị dịch vụ và Quét QR. | `096_service_values.sql`, `097_patient_identity_images.sql` và UI Giá trị dịch vụ + Quét QR đã có trong code. | **Không phải lỗi Scope Creep tự phát:** Đã được Chủ dự án phê duyệt mở lại có kiểm soát tại mục `1.17A` và `5.14A` ngày `31/12/2026 – 01/01/2027` (`current.md:17-37`), vẫn khóa cứng quyền ảnh thật. |
| **CONF-05** | `README.md:155` ở một số đoạn cũ còn nhắc nâng cấp `26 → 54 bảng` hoặc `39 tệp SQL`. | `scripts/web-migrations.mjs:39` và kiểm chứng PG18 thực tế (`TC-DB-01`) hiện có **44 tệp migration SQL (`001..097`)** và **62 bảng vật lý**. | **Tài liệu mô tả số lượng bảng ở đoạn cũ trễ nhịp so với `093..097`.** Source of Truth hiện hành là `scripts/web-migrations.mjs` (`62` bảng, `44` migrations). |
