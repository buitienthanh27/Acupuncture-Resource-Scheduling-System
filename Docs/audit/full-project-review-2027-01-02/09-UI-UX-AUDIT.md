# 09 — KIỂM TOÁN GIAO DIỆN, TRẢI NGHIỆM NGƯỜI DÙNG (UI/UX) & KIẾN TRÚC FRONTEND

- **Chuyên gia chủ trì:** `AGENT 08 — Senior UI/UX Designer & Frontend Architect`
- **Môi trường kiểm toán trực tiếp:** Ứng dụng ClinicFlow Web chạy thật trên Chromium `159.0.8154.113` + PostgreSQL `18.7`, đo DOM và chụp **84 ảnh giao diện thực tế** trên **12 màn hình × 7 kích thước khung nhìn bắt buộc**: `320×680`, `390×844`, `768×1024`, `1024×768`, `1366×768`, `1440×900`, `1920×1080`.
- **Bằng chứng lưu trữ:** [evidence/ui-viewport-metrics.json](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/evidence/ui-viewport-metrics.json) và thư mục `evidence/screenshots/*.png`.

---

## 1. KẾT QUẢ ĐO ĐẠC TRỰC TIẾP TRÊN 7 KHUNG NHÌN BẮT BUỘC (`84` KHUNG ĐO DOM)

| Mã màn hình | Vai trò / Vị trí | Tràn ngang (`320px` → `1920px`) | Số phần tử tương tác (`320px` / `1440px`) | Số nút hiển thị (`320px` / `1440px`) | Số nút `< 44×44px` (`390px` / `1440px`) | Số từ trên màn (`1440px`) | Gạch màu cạnh trái (`leftBorder`) |
| --- | --- | :-: | :-: | :-: | :-: | --: | :-: |
| `01-login` | Khách chưa đăng nhập | **0 px** | 5 / 5 | 3 / 3 | 0 / 1 | 26 | **0** |
| `02-reception-worklist` | `1. Tiếp nhận` (`WebDesk`) | **0 px** | 25 / 25 | 24 / 24 | **0 / 0** | 198 | **0** |
| `03-dispatch-worklist` | `2. Điều phối` (`/worklist`) | **0 px** | 3 / 38 | 3 / 36 | 1 / 9 | 285 | **0** |
| `04-doctor-worklist` | `3. Bác sĩ` (`Bàn khám`) | **0 px** | 3 / 3 | 3 / 3 | **0 / 0** | 16 *(chờ nhận ca)* | **0** |
| `05-guide-worklist` | `4. Hướng dẫn` | **0 px** | 6 / 6 | 6 / 6 | 1 / 1 | 42 | **0** |
| `06-technician-worklist` | `5. Kỹ thuật viên` | **0 px** | 10 / 10 | 10 / 10 | 3 / 3 | 73 | **0** |
| `07-records-worklist` | `6. Hồ sơ` | **0 px** | 6 / 6 | 4 / 4 | 3 / 3 | 75 | **0** |
| `08-owner-board` | `Chủ PK` (`/board`) | **0 px** | 34 / 42 | 29 / 30 | 8 / 16 | 361 | **0** |
| `09-owner-reports-kpis` | `Chủ PK` (`Báo cáo KPI`) | **0 px** | 12 / 25 | 7 / 8 | **0 / 0** | 240 | **0** |
| `10-owner-catalog-conditions` | `Chủ PK` (`Danh mục bệnh`) | **0 px** | 17 / 30 | 13 / 14 | 0 / 4 | 114 | **0** |
| `11-owner-system-users` | `Chủ PK` (`Hệ thống / Tài khoản`) | **0 px** | 25 / 38 | 20 / 21 | 0 / **22** | 353 | **0** |
| `12-owner-reports-services` | `Chủ PK` (`Giá trị dịch vụ 1.17A`) | **0 px** | 17 / 30 | 11 / 12 | 0 / 8 | 114 | **0** |

### Nhận định từ số liệu đo thực nghiệm và đợt sửa UI ngày 31/12/2026 – 01/01/2027:
- **Kỷ luật Responsive & Design System rất tốt:** Sau đợt rà `oc07-ux-web-p123-2027-01-01.md`, **cả 84/84 khung nhìn (kể cả cỡ siêu hẹp `320 × 680`) đều đạt `0 px` tràn ngang cấp tài liệu** và **`0` phần tử vi phạm quy tắc cấm gạch màu cạnh trái**.
- **Phong cách Apple Liquid Glass tối giản & Tokens (`tokens.css`):** Tông nền sáng xanh ngọc sạch sẽ, chỉ dùng một lớp kính mờ nhẹ ở thanh điều hướng nổi/menu, trong khi bảng dữ liệu, hồ sơ, form và hộp cảnh báo dùng nền đặc có độ tương phản rõ ràng; chuyển động tuân thủ bộ token `90 / 140 / 180 / 240 ms`, hỗ trợ `prefers-reduced-motion`, không chèn skeleton nhấp nháy khi bấm lại cùng bộ lọc.
- **Điểm tồn đọng về vùng chạm `< 44 × 44 px` (`FIND-020` — `P3`):** Ở màn hình di động (`320px`, `390px`) phần lớn màn hình đã đạt `0` nút dưới `44px` (`Login`, `Tiếp nhận`, `Bác sĩ`, `KPI`, `Danh mục`, `Tài khoản`, `Giá trị dịch vụ`), nhưng vẫn còn **3 nút phụ `< 44px`** trên màn `Kỹ thuật viên` / `Hồ sơ`, **8 nút** trên `/board` ở `390px` và **16–22 nút/chip nhỏ** ở chế độ bảng rộng `1440px` trên `/users` và `/board`.

---

## 2. TRẢ LỜI TRỰC DIỆN 10 CÂU HỎI KIỂM TOÁN UX THEO VỊ TRÍ VẬN HÀNH

1. **Có quá nhiều chữ không?**
   - Ở các màn danh sách chính (`26–361 từ`), lượng chữ vừa phải, không bị tường chữ. Tuy nhiên trong các **Sheet/Modal xác nhận lâm sàng và ngoại lệ** (`ReviewQueue`, `LegacyEntry`, `BookTransfer`, `Settings` 4 tab chính sách), câu giải thích quy tắc và nhãn quyền trong `system.ts` còn dài, mang văn phong đặc tả kỹ thuật hơn là ngôn ngữ đời thường của điều dưỡng/lễ tân.
2. **Có quá nhiều nút không?**
   - Tại **Tiếp nhận (`24 nút`)** và **Bảng điều phối (`29–36 nút`)**, mật độ nút cao do mỗi dòng bệnh nhân/giường hiển thị nhiều chip ngày gần đây và nút hành động. Riêng tại **Kỹ thuật viên (`Technician.tsx`)**, thanh hành động dưới cùng gọn nhưng tổng số bước nút phải bấm nối tiếp qua 1 ca quá nhiều (`8–10` lần bấm/ca).
3. **Có nội dung nào lặp lại không?**
   - **Có sự trùng lặp cấp màn hình (`FIND-011`):** `/board` (`Board.tsx`) lặp lại ~80% chức năng của tab Điều phối trong `/worklist` (`Clinical.tsx`), và `/intake` lặp lại `WebDesk.tsx` với bố cục khác nhau.
4. **Có thể giảm số lần click không? (Các điểm rút gọn từ 6–9 thao tác xuống 1–2 thao tác):**
   - **Tại `LegacyEntry` (`W9` — `FIND-006`):** Rút từ **~9 cú nhấp + đóng modal cho từng trường lẻ trên mỗi lượt** xuống còn **1 cú nhấp `"Đã nhập HIS lượt này"`** trên một Bảng đối soát toàn ngày (giảm ~88% số click cuối ngày!).
   - **Tại giường KTV (`Technician.tsx` — `FIND-003`):** Bỏ Sheet bắt gõ lý do khi hoàn tất sớm `<= 3 phút` và gộp bước `Thu máy + Bắt đầu vệ sinh` + bỏ đứng chờ 120s nút `Xác nhận sạch` → giảm từ **8–10 thao tác xuống 4–5 chạm/ca**, `0` lần phải mở bàn phím ảo.
   - **Tại Tiếp nhận khách cũ (`FIND-014`):** Cho phép tích gộp *"Đã đo huyết áp"* ngay trong hộp `Đối chiếu sổ` 1 bước thay vì phải sang bước/người thứ hai bấm xác nhận đo.
5. **Có thao tác nào dễ gây nhầm lẫn không?**
   - Nhân viên quản lý/tổ trưởng mở `/` vào `/board` (3 tab hàng chờ) sẽ thấy giao diện khác hẳn nhân viên `dispatch` vào `/worklist` (5 nhóm hàng chờ + giao Hướng dẫn). Ngoài ra trong `Settings.tsx`, để trống ô *"Giữ chỗ chuyển giường"* (`Chưa thiết lập`) âm thầm khóa tính năng giữ chuyển giường mà không cảnh báo nổi bật lúc điều phối.
6. **Người dùng có biết bước tiếp theo cần làm không (Quy tắc 3 giây)?**
   - Trên màn `Tiếp nhận`, `Hướng dẫn` và `Bác sĩ`, quy tắc 3 giây thể hiện tốt: tên + mã bệnh nhân, trạng thái hiện tại và 1 nút hành động chính màu nổi kèm lý do khóa nút đặt ngay cạnh. **Lưu ý:** Theo đúng `AGENTS.md:36`, chưa được kết luận đạt chuẩn 3 giây cho tới khi đo trực tiếp với nhân viên phòng khám thật ở giai đoạn UAT (`FIND-018`).
7. **Có phải cuộn trang quá nhiều không?**
   - Tỷ lệ `scrollHeightRatio = 1.00` trên tất cả 12 khung chính ở trạng thái dữ liệu mẫu (khung danh sách chiếm trọn chiều cao còn lại, cuộn nội bộ có kiểm soát và đã sửa lỗi nhảy focus về dòng gốc `BN-005` ở `320px` ngày `01/01/2027`).
8. **Có phải chuyển màn hình liên tục không?**
   - Với nhân sự chuyên trách 1 vị trí: **Không** (mọi việc diễn ra trong 1 trang `/worklist` + ngăn chi tiết `Sheet`).
   - Với nhân sự **kiêm nhiệm (`Tiếp nhận + Điều phối` hoặc `Chủ PK + Bác sĩ`)**: **Có ma sát rất lớn (`FIND-005`, `FIND-017`)** vì đổi vị trí hủy phiên trạm và gọi `window.location.reload()`, hoặc buộc đăng xuất đổi sang tài khoản thứ hai.
9. **Có thể thao tác bằng bàn phím hiệu quả không?**
   - Rất tốt trên PC: `SearchSelect` hỗ trợ gõ lọc không dấu, phím mũi tên, `Enter`, `Escape` chỉ đóng lớp ngăn/modal trên cùng và trả focus về đúng nút/dòng vừa mở; tại Bàn khám con trỏ tự đi theo luồng chọn nhóm → mẫu → ký mà không tự điền hộ căn cứ.
10. **Giao diện có phù hợp với nhân viên y tế ít am hiểu công nghệ không?**
    - Các màn tác nghiệp tuyến đầu (`Tiếp nhận`, `Hướng dẫn`, `Bàn khám`) thân thiện, chữ tiếng Việt rõ nghĩa. Ngược lại, **màn hình Quản trị Mẫu vai trò (61 quyền hạt mịn), cài đặt chứng thư mTLS trên điện thoại và trang `/simulation`** quá thiên về kỹ thuật phần mềm, cần ẩn/đơn giản hóa (`FIND-009`, `FIND-015`, `FIND-021`).

---

## 3. KIỂM TOÁN KIẾN TRÚC FRONTEND (SHOPEECLONE CONFORMANCE & STATE MANAGEMENT)

- **Điểm đạt chuẩn cao:**
  - Không có component nào lưu dữ liệu khám hay nháp lâm sàng vào `localStorage` / `sessionStorage` / `IndexedDB`.
  - Quản lý hủy request cũ (`AbortController`), chống gửi lặp nút đang ghi (`busy`), khóa xuất Excel trên kết quả cũ khi đang đổi bộ lọc, và gộp tín hiệu cập nhật SSE rất chắc chắn (`report-refresh.test.tsx`).
  - Tái sử dụng tốt `shared/ui` (`Feedback.tsx` toast không lộ PII, `Confirmation.tsx`, `SearchSelect`, `LoadingSkeleton`) và CSS Modules.
- **Khoảng cách so với chuẩn cấu trúc ShopeeClone (`Docs/design/frontend.md` & `FIND-011`):**
  - Hiện mới có một phần trang chuyển sang cấu trúc chuẩn `src/frontend/src/pages/<Page>/<Page>.tsx` + `hooks/` + `apis/` + `types/` + `utils/` (ví dụ `pages/MedicalRecords/...`), trong khi **~78% dung lượng mã giao diện (`~46.000 / 59.604 dòng`) vẫn nằm trong cấu trúc cũ `src/frontend/src/features/*`** (`features/clinical/Clinical.tsx`, `Doctor.tsx`, `Technician.tsx`, `features/intake/WebDesk.tsx`, `features/dispatch/Board.tsx`) và vẫn giữ các nhánh `!web` của Electron Desktop trong `main.tsx`.
  - **Khuyến nghị kiến trúc thực dụng:** Không dừng dự án để viết lại 46.000 dòng `features/` chỉ vì hình thức thư mục; hãy **xóa trước các route/component chết của Electron (`!web`, `/intake` cũ, `/simulation`)**, hợp nhất `/board` với `/worklist` Điều phối, và chỉ tách sang `pages/<Page>` theo chuẩn ShopeeClone đối với những màn hình có lịch sửa nghiệp vụ thực sự (như `Technician` và `LegacyEntry`).
