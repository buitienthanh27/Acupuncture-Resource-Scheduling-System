# 14 — ĐÁNH GIÁ MỨC ĐỘ SẴN SÀNG TRIỂN KHAI (DEPLOYMENT READINESS)

- **Chuyên gia chủ trì:** `AGENT 06 (Solution Architect)`, `AGENT 03 (PM)` & `AGENT 09 (QA Lead)`
- **Mốc mã nguồn:** `HEAD = 3cbf202` (`2027-01-02`)
- **Tài liệu hạ tầng đã đối chiếu:** `Docs/architecture/08-web-vps.md`, `deploy/production/README.md`, `scripts/web/{site,install-fresh,backup,wal,onedrive,check-fresh}.mjs`, `Docs/process/evidence/oc07-linux-install.md`, `Docs/process/evidence/oc07-42-local.md`.

---

## 1. BẢNG PHÂN QUYẾT SẴN SÀNG THEO 4 MÔI TRƯỜNG (GO / CONDITIONAL GO / NO-GO)

| Cấp độ triển khai | Kết luận chính thức | Mức sẵn sàng ước tính | Căn cứ quyết định & Điều kiện tiên quyết |
| --- | :---: | :---: | --- |
| **1. DEMO (Trình diễn nội bộ / Khách xem luồng trên máy thử Loopback)** | **GO** | **92%** | Chạy hoàn chỉnh cả 7 module, 6 vị trí và Chủ phòng khám trên `npm run web -- --dispatch` với PostgreSQL 18 và 100% dữ liệu giả; `0 px` tràn ngang trên cả 7 khung nhìn; bộ unit/HTTP/frontend (`626/626`) và tích hợp PG18 (`63/63`) đều xanh. |
| **2. UAT (Nghiệm thu người dùng trên VPS thử từ xa với dữ liệu giả)** | **CONDITIONAL GO** | **68%** | **Chưa thể mở UAT cho Chủ phòng khám ngay hôm nay nếu chưa sửa `FIND-001` (`P0`)** vì trên VPS HTTPS từ xa (`local = undefined`), Chủ phòng khám không đăng nhập được trình duyệt và không mở được Hệ thống, Danh mục hay Báo cáo. Chỉ mở UAT sau khi vá xong **5 lỗi cốt lõi (`FIND-001, FIND-002, FIND-004, FIND-005, FIND-007`)** và lấy mẫu ẩn danh phần mềm HIS cũ (`UBQ-03`). |
| **3. PILOT (Vận hành thử nghiệm có giới hạn tại phòng khám 1–2 tuần)** | **NO-GO** *(tại mốc `3cbf202`)* | **55%** | Chặn bởi: **(1)** `FIND-001` (thiếu Web UI Quản trị & Báo cáo trên HTTPS từ xa); **(2)** `FIND-002` (nghẽn bộ giải khi `>= 6` NV); **(3)** `FIND-003` & `FIND-009` (ma sát tại giường KTV & rủi ro mTLS trên điện thoại iOS/Android thật); **(4)** Chưa dựng VPS riêng của khách hàng, chưa nối tenant **M365 OneDrive tổ chức thật** & chưa diễn tập PITR độc lập (`8.8–8.10, 8.24`); **(5)** Chưa ký biên bản chuyên môn `QĐ 486/QĐ-BYT` và thông báo dữ liệu cá nhân `NĐ 356/2025/NĐ-CP` (`FIND-008`, `FIND-018`). |
| **4. PRODUCTION (Vận hành chính thức toàn thời gian & nghiệm thu thanh toán)** | **NO-GO** *(tại mốc `3cbf202`)* | **48%** | Bắt buộc hoàn tất thành công giai đoạn Pilot tối thiểu **5–10 ngày làm việc liên tiếp** (qua ít nhất 1 kỳ xuất 7 ngày thực tế khớp 100% số liệu với HIS ngoài), đóng đủ `42/42` đầu việc mở của `OC-07`, `0` lỗi `P0/P1` tồn đọng, có quyết định cổng **G6 (`9.4`)** và hoàn thành hậu kiểm **G7 (`9.6`)**. |

---

## 2. KIỂM TOÁN HẠ TẦNG LINUX VPS, BẢO MẬT VẬN HÀNH & KHÔI PHỤC THẢM HỌA (DR)

### 2.1. Những hạng mục kỹ thuật hạ tầng đã làm RẤT TỐT
1. **Cô lập đặc quyền hệ điều hành & CSDL (`deploy/production/README.md`, `prepare.sql`):**
   - Tách riêng tài khoản hệ điều hành chỉ đọc `/opt/clinicflow` thuộc `root`, tài khoản cài đặt `clinicflow_install` (dùng 1 lần lúc khởi tạo 62 bảng) và tài khoản chạy dịch vụ `clinicflow_web` (không có quyền DDL, không sửa/xóa được `audit_logs`, không đọc/ghi được bảng ảnh CCCD).
   - PostgreSQL 18 chỉ lắng nghe `localhost:5432` / Unix socket `/var/run/postgresql`, không phơi cổng ra Internet.
   - Đóng gói kiểm tra chữ ký SHA-256 kép (`KIT.json` manifest + gói nén) qua `deploy/production/verify.mjs` và khóa advisory lock PostgreSQL đảm bảo chỉ một tiến trình duy nhất sở hữu vòng lặp điều phối (sau restart tự chuyển chế độ Auto về chờ Điều phối xác nhận tiếp tục).
2. **Thiết kế Sao lưu vật lý + WAL + M365 OneDrive tổ chức (`08-web-vps.md`, `scripts/web/{backup,wal,onedrive}.mjs`):**
   - Cron `00:00` giờ Việt Nam có cơ chế chạy bù an toàn khi máy tắt qua nửa đêm, kiểm `pg_verifybackup`, mã hóa bất đối xứng (chỉ Chủ phòng khám giữ khóa riêng ngoài máy), giữ 2 bản tốt gần nhất trên đĩa trước khi dọn bản cũ, và nối tiếp chuỗi WAL mã hóa lên OneDrive tổ chức.
   - Quy hoạch dung lượng 5–10 năm (`120 lượt/ngày × 300 ngày/năm`: đề xuất **4 vCPU, 16 GB RAM, 200–320 GB NVMe**) được tính toán rõ ràng theo công thức `(5 × D + 40 GB) / 0,75`.

### 2.2. Bốn lỗ hổng / Rủi ro triển khai thực tế bắt buộc khắc phục trước Pilot
1. **Thiếu kênh Quản trị & Báo cáo Web trên máy chủ Linux (`FIND-001` — `P0`):**
   - Quy trình bàn giao trong `deploy/production/README.md:54-101` hiện bắt người vận hành SSH vào máy chủ chạy 14 bước `node scripts/web/site.mjs resource "$OWNER_LOGIN" file.json` cho cả thao tác hằng ngày như đổi trạng thái nhân viên đi làm/nghỉ (`kind: "duty"`), và không có đường xem/xuất Báo cáo Excel trên HTTPS. **Bắt buộc gắn Web Admin, Danh mục, Nguồn lực & Báo cáo lên `webAccessRouter` HTTPS.**
2. **Rào cản mTLS trên điện thoại nhân viên (`FIND-009` — `P1`):**
   - Cấu hình Nginx `stream TCP 443` chuyển nguyên TLS yêu cầu chứng thư client cho mọi thiết bị sẽ gây lỗi hỗ trợ liên tục trên iPhone/Android cá nhân của nhân viên. Khuyến nghị chấm dứt TLS 1.3 chuẩn ở cổng `443` và kiểm soát thiết bị bằng **Device Approval Cookie ký số + quản lý thu hồi phiên tại `/sessions`**.
3. **Khóa ký JWT lưu trên RAM (`FIND-017` — `P2`):**
   - Mỗi lần `systemctl restart clinicflow.service` làm mất khóa ký JWT ngẫu nhiên trong RAM (`jwt.ts:6`). Nên đọc hạt giống ký phiên từ `/etc/clinicflow/session.key` (`0640`) kết hợp `recovery_epoch`.
4. **Khoảng trống xác minh môi trường đích thực tế (`FIND-018` — `P2`):**
   - VPS dùng thử hiện tại chỉ là vùng RAM tạm trên VPS dùng chung 2 dự án khác (`current.md:102`); kho M365 OneDrive tổ chức chưa kết nối thật; chưa đo thực nghiệm `RPO <= 15 phút` và `RTO <= 30 phút` khi tải ngược từ OneDrive tổ chức về một máy chủ Linux sạch độc lập (`mục 8.8, 8.9, 8.10, 8.24`).
