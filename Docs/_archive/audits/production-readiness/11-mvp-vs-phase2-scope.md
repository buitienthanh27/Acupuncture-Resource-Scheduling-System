# 11. MVP vs Phase 2 Scope Control & Anti-Overengineering Review

## 1. Nguyên Tắc Kiểm Soát Phạm Vi Cho Phòng Khám Châm Cứu Đơn Lẻ

Mục tiêu cốt lõi của Chủ phòng khám là **vận hành trơn tru 9–10 giường điều trị trong hai ca sáng/chiều, xóa bỏ tình trạng trùng lịch giường/máy/nhân viên, rút ngắn thời gian giường bỏ trống và nắm bắt được năng suất thực tế hằng ngày** bằng một phần mềm **đơn giản, dễ dùng, chi phí bảo trì thấp**.

Bất kỳ thành phần kỹ thuật hay tính năng nghiệp vụ nào làm chậm ngày đưa hệ thống vào chạy thử thực tế (Pilot) mà không trực tiếp giải quyết bài toán điều phối tài nguyên hoặc an toàn dữ liệu đều cần được loại bỏ hoặc dời sang Phase 2.

---

## 2. Đánh Giá Trực Diện 7 Hạng Mục Chống Overengineering (Section 11 Audit)

| STT | Hạng mục đánh giá | Phân loại phạm vi | Phân tích Chi phí vs Giá trị kinh doanh thực tế tại phòng khám | Quyết định kiến trúc cụ thể |
|---:|---|---|---|---|
| 1 | **AI Scheduling (Lập lịch bằng Trí tuệ nhân tạo / LLM / Học máy)** | **Out of Scope (Loại bỏ)** | **Chi phí rất cao, rủi ro mất an toàn:** LLM/ML không đảm bảo tính tất định (determinism), tốn chi phí API/GPU, khó giải thích vì sao xếp giường này mà không xếp giường kia, và có nguy cơ "ảo giác" vi phạm quy tắc y khoa.<br>**Giá trị tăng thêm = 0** cho quy mô 9–20 giường với 3 thủ thuật có thời lượng xác định. | Cấm dùng AI/LLM trong bộ điều phối. Dùng thuật toán tất định 100% có giải thích lý do rõ ràng. |
| 2 | **Complex Optimization Engine (Bộ giải quy hoạch nguyên MILP / CP-SAT toàn cục phức tạp)** | **Phase 2 (Trì hoãn có điều kiện)** | **Chi phí trung bình–cao:** Tích hợp OR-Tools/CP-SAT đòi hỏi mô hình hóa biến nhị phân phức tạp, khó debug khi ca thực tế liên tục biến động (khách đến muộn, làm trễ 3 phút).<br>**Giá trị MVP:** Với 9–10 giường, thuật toán **Rolling-Horizon Deterministic Lookahead + Hard Constraint Validator** chạy trong `< 50ms` đã đạt gần tối ưu và dễ hiểu tuyệt đối với Điều phối viên. | **MVP:** Dùng Deterministic Lookahead + Lexicographic Ranking (`SIM-05` có thêm `Continuity`). Chỉ xét CP-SAT ở Phase 2 nếu phòng khám mở rộng `> 30 giường` và lịch đặt hẹn trước cả tuần. |
| 3 | **Microservices Architecture (Kiến trúc vi dịch vụ)** | **Out of Scope (Loại bỏ)** | **Chi phí cực cao, tự gây lỗi:** Tách dịch vụ làm phát sinh giao dịch phân tán (Saga/Outbox), độ trễ mạng, vận hành Kubernetes/Docker Swarm nặng nề cho đội ngũ 1 lập trình viên.<br>**Giá trị kinh doanh = Âm** (tăng rủi ro đặt trùng giường do eventual consistency). | Giữ nghiêm ngặt **1 Modular Monolith duy nhất** (`src/backend`) + **1 PostgreSQL database** theo `DEC-TECH-001` và `AGENTS.md`. |
| 4 | **Multi-tenant SaaS (Đa tổ chức / Chuỗi nhiều phòng khám trên cùng hệ thống)** | **Out of Scope (Loại bỏ)** | **Chi phí cao:** Phải gắn `tenant_id` và Row-Level Security lên mọi bảng, mọi index `tstzrange`, mọi báo cáo và luồng phân quyền.<br>**Giá trị hiện tại = 0** vì khách hàng đang vận hành **1 phòng khám duy nhất**. (Bảng `Clinic` trong `Entities_36` là dư thừa). | Bỏ `tenant_id` và bảng `Clinic` đa chi nhánh khỏi MVP. Khi nào khách hàng mở cơ sở 2 thực sự mới đánh giá triển khai instance riêng hoặc mở rộng sau. |
| 5 | **Full Financial / Billing / Accounting System (Kế toán, Thu ngân, BHYT, Hóa đơn điện tử, Kho dược)** | **Out of Scope (Loại bỏ)** | **Chi phí rất lớn & rủi ro pháp lý thuế/BHYT:** Xây dựng hệ thống viện phí/hóa đơn điện tử tốn gấp 3–5 lần thời gian làm bộ điều phối giường, làm loãng hoàn toàn mục tiêu dự án. | Giữ đúng biên giới `DEC-PRODUCT-001`: không làm thu ngân, tính lương, công nợ hay quản lý kho kim/ngải cứu trong ClinicFlow. |
| 6 | **Full EMR / HIS (Bệnh án điện tử, Chẩn đoán ICD-10, Kê đơn thuốc Đông–Tây y)** | **Out of Scope (Loại bỏ)** | **Chi phí cực lớn & vướng thẩm định Thông tư bệnh án điện tử:** Phòng khám đã có phần mềm khám riêng; biến ClinicFlow thành EMR sẽ khiến bác sĩ phải nhập liệu 2 nơi. | Chỉ lưu `PatientRef`, `TreatmentCourse`, `InitialExamination` (xác nhận đủ điều kiện & chọn gói 5p) và `TreatmentOrder` (chỉ định thủ thuật phục vụ xếp trạm). |
| 7 | **Unrelated Admin Modules & Hạ tầng kỹ thuật dư thừa (36 bảng DAG Rule Engine, Redis, LGTM Observability Stack)** | **Out of Scope / Phase 2** | - Mô hình **36 bảng** (`StepDependency` đồ thị DAG tùy ý, JSON `ConstraintRule` engine) trong `XLSX`/`PDF` quá phức tạp so với chuỗi bước tuần tự + cờ Scenario B.<br>- Hạ tầng tham chiếu từ `E:\travel-agent` có **Redis, LiteLLM, Qdrant, OpenTelemetry + Prometheus + Loki + Tempo + Grafana (6+ containers)** phục vụ AI Agent tải lớn — hoàn toàn thừa cho phòng khám 10 giường! | - Thu gọn CSDL từ 36 bảng về **17 bảng chuẩn hóa**.<br>- Kế thừa **cấu trúc Clean Architecture 5 tầng của `E:\travel-agent`**, nhưng hạ tầng runtime chỉ giữ **`Node.js/NestJS + PostgreSQL 18 + Caddy/Nginx`** (0 Redis, 0 Broker, 0 AI stack). |

---

## 3. Phân Loại Chi Tiết Danh Mục Tính Năng: Mandatory MVP vs Phase 2 vs Out of Scope

Đối chiếu toàn bộ yêu cầu khách hàng và 35 User Stories hiện có trong `Docs/requirements/product-backlog.md`:

### 3.1. Nhóm `Mandatory MVP` (Bắt buộc hoàn thành để vận hành thực tế an toàn & hiệu quả)
1. **Quản lý Danh mục & Tài nguyên Động (`OC-02`):**
   - Quản lý Giường (`beds` — hỗ trợ 9, 10 hoặc $N$ giường + 1 bàn khám riêng `EXAM-01`), Máy điện châm (`machines`), gắn/thay máy theo trạm (`station_device_assignments`) giữ nguyên lịch sử khi bảo trì/ngưng dùng.
   - Quản lý Nhân sự (`employees`), Chứng chỉ theo thủ thuật (`employee_qualifications`), Lịch trực 2 ca (`07:30–11:30`, `13:30–17:00`) và ghi nhận vắng mặt/nghỉ đột xuất (`staff_unavailabilities`).
   - Danh mục 3 Thủ thuật cốt lõi (có bước `Closeout` rút kim cho Điện châm), 7 Gói dịch vụ chuẩn (`PKG-01..07`), và Cấu hình chính sách điều phối có phiên bản (`scheduling_policies`: đệm `1p`/`2p`, Scenario A/B có khóa phê duyệt chuyên môn, trần giám sát máy, quy tắc chặn tràn cuối ca).
2. **Tiếp nhận, Liệu trình & Khám ban đầu (`OC-03`):**
   - Thêm/sửa/tra cứu nhanh người bệnh tại quầy (`<= 3 bước`), tự động nhận diện khách mới (buổi 1) vs khách tái khám trong `TreatmentCourse` (ví dụ buổi `4/10`).
   - Hàng đợi & xác nhận **Khám ban đầu 5 phút** tại bàn khám riêng cho buổi đầu liệu trình; đối chiếu chỉ định gói thủ thuật cho các buổi tiếp theo; đưa vào hàng đợi điều phối `QUEUED_FOR_BED`.
3. **Điều phối Tự động / Thủ công & Chống Xung đột Tuyệt đối (`OC-04`):**
   - Bộ điều phối `Auto-Dispatch` (hỗ trợ cả 2 chế độ: *Gợi ý để Điều phối viên bấm duyệt* hoặc *Tự động chốt*, cấu hình được theo `DEC-PRODUCT-013`), tích hợp ưu tiên kỹ thuật viên quen (`Continuity`).
   - Khóa chống đặt trùng tuyệt đối bằng `PgUnitOfWork` + PostgreSQL `EXCLUDE USING gist` trên `resource_reservations` + `Optimistic Locking` + `Idempotency-Key`.
   - Điều phối thủ công / Ghi đè (`Manual Override` & `Overtime Override`) bắt buộc chọn lý do.
4. **Dashboard Trạm Điều Trị 3 Nhóm & Thực Thi Tại Giường (`OC-05`):**
   - Màn hình chính chia đúng **3 khu vực trực quan: `Đang điều trị` – `Sẵn sàng` – `Đang vệ sinh`**, hiển thị Giường, Máy, Nhân viên trực/giám sát, Bệnh nhân, Thủ thuật hiện tại và đồng hồ đếm ngược.
   - Xác nhận thủ công bắt buộc tại các mốc an toàn: *Bắt đầu -> Kết thúc chạy máy & Rút kim (`Closeout`) -> Hoàn tất thủ thuật -> Đã vệ sinh xong giường*.
   - Cảnh báo nổi bật khi đến giờ/quá giờ rút kim; xử lý đổi máy hỏng giữa ca (`EC-09`) và bàn giao khi nhân viên vắng đột xuất (`EC-10`).
5. **Bảo mật, Phân quyền 6 Vai trò, Báo cáo KPI Cốt lõi & Dự phòng (`OC-06`):**
   - Đăng nhập bảo mật phía máy chủ (Argon2id + HttpOnly Session Cookie), Action RBAC cho 6 vai trò (hỗ trợ kiêm nhiệm), `audit_logs` bất biến.
   - Bộ báo cáo vận hành hằng ngày & 11 Business KPIs (`BKPI-01..11`) + màn hình tính thử công suất khi thay đổi số giường/máy/nhân viên (`9 vs 10 giường`, `5..10 nhân viên`).
   - Sao lưu `pg_dump` tự động 2 lần/ngày + nút in nhanh danh sách ca trực/liệu trình ra giấy A4 dự phòng mất điện + chế độ nhập bù sau sự cố (`Retroactive Backfill`).

---

### 3.2. Nhóm `Phase 2` (Hoãn lại sau khi MVP chạy ổn định 4–8 tuần tại phòng khám)
Việc tách các tính năng dưới đây sang Phase 2 giúp **tiết kiệm khoảng 25–30% khối lượng lập trình ban đầu** mà không ảnh hưởng tới vận hành hằng ngày:
1. **Đồng bộ tự động / Import lô nhiều file phức tạp từ phần mềm khám ngoài (`US-INT-02`, `US-INT-03`):**
   - *Lý do hoãn:* Hiện chưa có tài liệu API hay mẫu file xuất cố định của phần mềm khám ngoài (`Open Q` tích hợp). Trong MVP, Lễ tân tra cứu khách tái khám chỉ mất `3 giây` (vì khách đi theo liệu trình 10–15 ngày đã có sẵn trong ClinicFlow từ buổi 1!), hoặc dùng 1 mẫu CSV danh sách bệnh nhân đơn giản duy nhất lúc khởi tạo ban đầu.
2. **Đóng gói Hồ sơ Kiểm định / Thanh tra định kỳ có chữ ký số/checksum (`US-RPT-04`, `US-RPT-05`):**
   - *Lý do hoãn:* Trong MVP đã có bảng `audit_logs` bất biến và xuất báo cáo CSV vận hành chuẩn; tính năng đóng gói ZIP đối soát chuyên sâu chỉ cần ở giai đoạn mở rộng quản trị.
3. **Đặt lịch hẹn trước nhiều ngày theo khung giờ cụ thể cho khách quen & Nhắc lịch SMS/Zalo:**
   - *Lý do hoãn:* Hiện tại khách đến trong khung ca làm việc và được điều phối động theo thực tế; khi phòng khám muốn phân tải khách hẹn giờ cố định từ hôm trước mới cần mở thêm phân hệ Đặt hẹn trước (`Pre-booking Calendar`).
4. **Bộ tối ưu hóa toàn cục nâng cao (CP-SAT Re-optimizer toàn ca) & Phân tích xu hướng dài hạn theo quý/năm:**
   - *Lý do hoãn:* Chỉ triển khai khi dữ liệu lịch sử thực tế sau 2–3 tháng vận hành chứng minh heuristic tất định còn dư địa cải thiện đáng kể.

---

### 3.3. Nhóm `Out of Scope` (Không đưa vào dự án trừ khi ký hợp đồng bài toán mới)
- Bệnh án điện tử (EMR), chẩn đoán bệnh, kê đơn thuốc, quản lý phác đồ huyệt vị chi tiết.
- Kế toán viện phí, thu ngân, thanh toán bảo hiểm y tế, tính lương/hoa hồng tự động phức tạp, quản lý tồn kho vật tư y tế.
- Quản lý đa chi nhánh (Multi-clinic / Multi-tenant), ứng dụng di động riêng cho bệnh nhân tự đặt giường, AI chatbot tư vấn sức khỏe.
