# 03 — TIẾN ĐỘ DỰ ÁN, ĐƯỜNG GĂNG, NỢ KỸ THUẬT & QUẢN TRỊ RỦI RO

- **Chuyên gia chủ trì:** `AGENT 03 — Senior Project Manager (PM)`
- **Mốc kiểm toán:** `HEAD = 3cbf202` (`main`, sạch 100%, ngày `2027-01-02`)
- **Tham chiếu đối chứng:** `openspec/changes/*/tasks.md`, `Docs/process/current.md`, `Docs/process/oc07-gates-local.md`, `Docs/process/evidence/oc07-42-local.md`, [risk-register.csv](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/risk-register.csv).

---

## 1. TIẾN ĐỘ THỰC TẾ SO VỚI CHECKLIST OPENSPEC

### 1.1. Bảng kiểm kê mức độ hoàn thành toàn dự án tại `HEAD = 3cbf202`

| Gói OpenSpec | Tổng đầu việc | Đã đánh dấu `[x]` | Còn mở `[ ]` | Tỷ lệ danh nghĩa | Đánh giá độ chín thực tế của PM |
| --- | ---: | ---: | ---: | ---: | --- |
| `OC-01` Local Foundation | 33 | 33 | 0 | 100,0% | Nền tảng DB/Transaction hoàn chỉnh; vỏ Electron đã ngừng mở rộng. |
| `OC-02` Resources & Catalog | 50 | 50 | 0 | 100,0% | Hoàn chỉnh logic miền; cần thêm trường Số CCHN/GPHN (`FIND-008`). |
| `OC-03` Course Intake & Exam | 66 | 66 | 0 | 100,0% | Hoàn chỉnh toàn vẹn đếm buổi & phiên bản chỉ định. |
| `OC-04` Configurable Dispatch | 66 | 66 | 0 | 100,0% | Đúng ràng buộc cứng (0 vi phạm), nhưng suy giảm thông lượng ở ca `>= 6` NV (`FIND-002`). |
| `OC-05` Station Execution | 53 | 53 | 0 | 100,0% | Backend chuẩn xác; UX tại giường KTV còn nhiều bước bấm (`FIND-003`). |
| `OC-06` Security, Reporting & Ops | 88 | 83 | **5** | 94,3% | **5 mục mở (`6.27, 6.28, 6.30, 6.32, 7.1`) thuộc kiến trúc Windows 11 offline & Cloudinary cũ** — thực chất đã bị thay thế bởi `OC-07`. |
| `OC-07` Multi-Workstation Web | 260 | 218 | **42** | 83,8% | **83,8% là tiến độ kiểm chứng kỹ thuật trên 1 PC phát triển.** `0/34` mục hạ tầng đích/thiết bị thật/UAT hiện trường được đóng. |
| **TỔNG CỘNG** | **616** | **569** | **47** | **92,4%** | **Độ sẵn sàng kỹ thuật local ~85%, nhưng Độ sẵn sàng triển khai phòng khám thật hiện ở mức ~62% (chặn bởi `FIND-001` và 42 mục hiện trường).** |

### 1.2. Phân rã chính xác 42 đầu việc còn mở của `OC-07`
Theo đối chiếu giữa `tasks.md` và `Docs/process/evidence/oc07-42-local.md:10-21`:
1. **Nhóm A — Chốt nghiệp vụ, tải & mẫu thực tế với cơ sở (`10` mục):** `1.2, 1.3, 1.4, 1.5, 1.6, 1.11, 1.13, 1.16, 1.19, 5.3`.
2. **Nhóm B — Thiết bị thật, 2 mạng độc lập, đo NFR & UAT 6 vị trí (`10` mục):** `6.11, 7.41, 8.11, 8.12, 8.13, 8.14, 8.16, 8.19, 8.25, 9.3`.
3. **Nhóm C — Hạ tầng VPS khách hàng, HTTPS, M365 OneDrive tổ chức & PITR độc lập (`14` mục):** `1.18, 8.1, 8.2, 8.3, 8.4, 8.6, 8.7, 8.8, 8.9, 8.10, 8.21, 8.22, 8.23, 8.24`.
4. **Nhóm D — Mục hỗn hợp chờ thiết bị quầy / mẫu ẩn danh / đối soát đích (`5` mục):** `1.14, 1.17, 1.20, 8.15, 8.20`.
5. **Nhóm E — Cổng xét duyệt phát hành & hậu kiểm (`3` mục):** `9.4` (G6), `9.5` (Triển khai), `9.6` (G7).

> **Nhận định thẳng thắn của PM:** Đội phát triển rất trung thực khi không dùng kết quả giả lập trên 1 máy để tự tick đóng 42 mục thực địa này. Tuy nhiên, việc chạy lặp lại quá nhiều vòng kiểm chứng G5 local và tối ưu vi mô trên máy phát triển trong khi **chưa nối Web Admin/Báo cáo lên listener HTTPS đích (`FIND-001`)** và **chưa lấy mẫu phần mềm HIS cũ từ khách hàng (`1.16/8.15`)** đang tạo ra hiện tượng *"xanh cục bộ, nghẽn đường găng"*.

---

## 2. PHỤ THUỘC GIỮA CÁC ĐẦU VIỆC & ĐƯỜNG GĂNG (CRITICAL PATH)

```mermaid
flowchart LR
    A["Chặng 1: Vá Blocker Mã nguồn\n(FIND-001, 002, 004, 005, 007, 008)"] --> B["Chặng 2: Làm việc với Phòng khám\n(Chốt D01-D12, QĐ 486, Mẫu HIS W9,\nNgưỡng tải 1.2/1.6)"]
    A --> C["Chặng 3: Hạ tầng Đích\n(VPS Linux riêng + HTTPS 443 +\nM365 OneDrive thật + Diễn tập PITR 8.24)"]
    B --> D["Chặng 4: Tinh chỉnh UX Thực địa\n(KTV PIN/Dung sai FIND-003,\nBảng W9 ngày FIND-006)"]
    C --> E["Chặng 5: Đo NFR Đích & UAT 6 Vị trí\n(PC + iOS/Android qua Wi-Fi & 4G,\nKý biên bản 8.14 & 9.3)"]
    D --> E
    E --> F["Chặng 6: Hội đồng G6 (9.4)\n& Pilot 1-2 tuần tại Phòng khám"]
    F --> G["Chặng 7: Cắt chuyển (9.5)\n& Bàn giao G7 (9.6)"]
```

### 2.1. Các hạng mục đang trực tiếp cản trở nghiệm thu (Acceptance Blockers)
1. **Blocker kỹ thuật số 1 (`FIND-001` — `P0`):** Nếu đưa bản dựng hiện tại lên VPS Linux, Chủ phòng khám không thể mở trình duyệt để quản lý nhân sự, đánh dấu ai đi làm/nghỉ trong ca, sửa danh mục hay xuất báo cáo ngày.
2. **Blocker thuật toán ca đông (`FIND-002`, `FIND-007` — `P1`):** Phòng khám thực tế có 7–9 nhân sự làm thủ thuật và nhiều đơn kết hợp 2–3 thủ thuật; để nguyên `solve.ts` sẽ gây hiện tượng còn giường/người rảnh mà thuật toán báo hết ngân sách `10.000` phương án.
3. **Blocker phụ thuộc bên ngoài (External Dependencies):**
   - Mẫu giao diện/trường dữ liệu ẩn danh của phần mềm HIS/BHYT cũ tại cơ sở (`UBQ-03` → chặn `1.14, 1.16, 8.15`).
   - Biên bản xác nhận chuyên môn của Bác sĩ phụ trách phòng khám (`UBQ-01, UBQ-02` → chặn `1.4, 1.5, 1.20`).
   - Cấp VPS Linux riêng của khách hàng và thư mục M365 OneDrive tổ chức thật (`UBQ-07` → chặn `8.1..8.10, 8.21..8.24`).

### 2.2. Các luồng công việc có thể chạy song song ngay lập tức
- **Luồng Kỹ thuật Backend/Scheduling (Đội Dev):** Sửa `FIND-001` (nối Web Admin/Danh mục/Báo cáo lên HTTPS từ xa), `FIND-002`/`FIND-007`/`FIND-010` (cắt tỉa bộ giải & `gapFinder`), `FIND-004`/`FIND-005`/`FIND-016` (RBAC).
- **Luồng Nghiệp vụ & Pháp lý (PO/BA + Chủ phòng khám):** Họp 1 buổi 90 phút tại phòng khám để chụp mẫu ẩn danh HIS cũ (`W9`), điền bảng kỹ thuật – chứng chỉ theo `QĐ 486/QĐ-BYT`, chốt nhãn ngoại trú và thử đầu đọc QR sẵn có tại quầy.
- **Luồng Hạ tầng (Ops + Chủ phòng khám):** Khởi tạo VPS Linux riêng (4 vCPU, 8–16 GB RAM, 200 GB NVMe), trỏ tên miền HTTPS và cấp quyền App Registration thư mục cô lập trên M365 OneDrive tổ chức.

---

## 3. NỢ KỸ THUẬT (TECHNICAL DEBT) & NỢ SẢN PHẨM (PRODUCT DEBT)

| Phân loại | Hạng mục nợ | Mức ảnh hưởng | Hướng xử lý khuyến nghị |
| --- | --- | :---: | --- |
| **Technical Debt** | Hai tầng IAM & hai bộ router song song (`permissions.ts` + `protectedApi` quầy cũ vs `positions.ts` + `webAccessRouter` mới) | **Cao (`P0`)** | Tách dứt điểm router quản trị không lâm sàng sang `BrowserTokens`, xóa quyền lâm sàng khỏi `permissions.ts` (`FIND-001`). |
| **Technical Debt** | Chuyển đổi dở dang cấu trúc Frontend: ~78% mã vẫn nằm ở `src/frontend/src/features/*` cạnh cấu trúc mới `pages/*` theo ShopeeClone; giữ cả nhánh `!web` Electron Desktop | **Trung bình (`P2`)** | Đóng băng/gỡ bỏ `src/desktop` và nhánh `!web`; chỉ chuyển dần `features/` sang `pages/` ở những module đụng tới, không refactor đại trà trước Pilot (`FIND-011`). |
| **Technical Debt** | Hai chuẩn truy cập dữ liệu song song (`pg` SQL tham số hóa cho 59 bảng vs `Drizzle ORM` cho 3 bảng danh mục trong `PgConditions` theo `ADR-0006`) | **Thấp (`P3`)** | Giữ khóa chặt phạm vi Drizzle không mở rộng theo đúng `AGENTS.md`; không tốn thêm công viết lại lúc này (`FIND-021`). |
| **Technical Debt** | Dư lượng thư mục clone kiểm thử trong `tmp/` làm hỏng lệnh `vitest run` mặc định nếu thiếu `--exclude=tmp/**` | **Thấp (`P3`)** | Đưa `tmp/**` vào `test.exclude` cố định trong cấu hình Vitest gốc (`FIND-022`). |
| **Product Debt** | Thao tác tại giường KTV quá chi tiết (bắt gõ lý do sớm, chờ 120s nút sạch, thiếu PIN máy phòng chung, thiếu nút bỏ thủ thuật) | **Cao (`P1`)** | Tinh gọn ngay trước UAT với nhân viên KTV thật để tránh đối phó bấm khống/dùng chung tài khoản (`FIND-003`, `FIND-012`). |
| **Product Debt** | Đối soát `W9` theo từng hồ sơ lẻ & xác nhận modal từng trường (~720 modal/ngày) khi chưa có mẫu HIS đích thật | **Cao (`P1`)** | Chuyển sang Bảng đối soát toàn ngày xác nhận 1 chạm/lượt ngay sau khi nhận mẫu HIS cũ (`FIND-006`). |
| **Product Debt** | 61 cờ quyền hạt mịn mặc định TẮT + mTLS chứng thư client trên điện thoại di động cá nhân | **Trung bình–Cao (`P1/P2`)** | Bổ sung 6 gói mẫu quyền bật sẵn và dùng Device Approval Cookie trên HTTPS 443 cho di động (`FIND-009`, `FIND-015`). |

---

## 4. ƯỚC LƯỢNG KHỐI LƯỢNG CÔNG VIỆC CÒN LẠI (P50 / P90 EFFORT ESTIMATE)

- **Giả định nguồn lực (Assumptions):** Đội ngũ gồm **2 Senior Full-stack Engineers** (nắm vững codebase hiện tại) + **1 QA/BA kiêm điều phối hiện trường**, cùng sự phối hợp phản hồi của Chủ phòng khám trong vòng 48 giờ cho các quyết định nghiệp vụ/hạ tầng.
- **Phạm vi ước lượng:** Chỉ bao gồm các hạng mục **sửa lỗi chặn triển khai, tinh gọn thao tác cốt lõi và hoàn tất 42 mục nghiệm thu thực địa cho Release 1** (không thêm tính năng ngoài phạm vi).

| Giai đoạn công việc | Khối lượng `P50` (Ngày công - Person-days) | Khối lượng `P90` (Có dự phòng rủi ro) | Thời gian lịch dự kiến (Elapsed Days) | Độ tin cậy |
| --- | ---: | ---: | ---: | :---: |
| **GĐ 1:** Khắc phục Blocker kiến trúc & RBAC (`FIND-001, 004, 005, 016, 017`) | 5,0 ngày công | 7,5 ngày công | 3 – 4 ngày | **Cao (85%)** |
| **GĐ 2:** Khắc phục thuật toán ca đông & chồng pha 3 thủ thuật (`FIND-002, 007, 010`) | 3,5 ngày công | 5,5 ngày công | 2 – 3 ngày | **Cao (90%)** |
| **GĐ 3:** Tinh gọn UX KTV, Bảng W9 toàn ngày, Số CCHN & gói mẫu quyền (`FIND-003, 006, 008, 012, 015`) | 6,5 ngày công | 9,5 ngày công | 4 – 5 ngày | **Trung bình–Cao (75%)** *(phụ thuộc mẫu HIS cũ)* |
| **GĐ 4:** Dựng VPS khách hàng, HTTPS 443 / Device Auth, M365 OneDrive & diễn tập PITR (`14` mục hạ tầng) | 4,5 ngày công | 7,5 ngày công | 3 – 5 ngày | **Trung bình (70%)** *(phụ thuộc cấp VPS/M365)* |
| **GĐ 5:** Đo NFR đích & UAT trực tiếp với đại diện 6 vị trí tại phòng khám (`15` mục hiện trường) | 4,0 ngày công | 6,5 ngày công | 3 – 4 ngày | **Trung bình (70%)** *(phụ thuộc lịch nhân sự phòng khám)* |
| **GĐ 6:** Vận hành Pilot có giám sát tại phòng khám (chế độ `Gợi ý`) & xử lý phát sinh nhỏ | 5,0 ngày công | 8,0 ngày công | 5 – 10 ngày làm việc | **Trung bình (75%)** |
| **GĐ 7:** Họp cổng G6 (`9.4`), cắt chuyển Production (`9.5`) & bàn giao G7 (`9.6`) | 2,0 ngày công | 3,0 ngày công | 1 – 2 ngày | **Cao (85%)** |
| **TỔNG CỘNG ĐẾN PRODUCTION GO-LIVE** | **30,5 ngày công** | **47,5 ngày công** | **~3,5 – 5,5 tuần lịch** | **78%** |

---

## 5. ĐÁNH GIÁ KHẢ NĂNG TRIỂN KHAI THỬ NGHIỆM (PILOT READINESS)

- **Chưa thể mở Pilot ngay hôm nay (`NO-GO` tạm thời cho Pilot):** Nếu triển khai ngay commit `3cbf202` lên VPS Linux, phòng khám sẽ kẹt ngay từ khâu Chủ phòng khám mở ca/quản lý danh mục/xem báo cáo trên trình duyệt (`FIND-001`), nghẽn xếp lịch khi có đủ 7–9 nhân viên làm việc (`FIND-002`) và vướng cài đặt chứng thư mTLS trên điện thoại nhân viên (`FIND-009`).
- **Thời điểm sớm nhất có thể mở Pilot an toàn:** Sau **~2 – 2,5 tuần lịch** (hoàn tất GĐ 1 → GĐ 5, khoảng `19–25` ngày công với 2 kỹ sư chạy song song cùng công tác chuẩn bị mẫu HIS/VPS/OneDrive tại phòng khám). Khi đó hệ thống có nền tảng giao dịch CSDL, kiểm toán và sao lưu rất vững để chạy Pilot 1–2 tuần ở chế độ **Gợi ý (`RECOMMEND_ONLY`)** trước khi cắt chuyển chính thức.
