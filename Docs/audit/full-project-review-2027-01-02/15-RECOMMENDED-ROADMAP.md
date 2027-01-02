# 15 — LỘ TRÌNH KHẮC PHỤC & TRIỂN KHAI SAU KIỂM TOÁN (RECOMMENDED 7-STAGE ROADMAP)

- **Chuyên gia chủ trì:** `AGENT 03 (Senior PM)` & `Lead Auditor`
- **Nguyên tắc xây dựng lộ trình:** Sắp xếp nghiêm ngặt theo **mức độ rủi ro chặn triển khai và phụ thuộc thực tế**; **không đề xuất bất kỳ tính năng mới nào ngoài phạm vi bài toán cốt lõi của phòng khám**; đóng băng phạm vi các chức năng đã hoãn (Ảnh CCCD thật, Vật tư y tế, Tính lương/Hoa hồng, Thu ngân).

---

## TỔNG QUAN 7 GIAI ĐOẠN TRIỂN KHAI (`~3,5 – 5,5 TUẦN LỊCH` · `P50 = 30,5` / `P90 = 47,5` NGÀY CÔNG)

### Giai đoạn 1 — Xử lý lỗi nghiêm trọng chặn kiến trúc & phân quyền (`Ngày 1 – 4` · `P50: 5,0` / `P90: 7,5` ngày công)
- **Mục tiêu:** Mở khóa khả năng vận hành trọn vẹn cả 7 module trên máy chủ HTTPS từ xa mà không làm hở quyền lâm sàng.
- **Hạng mục thực hiện:**
  1. **`FIND-001` (`P0`):** Xóa toàn bộ quyền ghi lâm sàng (`exam:*`, `diagnosis:*`, `order:verify`, `execution:*`, `course:close`) khỏi mảng `desk` trong `permissions.ts`; mở phiên trình duyệt `BrowserTokens` cho `OWNER`/`ADMIN` trên `webAccessRouter` (`local === undefined`) và gắn đầy đủ các tuyến Hệ thống, Danh mục, Nguồn lực/Lịch trực, Báo cáo ngày/Ra viện/KPI/Giá trị dịch vụ & Nhật ký kiểm toán.
  2. **`FIND-004` (`P1`):** Gỡ xung đột khóa chéo `W5A` để Bác sĩ phụ trách hồ sơ khi tắt phòng Hồ sơ riêng (`dedicatedRecords = false`) dùng được đầy đủ đối soát `W9` và xuất kỳ 7 ngày.
  3. **`FIND-005` (`P1`) & `FIND-016`/`FIND-017` (`P2`):** Bỏ cấm XOR `!!roles.length === !!grants.length` (cho phép Chủ phòng khám kiêm Bác sĩ chuyển ngữ cảnh trên 1 tài khoản), thêm kiểm `!!link` cho `GUIDE` trong `selectPosition()`, bền hóa khóa ký JWT qua restart và chuyển vị trí mượt không reload trang.
- **Tiêu chí thoát (Exit Gate 1):** Bộ test HTTP/Playwright chạy ở chế độ **`local === undefined`** đạt 100% cho cả 6 vị trí lẫn `OWNER`/`ADMIN`.

---

### Giai đoạn 2 — Tối ưu thuật toán điều phối ca đông & chồng pha đa thủ thuật *(Chạy song song GĐ 1 — `Ngày 1 – 3` · `P50: 3,5` / `P90: 5,5` ngày công)*
- **Mục tiêu:** Đảm bảo thuật toán điều phối hoạt động trơn tru ở đúng quy mô thực tế 9 giường, 6–9 nhân viên và đơn 2–4 thủ thuật.
- **Hạng mục thực hiện:**
  1. **`FIND-002` (`P1`):** Cắt tỉa lớp tương đương nhân viên rảnh theo pha trong `staffed()` (`generate.ts`) và tách trần phương án theo từng lượt (`perVisitOptionsLimit`) để ngăn nổ tổ hợp $N_{\text{staff}}^4$ đốt cạn `candidates = 10.000` ở Bệnh nhân #1.
  2. **`FIND-007` (`P1`):** Tổng quát hóa logic lồng pha `runWithDirect` trong `generate.ts:60` và `validate.ts:51` cho đơn có $k \ge 2$ thủ thuật (ví dụ `Điện châm + Cứu + Xoa bóp`) và lượt có khám đầu.
  3. **`FIND-010` (`P2`):** Bổ sung máy lưu động `PORTABLE_POOL` (kèm thời gian di chuyển `p.move`) vào `gapFinder()` (`gaps.ts:65`).
- **Tiêu chí thoát (Exit Gate 2):** Chạy lại `scheduling-audit-benchmark.mjs` đạt `36/36` bệnh nhân hoàn tất trên cả `S01..S05` (`5 → 9 NV`), `OPT-2` xếp thành công trong `50 phút`, `OPT-5` báo `>= 1` khoảng trống, `0` vi phạm ràng buộc cứng.

---

### Giai đoạn 3 — Hoàn thiện nghiệp vụ cốt lõi, tuân thủ YHCT & chuẩn hóa UI/UX thực địa (`Ngày 5 – 9` · `P50: 6,5` / `P90: 9,5` ngày công)
*(Lưu ý điều chỉnh thứ tự theo phụ thuộc thực tế: Đưa bước chuẩn hóa UX thực địa & khớp mẫu HIS cũ lên TRƯỚC UAT để nhân viên phòng khám nghiệm thu đúng giao diện gọn cuối cùng).*
- **Hạng mục thực hiện:**
  1. **Làm việc 90 phút với Chủ phòng khám & Bác sĩ phụ trách chuyên môn:** Chốt 10 câu hỏi trong `16-BUSINESS-QUESTIONS.md`, thu thập mẫu màn hình ẩn danh của phần mềm HIS/BHYT cũ (`1.16/8.15`) và ký bảng kỹ thuật – chứng chỉ theo `QĐ 486/QĐ-BYT`.
  2. **`FIND-008` (`P1`):** Bổ sung trường `Số CCHN/GPHN` & phạm vi chuyên môn vào nhân sự, đổi nhãn hiển thị vị trí `TECHNICIAN` thành `Thực hiện thủ thuật` và cho phép cấu hình nhãn `Kết thúc đợt điều trị` cho cơ sở ngoại trú.
  3. **`FIND-003` (`P1`) & `FIND-012` (`P2`):** Bỏ bắt gõ văn bản khi hoàn tất sớm trong dung sai `<= 3 phút` (dùng chip lý do 1 chạm), bỏ khóa đứng chờ 120s nút `Xác nhận sạch`, thêm nút *"Khách không làm mục này hôm nay"* và thêm **PIN 4–6 số đổi nhanh người thực hiện** trên máy phòng dùng chung.
  4. **`FIND-006` (`P1`):** Thêm **Bảng đối soát `W9` toàn ngày** (>80 ca/ngày) có đủ `Mã máy`, `Số CCHN`, `Mã ICD`, copy không khóa popup và xác nhận 1 chạm ở cấp Lượt-Ngày.
  5. **`FIND-013`, `FIND-014`, `FIND-015`, `FIND-020`, `FIND-021`:** Gộp xác nhận lâm sàng ngày 21 tại chỗ cho ca 1 bác sĩ; cho Điều phối tick nhân viên đồng ý tăng ca; cung cấp 6 gói mẫu quyền bật sẵn; chuẩn hóa vùng chạm `>= 44×44 px` trên mobile `/worklist` và ẩn `/simulation`.
- **Tiêu chí thoát (Exit Gate 3):** 1 ca kết hợp của KTV `<= 5` chạm (`0` gõ chữ); đối soát 80 ca `W9` `<= 80` cú nhấp xác nhận; `0` nút `< 44px` trên `/worklist` di động.

---

### Giai đoạn 4 — Dựng hạ tầng VPS đích, xác thực thiết bị di động & kho M365 OneDrive thật *(Chạy song song cuối GĐ 3 — `Ngày 7 – 11` · `P50: 4,5` / `P90: 7,5` ngày công)*
- **Hạng mục thực hiện:**
  1. Dựng VPS Linux riêng của khách hàng (`4 vCPU, 16 GB RAM, 200+ GB NVMe`), cài đặt sạch qua `verify.mjs` & `site.mjs` (`1.18, 8.1, 8.2, 8.6`).
  2. **`FIND-009` (`P1`):** Chuyển xác thực thiết bị di động sang **HTTPS TLS 1.3 chuẩn cổng `443` + Device Approval Cookie** do Owner duyệt trong `/sessions` + 2FA cho `OWNER`/`ADMIN` (`1.11, 8.21`).
  3. Cài đặt cron sao lưu `00:00` giờ Việt Nam, kết nối thư mục cô lập trên **Microsoft 365 OneDrive tổ chức thật**, đẩy bản nền + chuỗi WAL mã hóa và **diễn tập Chủ phòng khám tự mở khóa phục hồi trên một máy Linux độc lập đạt `OPS-05`** (`8.7, 8.8, 8.9, 8.10, 8.22, 8.23, 8.24`).
- **Tiêu chí thoát (Exit Gate 4):** Biên bản diễn tập phục hồi độc lập từ OneDrive tổ chức thật đạt `RPO <= 15 phút`, `RTO <= 30 phút`.

---

### Giai đoạn 5 — Đo tải đích & UAT trực tiếp với khách hàng (đại diện 6 vị trí) (`Ngày 12 – 15` · `P50: 4,0` / `P90: 6,5` ngày công)
- **Hạng mục thực hiện:**
  1. Đo thăm dò tải lần 1 trên VPS khách hàng → Chủ dự án ký duyệt ngưỡng NFR (`1.2, 1.6`) → chạy lượt đo nghiệm thu độc lập 20 phiên đồng thời + sao lưu nền (`8.11, 8.12, 1.17`).
  2. Kiểm thử thực tế trên PC quầy + đầu đọc QR thẻ giả (`1.14`) + điện thoại iPhone/Android vật lý qua 2 mạng (Wi-Fi cơ sở & 4G di động): rút mạng, đổi mạng, thu hồi phiên, tranh chấp giường (`6.11, 7.41, 8.13, 8.15, 8.16, 8.19, 8.20, 8.25`).
  3. Đại diện thực sự của cả **6 vị trí vận hành + Chủ phòng khám** trực tiếp chạy ca UAT xuyên suốt (`8.14`), 4 ca ngoại lệ (`9.3`) và đo thực tế **Quy tắc 3 giây**.
- **Tiêu chí thoát (Exit Gate 5):** Đủ chữ ký tươi trên biên bản UAT của 6 vị trí & Chủ phòng khám; `0` lỗi `P0/P1` mở.

---

### Giai đoạn 6 — Vận hành Pilot tại phòng khám (`1 – 2 tuần làm việc` · `P50: 5,0` / `P90: 8,0` ngày công giám sát)
- **Hạng mục thực hiện:**
  1. Ban hành thông báo bảo vệ dữ liệu cá nhân tại quầy tiếp nhận (`NĐ 356/2025/NĐ-CP`) và in sẵn tập phiếu giấy dự phòng mất mạng (`POS-24-S6`).
  2. Mở vận hành thật ở chế độ Điều phối **`Gợi ý (RECOMMEND_ONLY)`** theo đúng `1.9A`.
  3. Theo dõi sát tối thiểu **5–10 ngày làm việc liên tiếp** (bao gồm ít nhất **1 kỳ xuất hồ sơ 7 ngày thực tế**), đối soát cuối mỗi ngày giữa Báo cáo ngày, Giá trị dịch vụ `1.17A` và dữ liệu đã nhập sang phần mềm HIS cũ qua `W9`, đồng thời kiểm tra tự động cron `00:00` + WAL OneDrive mỗi sáng.
- **Tiêu chí thoát (Exit Gate 6):** Khớp 100% số lượt, số buổi, người thực hiện và giá trị dịch vụ trong suốt kỳ Pilot; `KPI-06 (KTV tự bấm đúng lúc) >= 90%`, `KPI-07 (đối soát W9 cuối ngày) >= 95%`.

---

### Giai đoạn 7 — Họp cổng G6, Cắt chuyển Production & Bàn giao giám sát G7 (`1 – 2 ngày` · `P50: 2,0` / `P90: 3,0` ngày công)
- **Hạng mục thực hiện:**
  1. Chạy `npm run review:scope`, cố định gói phát hành candidate SHA-256 và họp Hội đồng ký quyết định **GO tại cổng G6 (`9.4`)**.
  2. Cắt chuyển Production chính thức (`9.5`), kiểm tra đối khớp danh mục/tài khoản/đợt đang mở, xem xét bật `AUTO_ASSIGN` nếu thông số thời lượng pha đã ổn định.
  3. Thực hiện smoke test hậu triển khai **G7 (`9.6`)**, bàn giao sổ tay vận hành sự cố, quy trình lưu giữ khóa khôi phục độc quyền của Chủ phòng khám và lịch diễn tập khôi phục bản sao định kỳ hằng quý.
