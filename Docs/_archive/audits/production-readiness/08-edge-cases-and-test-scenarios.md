# 08. Operational Flows, 17 Mandatory Edge Cases & Test Strategy

## 1. Quy Trình Nghiệp Vụ Hiện Tại (AS-IS) vs Quy Trình Đề Xuất (TO-BE)

### 1.1. Hiện trạng vận hành (AS-IS) theo bằng chứng tài liệu
Đối chiếu `Docs/ClinicFlow_Phan_tich_nghiep_vu_v2.pdf` (mục 2.1, trang 3), `Docs/ClinicFlow_EPICS_Phase123_MoRong_v2.xlsx` (sheet `Checklist EPICS`) và bản ghi phỏng vấn `Docs/discovery/sources/2026-11-13-dispatch-interview-source.txt`:
- **Bằng chứng xác nhận:** Hồ sơ hành chính cơ bản của người bệnh hiện đã được ghi nhận trên một phần mềm khám bên ngoài (`DEC-PRODUCT-001`), nhưng khâu **phân giường, giao kỹ thuật viên, theo dõi máy điện châm 20 phút và điều chuyển nhân viên giữa các giường** hoàn toàn dựa vào quan sát bằng mắt, trí nhớ và trao đổi miệng của Nhóm trưởng điều phối.
- **Khoảng trống khảo sát thực địa:** Chính tài liệu `PDF` (trang 3) ghi nhận chưa có buổi bấm giờ trực tiếp tại sàn phòng khám (shadowing). Do đó, trước khi chốt tham số Production, cần 1 buổi quan sát thực tế ca sáng cao điểm để xác nhận thời gian rút kim (`Closeout`) và thời gian dọn giường thực tế.
- **Hệ quả của AS-IS:** Ùn ứ giờ cao điểm đầu ca sáng (`07:30–09:00`), khó nhận biết giường nào sắp hết 20 phút chạy máy để chuẩn bị xếp khách tiếp theo, đôi khi quên ưu tiên kỹ thuật viên quen của bệnh nhân, và Chủ phòng khám không có số liệu khách quan về tỷ lệ lấp đầy giường hay hiệu suất nhân sự.

### 1.2. Quy trình vận hành đề xuất đầu-cuối (TO-BE End-to-End Flow)

```mermaid
flowchart TD
    Arrive["1. Người bệnh đến quầy Tiếp nhận\n(Ca sáng 07:30–11:30 | Ca chiều 13:30–17:00)"] --> CheckPatient{"2. Đã có Liệu trình\nACTIVE chưa?"}
    
    CheckPatient -->|"Chưa (Buổi 1 / Liệu trình mới)"| ExamQueue["3A. Xếp vào Hàng đợi Bàn khám ban đầu\n(1 bàn khám riêng · 5 phút)"]
    ExamQueue --> InitialExam["4A. Người có thẩm quyền Khám ban đầu (5p)\nXác nhận Gói dịch vụ (PKG-01..07) & Tổng số buổi"]
    InitialExam --> VerifyOrder
    
    CheckPatient -->|"Rồi (Buổi 2..N tái khám)"| VerifyOrder["4B. Đối chiếu Chỉ định & Kiểm tra Quỹ thời gian cuối ca\n(Chặn tràn ca sáng đè ca chiều)"]
    
    VerifyOrder -->|"Không đủ giờ trước khi đóng ca"| CutOff["Ghi nhận CAPACITY_REJECTED / Hẹn ca chiều\n(Trừ khi Team Lead duyệt làm thêm giờ có lý do)"]
    VerifyOrder -->|"Hợp lệ"| BedQueue["5. Đưa vào Hàng đợi Điều phối (QUEUED_FOR_BED)\nGhi nhận giờ vào hàng đợi để đo Thời gian chờ"]
    
    BedQueue --> Dispatch["6. Bộ Điều phối (Auto-Dispatch hoặc Thủ công)\nKiểm tra: Giường READY + Máy hợp lệ + Nhân viên có chứng chỉ & trong ca\n+ Ưu tiên Nhân viên cũ (Continuity) + Đệm 1p/2p"]
    
    Dispatch -->|"Tài nguyên chưa sẵn sàng"| WaitNotify["Giữ trong Hàng đợi + Hiển thị Thời gian dự kiến có trạm"]
    Dispatch -->|"Tìm thấy Trạm & Nhân sự hợp lệ"| Commit["7. Chốt Phân bổ Nguyên tử (PgUnitOfWork)\nKhóa tstzrange trên resource_reservations\nGiường READY -> RESERVED"]
    
    Commit --> StartStep["8. Kỹ thuật viên bấm BẮT ĐẦU tại giường\nGiường RESERVED -> IN_TREATMENT"]
    StartStep --> ExecLoop["9. Thực thi Chuỗi Thủ thuật theo Gói\n- Điện châm: Đặt kim (5p NV) -> Máy chạy (20p Máy + Giám sát) -> Rút kim Closeout (NV)\n- Cứu (15p NV) / Xoa bóp (20p NV) theo Scenario A hoặc B đã duyệt\n- Khoảng cách giữa 2 thủ thuật: 1 phút"]
    
    ExecLoop --> FinishTreat["10. Hoàn tất thủ thuật cuối -> AWAITING_CLEANUP\nGiường chuyển sang nhóm ĐANG VỆ SINH (CLEANING)"]
    FinishTreat --> CleanConfirm["11. Vệ sinh trạm + Khoảng cách 2 bệnh nhân (2 phút)\nNhân viên xác nhận ĐÃ VỆ SINH XONG"]
    CleanConfirm --> BedReady["12. Giường trở về SẴN SÀNG (READY)\nTự động cộng +1 buổi hoàn tất vào TreatmentCourse\nKích hoạt gợi ý xếp khách kế tiếp trong Hàng đợi"]
```

---

## 2. Đặc Tả Kiểm Thử Toàn Bộ 17 Tình Huống Ngoại Lệ Bắt Buộc (Section 8 Audit)

Mỗi tình huống dưới đây quy định rõ: **Hành vi kỳ vọng**, **Mã quy tắc nghiệp vụ** (`BR-*` hiện có trong `Docs/requirements/business-rules-and-model.md` hoặc `BR-NEW-*` bổ sung từ kiểm toán), **Dữ liệu ghi nhận vào CSDL** (trên 17 bảng tại `06-database-architecture-review.md`), và **Tiêu chí nghiệm thu kiểm thử được (Testable Acceptance Criteria)**.

### EC-01. Tất cả giường đều bận
- **Expected Behavior:** Hệ thống không từ chối tiếp nhận (nếu vẫn còn đủ quỹ thời gian trước giờ đóng ca), đưa lượt khám vào hàng đợi `QUEUED_FOR_BED`, tính toán thời điểm dự kiến sớm nhất có giường trống (dựa trên `planned_end + 2 phút vệ sinh` của các giường đang chạy) và tự động kích hoạt lại gợi ý xếp lịch ngay khi giường đầu tiên được xác nhận `READY`.
- **Business Rule ID:** `BR-16`, `DSP-03`, `DSP-07`.
- **Data Persisted:** `visits.status = 'QUEUED_FOR_BED'`, `visits.queued_at = now()`; không tạo bản ghi `treatment_sessions` hay `resource_reservations` cho đến khi có trạm hợp lệ hoặc đặt chỗ khung giờ kế tiếp rõ ràng.
- **Acceptance Criteria:**
  - *Given* cả 9/9 giường `ACTIVE` đều đang `IN_TREATMENT` hoặc `CLEANING`, ca làm việc còn 90 phút;
  - *When* Lễ tân đưa bệnh nhân `BN-015` (gói `Điện châm + Xoa bóp`) vào hàng đợi;
  - *Then* hệ thống giữ `BN-015` ở trạng thái `QUEUED_FOR_BED`, hiển thị thời gian dự kiến có giường sớm nhất và không phát sinh bất kỳ bản ghi chiếm chỗ trùng nào trong `resource_reservations`.

### EC-02. Có giường trống nhưng hết máy điện châm
- **Expected Behavior:**
  - Với bệnh nhân có chỉ định **Điện châm** (`PKG-01, 04, 05, 07`): hệ thống **chặn phân bổ ngay lập tức** vào giường không có máy điện châm khả dụng. Nếu khách có thủ thuật không dùng máy được phép làm trước (ví dụ `Xoa bóp` trước `Điện châm` nếu SOP chuyên môn cho phép thứ tự đó) và máy chắc chắn giải phóng kịp trước bước `Điện châm`, bộ lập lịch chỉ chốt khi giữ chỗ thành công cả khung giờ máy; nếu không, giữ khách chờ máy.
  - Với bệnh nhân **không dùng máy** (`Cứu`, `Xoa bóp`, `Cứu + Xoa bóp` — `PKG-02, 03, 06`): hệ thống **cho phép phân bổ ngay** vào giường trống này để tránh lãng phí giường!
- **Business Rule ID:** `BR-07`, `BR-14`, `BR-NEW-PKG-ORDER`.
- **Data Persisted:** Nếu chờ máy: `visits.status = 'QUEUED_FOR_BED'`, ghi nhận `wait_reason = 'NO_AVAILABLE_MACHINE'`. Nếu khách gói không máy vào giường: tạo `treatment_sessions` + `resource_reservations` (`BED` + `STAFF_DIRECT`, `machine_id = NULL`).
- **Acceptance Criteria:**
  - *Given* giường `G09` đang `READY` nhưng toàn bộ máy điện châm `ACTIVE` đều đang bị khóa trong `resource_reservations` suốt 18 phút tới, trong hàng đợi có `BN-A` (gói `Điện châm`) và `BN-B` (gói `Xoa bóp` 20 phút);
  - *When* hệ thống chạy `Auto-Dispatch` tại thời điểm $t_0$;
  - *Then* hệ thống không xếp `BN-A` bắt đầu châm điện tại $t_0$ mà không có máy, đồng thời cho phép xếp `BN-B` vào `G09` nếu có nhân viên xoa bóp hợp lệ.

### EC-03. Có giường và máy nhưng không có nhân viên rảnh
- **Expected Behavior:** Không cho phép xếp phiên bắt đầu tại thời điểm $t_0$ vì một trạm chỉ khả dụng khi hội tụ đủ **Giường + Máy phù hợp + Nhân viên có chứng chỉ hợp lệ rảnh thao tác trực tiếp**. Hệ thống tính mốc sớm nhất có nhân viên kết thúc bước trực tiếp hiện tại (cộng đệm di chuyển nếu có) để đề xuất giờ bắt đầu thực tế $t_{start} > t_0$, hoặc giữ khách trong `QUEUED_FOR_BED`.
- **Business Rule ID:** `BR-06`, `BR-08`, `BR-15`, `DSP-02`.
- **Data Persisted:** `visits.status = 'QUEUED_FOR_BED'`, `wait_reason = 'NO_QUALIFIED_STAFF_FREE'`.
- **Acceptance Criteria:**
  - *Given* giường `G04` và máy `M04` đang `READY` lúc `08:10`, nhưng tất cả nhân viên trong ca đều đang bận bước `DIRECT` hoặc đã chạm trần `MaxConcurrentMonitoredPatients` đến `08:16`;
  - *When* yêu cầu xếp lịch cho `BN-020` lúc `08:10`;
  - *Then* hệ thống từ chối mốc `08:10` với lý do thiếu nhân sự khả dụng và chỉ đề xuất mốc sớm nhất từ `08:16` trở đi.

### EC-04. Nhân viên rảnh nhưng không đủ thời gian hoàn tất trước khi hết ca
- **Expected Behavior:** Hệ thống cộng tổng thời lượng toàn bộ các bước của gói chỉ định (gồm cả `20 phút chạy máy`, `Closeout` rút kim, `1 phút` giữa 2 thủ thuật và `2 phút` vệ sinh giường). Nếu `planned_end > shift_end + allowed_grace_minutes`:
  - **Mặc định chặn xếp tự động** để bảo vệ giờ nghỉ trưa (`11:30–13:30`) và tránh đè lên ca chiều (`13:30`).
  - Cho phép `TEAM_LEAD` chọn 1 trong 3 hướng xử lý tường minh: (1) Hẹn chuyển sang đầu ca chiều `13:30`, (2) Bác sĩ/`MEDICAL_LEAD` điều chỉnh giảm bớt thủ thuật trong buổi nếu phù hợp chuyên môn, hoặc (3) `TEAM_LEAD` xác nhận **Ghi đè làm thêm giờ (`Overtime Override`)** có chọn nhân viên đồng ý trực quá giờ và nhập lý do bắt buộc.
- **Business Rule ID:** `BR-12` (khôi phục/siết lại để vá lỗ hổng tràn ca tới `14:39` của `DEC-PRODUCT-021`), `BR-NEW-SHIFT-BOUNDARY`.
- **Data Persisted:** Nếu từ chối nhận trong ca: `visits.status = 'DEFERRED_NEXT_SHIFT'` hoặc `'CAPACITY_REJECTED'`, `rejection_reason = 'INSUFFICIENT_SHIFT_TIME'`. Nếu ghi đè làm thêm giờ: `treatment_sessions.is_overtime_override = true` + bản ghi `audit_logs` (`action = 'SHIFT_OVERTIME_OVERRIDE'`, `reason`).
- **Acceptance Criteria:**
  - *Given* ca sáng kết thúc lúc `11:30` (ngưỡng ân hạn cấu hình = `0 phút`), lúc `11:05` khách `BN-030` yêu cầu gói `Điện châm + Cứu + Xoa bóp` (~`63–65 phút`, dự kiến xong lúc `12:08`);
  - *When* chạy `Auto-Dispatch`;
  - *Then* hệ thống không tự động chốt phiên vượt quá `11:30`, hiển thị cảnh báo thiếu `38–40 phút` so với giờ kết thúc ca và yêu cầu quyết định tường minh của Điều phối viên.

### EC-05. Bệnh nhân đến muộn
- **Expected Behavior:**
  - Nếu khách chưa được giữ chỗ cứng trên giường: ghi nhận đúng `arrived_at` thực tế và xếp vào hàng đợi theo thứ tự hiện hành (không được chèn ngang đẩy lùi người đang nằm trên giường).
  - Nếu khách đã được đặt trước khung giờ dự kiến (`PLANNED`) nhưng quá thời gian giữ chỗ cấu hình (ví dụ `grace_period = 10 phút`) chưa có mặt: hệ thống tự động giải phóng `resource_reservations` của giường/máy/nhân viên để phục vụ khách đang chờ tại quầy; khi khách đến muộn thực sự có mặt, tính lại lịch mới theo quỹ thời gian còn lại của ca.
- **Business Rule ID:** `BR-17`, `BR-NEW-LATE-ARRIVAL`.
- **Data Persisted:** Cập nhật `visits.arrived_at`, hủy reservation cũ (`resource_reservations.status = 'RELEASED_LATE'`), ghi `audit_logs`.
- **Acceptance Criteria:**
  - *Given* `BN-012` có phiên `PLANNED` lúc `08:30` tại `G02` (thời gian giữ chỗ tối đa 10 phút), đến `08:41` chưa check-in bắt đầu;
  - *When* Điều phối viên xác nhận quá hạn giữ chỗ (hoặc hết thời gian giữ chỗ cấu hình);
  - *Then* `G02` được giải phóng ngay cho khách kế tiếp trong hàng đợi, và khi `BN-012` đến lúc `09:15`, hệ thống xếp lại từ `09:15` mà không gây xung đột lịch.

### EC-06. Bệnh nhân bỏ về hoặc hủy buổi
- **Expected Behavior:**
  - **Hủy khi đang ở hàng đợi (`QUEUED_FOR_BED` / `WAITING`):** Chuyển `Visit` sang `LEFT_WAITING` hoặc `CANCELLED`, **không trừ** số buổi của `TreatmentCourse`, lưu lại thời gian đã chờ (`cancelled_at - arrived_at`) để tính đúng KPI khách rời đi/bỏ cuộc.
  - **Dừng ngang khi đã lên giường (`IN_TREATMENT`):** Chuyển `TreatmentSession` sang `INTERRUPTED` / `CANCELLED`, giải phóng ngay phần thời gian giữ chỗ tương lai trong `resource_reservations`, nhưng **bắt buộc chuyển giường sang `CLEANING`** (vì bệnh nhân đã nằm lên giường!), đồng thời yêu cầu xác nhận buổi này có tính vào liệu trình hay không theo lý do dừng.
- **Business Rule ID:** `BR-20`, `BR-21`, `BR-NEW-COURSE-COUNT`.
- **Data Persisted:** `visits.status = 'LEFT_WAITING' | 'CANCELLED'`, `treatment_sessions.status = 'CANCELLED' | 'INTERRUPTED'`, `beds.operational_status = 'CLEANING'` (nếu đã lên giường), `resource_reservations` cắt ngắn tại `now()`, `audit_logs` lưu lý do.
- **Acceptance Criteria:**
  - *Given* `BN-018` đang nằm trên giường `G05` (`IN_TREATMENT` được 6 phút) thì xin dừng điều trị ra về;
  - *When* nhân viên chọn *"Dừng/Hủy phiên giữa chừng"* kèm lý do;
  - *Then* các giữ chỗ máy/nhân viên phần còn lại được giải phóng ngay, `G05` bắt buộc chuyển sang `CLEANING` (không nhảy thẳng về `READY`), và `treatment_courses.completed_sessions` không tự động tăng nếu chọn hủy chưa hoàn tất.

### EC-07. Bệnh nhân chỉ làm 1 hoặc 2 thủ thuật
- **Expected Behavior:** Hệ thống đọc đúng gói dịch vụ của lượt khám (`PKG-01..06`: chỉ `Điện châm`, chỉ `Cứu`, chỉ `Xoa bóp`, hoặc tổ hợp 2 thủ thuật), chỉ sinh đúng các bước của thủ thuật có trong y lệnh, không cấp phát máy điện châm nếu gói không có `Điện châm`, và tính đúng số khoảng đệm `1 phút` (`số thủ thuật - 1`).
- **Business Rule ID:** `BR-04`, `BR-07`, `BR-NEW-PKG-01..07`.
- **Data Persisted:** `treatment_orders.service_package_id`, chỉ sinh đúng số dòng tương ứng trong `treatment_session_steps` và `resource_reservations`.
- **Acceptance Criteria:**
  - *Given* `BN-022` được chỉ định gói đơn `Xoa bóp` (`PKG-03`, 20 phút);
  - *When* hệ thống lập lịch cho `BN-022`;
  - *Then* phiên điều trị chỉ có 1 bước `DIRECT` 20 phút (0 phút đệm giữa thủ thuật, 2 phút vệ sinh cuối phiên), `machine_id = NULL`, tổng thời gian giữ giường là `22 phút` thay vì `63 phút`.

### EC-08. Bệnh nhân lần đầu cần khám nhưng bàn khám đang bận
- **Expected Behavior:** Bệnh nhân mới (`session_index_in_course = 1`, `TreatmentCourse` ở trạng thái `PENDING_INITIAL_EXAM`) **bắt buộc qua bước Khám ban đầu 5 phút trên bàn khám riêng (`EXAM-01`)** trước khi được xếp vào giường điều trị. Nếu `EXAM-01` hoặc người khám (`EXAMINER`) đang bận, hệ thống xếp khách vào hàng đợi khám ban đầu (`CHECKED_IN`), tính giờ dự kiến khám xong (`t_exam_end`), và tuyệt đối không cho phép đưa thẳng lên giường châm cứu khi chưa có xác nhận hoàn tất khám ban đầu & chỉ định thủ thuật.
- **Business Rule ID:** `BR-NEW-INITIAL-EXAM`, `BR-05`.
- **Data Persisted:** `treatment_courses.status = 'PENDING_INITIAL_EXAM'`, `initial_examinations(status = 'WAITING', exam_desk_id = 'EXAM-01')`, khóa `resource_reservations(resource_kind = 'EXAM_DESK')` 5 phút khi bắt đầu khám.
- **Acceptance Criteria:**
  - *Given* bàn khám `EXAM-01` đang khám cho `BN-001` từ `07:35` đến `07:40`, `BN-002` (bệnh nhân mới lần đầu) đến lúc `07:36`;
  - *When* Lễ tân tiếp nhận `BN-002` và thử chuyển thẳng sang phân giường điều trị;
  - *Then* hệ thống chặn thao tác phân giường với thông báo *"Bệnh nhân đầu liệu trình cần hoàn tất Khám ban đầu (5 phút)"* và xếp `BN-002` vào lịch bàn khám sớm nhất lúc `07:40`.

### EC-09. Máy điện châm hỏng giữa ca
- **Expected Behavior:** Khi nhân viên báo hỏng máy `M03` đang chạy cho bệnh nhân tại `G03`:
  1. Chuyển `machines.admin_status = 'MAINTENANCE'` ngay lập tức (chặn mọi phân bổ mới vào `M03`, bảo toàn toàn bộ lịch sử cũ của `M03`).
  2. Đối với phiên đang dở trên `G03`: hệ thống tìm ngay một máy `ACTIVE` đang rảnh để **thay nóng trên cùng giường `G03`** (cập nhật `station_device_assignments` + đổi `machine_id` cho thời gian còn lại). Nếu không còn máy rảnh, cho phép tạm hoãn bước điện châm/chuyển sang bước không máy hoặc chuyển sang giường khác có máy sẵn theo xác nhận của `TEAM_LEAD`.
  3. Tự động tái lập lịch (`Re-dispatch`) các phiên `PLANNED` phía sau đang dự kiến dùng `M03`.
- **Business Rule ID:** `BR-10`, `BR-23`, `BR-NEW-STATION-SWAP`.
- **Data Persisted:** `machines.admin_status = 'MAINTENANCE'`, đóng bản ghi cũ & mở bản ghi mới trong `station_device_assignments`, cập nhật `treatment_session_steps.machine_id`, giải phóng/cấp lại `resource_reservations`, ghi `audit_logs` (`MACHINE_FAULT_SWAP`).
- **Acceptance Criteria:**
  - *Given* máy `M03` tại giường `G03` báo lỗi ở phút thứ 5 của pha chạy máy, máy dự phòng/rảnh `M10` đang `ACTIVE`;
  - *When* Điều phối viên báo hỏng `M03` và chọn thay bằng `M10`;
  - *Then* `M03` chuyển sang `MAINTENANCE` (mọi lịch sử cũ giữ nguyên), `M10` được gán vào `G03` cho 15 phút chạy máy còn lại, và không phiên tương lai nào trong ca được gán cho `M03`.

### EC-10. Nhân viên vắng đột xuất
- **Expected Behavior:** Khi `TEAM_LEAD` ghi nhận nhân viên `NV-04` nghỉ đột xuất / về sớm từ mốc $t_{absent}$:
  1. Ghi nhận khoảng vắng mặt `staff_unavailabilities(starts_at = t_absent, ends_at = shift_end)`.
  2. Cảnh báo ngay danh sách các bước đang thực hiện/giám sát (`IN_PROGRESS`) và các phiên sắp tới (`PLANNED`) của `NV-04` để bàn giao người giám sát/thực hiện có đủ chứng chỉ tương đương (`employee_qualifications`).
  3. Nếu tổng nhân sự còn lại không đủ gánh hàng đợi cuối ca, Dashboard phát cảnh báo sụt giảm công suất để Lễ tân điều tiết nhận khách.
- **Business Rule ID:** `BR-08`, `BR-11`, `BR-24`.
- **Data Persisted:** Thêm bản ghi `staff_unavailabilities`, cập nhật `assigned_employee_id` / `monitor_employee_id` trên các `treatment_session_steps` bị ảnh hưởng, cập nhật `resource_reservations` (`STAFF_DIRECT`), ghi `audit_logs`.
- **Acceptance Criteria:**
  - *Given* `NV-04` đang giám sát 1 giường chạy máy (còn 10 phút đến bước rút kim) và có 2 phiên `PLANNED` sau đó, phải rời phòng khám lúc `09:30`;
  - *When* `TEAM_LEAD` đánh dấu `NV-04` vắng mặt từ `09:30`;
  - *Then* hệ thống bắt buộc chỉ định nhân viên đủ chứng chỉ tiếp nhận bước rút kim + giám sát giường đang chạy trước khi hoàn tất thao tác báo vắng, và tự động tìm nhân viên thay thế cho 2 phiên `PLANNED`.

### EC-11. Bác sĩ / Người có thẩm quyền bổ sung thêm thủ thuật trong cùng buổi
- **Expected Behavior:** Chỉ người có quyền xác nhận chỉ định (`EXAMINER` / `MEDICAL_LEAD` hoặc nhập tham chiếu y lệnh bổ sung đã duyệt) mới được thêm thủ thuật (ví dụ đang làm `Điện châm` được chỉ định thêm `Cứu` 15 phút). Hệ thống kiểm tra ngay:
  1. Phiên nối thêm (gồm đệm `1 phút` + thời lượng thủ thuật mới) có đụng lịch giữ chỗ kế tiếp trên cùng giường hoặc vượt giờ kết thúc ca không?
  2. Có nhân viên đủ chứng chỉ cho thủ thuật mới vào thời điểm nối tiếp không?
  - Nếu thỏa mãn trên cùng giường: mở rộng `treatment_orders`, thêm `treatment_session_steps` và nới rộng `resource_reservations` nguyên tử. Nếu giường hiện tại đã có lịch sát nút cho khách khác, đề xuất dời khách kế tiếp sang giường trống khác trước khi chốt.
- **Business Rule ID:** `BR-05`, `BR-19`, `BR-NEW-AMEND-ORDER`.
- **Data Persisted:** Tạo phiên bản/dòng mới trong `treatment_order_items`, thêm dòng `treatment_session_steps`, cập nhật `resource_reservations`, ghi `audit_logs` (`ORDER_AMENDED_MID_VISIT`).
- **Acceptance Criteria:**
  - *Given* `BN-009` đang thực hiện `Điện châm` tại `G01` (dự kiến xong `09:00`), Bác sĩ chỉ định bổ sung `Cứu` (`15 phút`);
  - *When* cập nhật y lệnh bổ sung;
  - *Then* hệ thống chỉ cho phép lưu sau khi xác thực quyền cập nhật chỉ định và kiểm tra khóa thành công thêm `1 phút đệm + 15 phút Cứu` trên `G01` cùng nhân viên có chứng chỉ `Cứu` mà không đè lên phiên khác.

### EC-12. Hai nhân viên cùng lúc cập nhật một trạm
- **Expected Behavior:** Nhờ cơ chế `PgUnitOfWork` + `Optimistic Locking (version)` + `EXCLUDE USING gist` trên `resource_reservations`, giao dịch chạm DB trước thành công (`200 OK`), giao dịch đến sau vài mili-giây bị từ chối an toàn (`409 Conflict` — `STALE_REVISION` hoặc `RESOURCE_CONFLICT`), giao diện tự động tải lại trạng thái mới nhất để người thứ hai thấy rõ trạm vừa được đồng nghiệp cập nhật.
- **Business Rule ID:** `NFR-03`, `DSP-06`, `RR-03`.
- **Data Persisted:** Chỉ duy nhất 1 thay đổi hợp lệ được commit; `beds.version` / `treatment_sessions.version` tăng `+1`; không bao giờ có 2 dòng `ACTIVE` chồng lấn trong `resource_reservations`.
- **Acceptance Criteria:**
  - *Given* Điều phối viên A và B cùng nhìn thấy giường `G06` ở `version = 3` (`READY`) và gửi đồng thời 2 HTTP POST phân bổ 2 bệnh nhân khác nhau vào `G06` cùng khung giờ;
  - *When* máy chủ xử lý song song 2 request;
  - *Then* đúng 1 request trả về `201 Created`, request còn lại trả về `409 Conflict` (`error.code = 'RESOURCE_CONFLICT'`), và truy vấn bảng `resource_reservations` chỉ có đúng 1 phiên giữ chỗ `ACTIVE` cho `G06`.

### EC-13. Thủ thuật chạy máy đã hết giờ nhưng chưa ai xác nhận kết thúc
- **Expected Behavior:** Khi đồng hồ đếm ngược 20 phút chạy máy về `00:00`, hệ thống **TUYỆT ĐỐI KHÔNG tự động đánh dấu hoàn tất thủ thuật và KHÔNG tự động chuyển giường sang `CLEANING` hoặc `READY`**! Thay vào đó:
  1. Thẻ giường trên Dashboard chuyển sang trạng thái cảnh báo nổi bật **`ĐẾN GIỜ RÚT KIM / QUÁ GIỜ (OVERDUE_CLOSEOUT)`** kèm đếm thời gian trễ (`+1p`, `+2p`...).
  2. Giữ nguyên trạng thái chiếm dụng giường và máy trong thực tế cho đến khi nhân viên trực tiếp bấm xác nhận đã tắt máy / rút kim (`Confirm Closeout`).
  3. Nếu trễ làm lùi bước kế tiếp hoặc phiên kế tiếp trên cùng giường, hệ thống hiển thị cảnh báo trượt lịch (`Ripple Delay Warning`).
- **Business Rule ID:** `BR-21`, `BR-22`, `BR-NEW-CLOSEOUT-MANDATORY`.
- **Data Persisted:** `treatment_session_steps` giữ `status = 'IN_PROGRESS'` (cờ cảnh báo tính từ `now() > planned_end`); chỉ khi nhân viên xác nhận mới ghi `actual_end = now()`, `confirmed_by_user_id`.
- **Acceptance Criteria:**
  - *Given* bước chạy máy 20 phút tại `G02` có `planned_end = 08:25:00`, hiện tại là `08:27:00` và chưa có thao tác xác nhận;
  - *When* kiểm tra trạng thái trạm `G02` và chạy `Auto-Dispatch` cho khách mới;
  - *Then* `G02` vẫn ở nhóm `ĐANG ĐIỀU TRỊ` với nhãn cảnh báo `Quá giờ rút kim +2 phút`, máy `M02` chưa được giải phóng cho giường khác, và khách mới không bị xếp đè vào `G02` lúc `08:27`.

### EC-14. Giường đang ở trạng thái vệ sinh (`CLEANING`) nhưng được yêu cầu phân bổ
- **Expected Behavior:**
  - **Không cho phép bấm `BẮT ĐẦU ĐIỀU TRỊ` (`IN_TREATMENT`)** cho bệnh nhân mới trên giường đang `CLEANING` khi chưa có xác nhận `ĐÃ VỆ SINH XONG` (`READY`) và đủ khoảng cách tối thiểu `2 phút` giữa hai bệnh nhân.
  - Bộ lập lịch `Auto-Dispatch` được phép **dự kiến (plan)** phiên kế tiếp bắt đầu sau mốc `expected_cleaning_done_at` (`>= actual_treatment_end + 2 phút`), nhưng nút *"Cho bệnh nhân vào giường / Bắt đầu"* bị khóa cứng cho tới khi nhân viên xác nhận vệ sinh hoàn tất.
- **Business Rule ID:** `BR-13` (khoảng cách 2 phút giữa 2 bệnh nhân), `BR-21`.
- **Data Persisted:** Nếu cố gọi API bắt đầu phiên khi `beds.operational_status = 'CLEANING'`, từ chối giao dịch và giữ nguyên trạng thái `CLEANING`.
- **Acceptance Criteria:**
  - *Given* giường `G07` vừa kết thúc điều trị lúc `09:10:00` và đang ở trạng thái `CLEANING` (chưa xác nhận vệ sinh xong);
  - *When* người dùng gọi lệnh bắt đầu điều trị ngay cho khách mới tại `G07` lúc `09:11:00`;
  - *Then* API trả về `409 Conflict` (`error.code = 'BED_AWAITING_CLEANUP'`), yêu cầu hoàn tất vệ sinh và đủ khoảng cách 2 phút trước khi nhận bệnh nhân mới.

### EC-15. Thêm giường mới nhưng không thêm máy và nhân viên
- **Expected Behavior:** Hệ thống cho phép quản trị viên tạo thêm giường `G11` mà không phải sửa code (`DSP-01`). Tuy nhiên:
  1. Các khách hàng cần `Điện châm` sẽ không thể xếp vào `G11` nếu không có máy rảnh gắn/điều sang `G11`.
  2. Nếu nhân sự hiện tại đã bão hòa `100%` công suất thao tác trực tiếp, màn hình Cấu hình & Báo cáo mô phỏng công suất hiển thị rõ thông báo phân tích nút thắt: **"Nút thắt hiện tại là Nhân sự / Máy điện châm — thêm giường G11 giúp tăng chỗ cho gói Xoa bóp/Cứu khi còn nhân viên rảnh, nhưng công suất gói Điện châm tăng 0 lượt nếu không bổ sung máy/nhân sự."**
- **Business Rule ID:** `DSP-01`, `SIM-04`, `BR-NEW-BOTTLENECK-EXPLAIN`.
- **Data Persisted:** Tạo bản ghi `beds(code = 'G11', admin_status = 'ACTIVE', operational_status = 'READY')` không gắn `station_device_assignments`; kết quả mô phỏng phản ánh đúng giới hạn nút thắt thực tế.
- **Acceptance Criteria:**
  - *Given* phòng khám có 10 máy, 5 nhân viên đang kín lịch `DIRECT` suốt ca, quản trị viên thêm giường `G11` và `G12` (không thêm máy, không thêm nhân viên);
  - *When* chạy tính toán công suất tối đa trong ngày cho gói `Điện châm + Cứu + Xoa bóp`;
  - *Then* hệ thống không tính tăng ảo công suất tỷ lệ thuận theo số giường (12 giường không vượt trần công suất của 5 nhân viên và 10 máy), đồng thời chỉ rõ tài nguyên đang thắt cổ chai là `STAFF_DIRECT`.

### EC-16. Ngừng sử dụng một giường đang có lịch
- **Expected Behavior:** Khi quản trị viên chọn ngừng hoạt động (`MAINTENANCE` hoặc `RETIRED`) cho giường `G08`:
  - **Nếu `G08` đang có bệnh nhân nằm (`IN_TREATMENT`):** hệ thống chuyển `admin_status = 'DRAINING'` (cho phép hoàn tất nốt ca đang nằm hoặc yêu cầu chuyển giường tường minh nếu giường hỏng vật lý ngay lập tức), đồng thời chặn mọi phân bổ mới.
  - **Nếu `G08` có các phiên dự kiến (`PLANNED`) trong tương lai của ca:** hệ thống liệt kê toàn bộ các phiên bị ảnh hưởng, yêu cầu tự động chuyển sang giường trống khác hoặc đưa về hàng đợi tái điều phối trước khi hoàn tất ngừng giường. Toàn bộ lịch sử các ca cũ của `G08` được giữ nguyên 100% (cấm `DELETE`).
- **Business Rule ID:** `BR-09`, `BR-23`.
- **Data Persisted:** `beds.admin_status = 'DRAINING' | 'MAINTENANCE' | 'RETIRED'`, `retired_at = now()`, cập nhật `bed_id` của các phiên `PLANNED`, ghi `audit_logs`.
- **Acceptance Criteria:**
  - *Given* giường `G08` đã có 50 phiên hoàn tất trong lịch sử và 2 phiên `PLANNED` lúc `10:00` và `10:45` hôm nay;
  - *When* Quản trị viên chuyển `G08` sang `RETIRED`;
  - *Then* hệ thống bắt buộc xử lý/tái phân bổ 2 phiên `PLANNED` trước khi đóng giường, không xóa dòng `G08` khỏi bảng `beds`, và báo cáo lịch sử vẫn truy xuất đầy đủ 50 phiên cũ của `G08`.

### EC-17. Người dùng không đủ quyền sửa cấu hình hoặc lịch
- **Expected Behavior:** Mọi request trái quyền (kể cả gửi trực tiếp qua `curl`/Postman bỏ qua giao diện React) bị chặn ngay tại tầng `PermissionsGuard` hoặc Use Case với mã `403 Forbidden`, không thay đổi bất kỳ dữ liệu nghiệp vụ nào, đồng thời **ghi vết sự kiện từ chối truy cập trái phép vào `audit_logs`** để phục vụ kiểm tra an ninh.
- **Business Rule ID:** `BR-01`, `NFR-04`, `NFR-06`.
- **Data Persisted:** `0` thay đổi trên bảng nghiệp vụ; thêm 1 dòng `audit_logs(action = 'UNAUTHORIZED_ATTEMPT', actor_id, target_endpoint, role_snapshot)`.
- **Acceptance Criteria:**
  - *Given* người dùng đăng nhập bằng tài khoản `FRONT_DESK` (Lễ tân) hoặc `PRACTITIONER` (Nhân viên điều trị);
  - *When* gọi trực tiếp API `PATCH /api/v1/scheduling-policies` (bật `allow_concurrent_moxibustion = true`) hoặc `POST /api/v1/dispatch/override`;
  - *Then* máy chủ trả về `403 Forbidden` (`error.code = 'INSUFFICIENT_PERMISSIONS'`), cấu hình/lịch giữ nguyên không đổi, và bảng `audit_logs` ghi nhận chính xác hành vi truy cập vượt quyền.

---

## 3. Chiến Lược Kiểm Thử Tự Động 3 Tầng (Áp Dụng Khuôn Mẫu `E:\travel-agent`)

Kế thừa trực tiếp tổ chức kiểm thử sạch của `E:\travel-agent` (`tests/unit` tách biệt hoàn toàn khỏi `tests/integration`), bộ kiểm thử của `ClinicFlow` được thiết kế như sau:

| Tầng kiểm thử | Thư mục & Công cụ | Phạm vi bắt buộc | Mục tiêu tốc độ & Độ phủ |
|---|---|---|---|
| **1. Domain & Application Unit Tests** | `tests/unit/{domain,application,bootstrap}/` · `Vitest` + In-memory Fake `UnitOfWork` (không cần Docker/DB) | - 100% quy tắc thời gian: 3 thủ thuật, bước `Closeout`, đệm `1 phút` & `2 phút`, Scenario A vs Scenario B, giới hạn `MaxConcurrentMonitoredPatients`, chặn tràn ca sáng sang ca chiều, ưu tiên `Continuity`.<br>- Replay tất định (Deterministic Replay) toàn bộ kịch bản mô phỏng `SIM-01..05` (gồm cả `9 vs 10 giường` và `5–10 nhân viên`).<br>- Kiểm thử ranh giới Clean Architecture (`domain` không import `nestjs`/`pg`). | Chạy toàn bộ `< 3 giây`; độ phủ nhánh logic lập lịch `>= 95%`. |
| **2. Database & API Integration Tests** | `tests/integration/{repositories,http}/` · `Vitest` + `Supertest` + **PostgreSQL 18 thật** (`docker-compose.yml`) | - Toàn bộ 17 tình huống ngoại lệ `EC-01..EC-17` qua HTTP API thật.<br>- **Concurrency Torture Test:** bắn đồng thời `50` HTTP requests song song tranh chấp cùng 1 giường/máy/nhân viên -> chứng minh `EXCLUDE USING gist` chỉ cho đúng `1` request thắng, `0` bản ghi chồng lấn.<br>- Kiểm thử `Idempotency-Key`, `Optimistic Lock (version)`, thu hồi phiên tức thời (`token_version`), ma trận RBAC 6 vai trò và tính bất biến của `audit_logs` (`UPDATE/DELETE` bị PostgreSQL từ chối). | Chạy trong CI `< 45 giây`; `100%` endpoint có test quyền `200/401/403/409`. |
| **3. End-to-End Operational Smoke Tests** | `tests/e2e/` · `Playwright` | - Kịch bản vận hành trọn vẹn 1 ca sáng mẫu: Tiếp nhận khách mới (qua bàn khám 5p) + khách tái khám -> Bàn điều phối -> Dashboard 3 nhóm (`Đang điều trị / Sẵn sàng / Đang vệ sinh`) -> Cảnh báo quá giờ rút kim -> Xác nhận vệ sinh -> Xem báo cáo KPI cuối ca. | Chạy trước mỗi lần đóng gói Release (`G6`). |
