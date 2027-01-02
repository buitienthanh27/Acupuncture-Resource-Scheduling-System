# 17 — MA TRẬN ĐỘ PHỦ KIỂM TOÁN, SOURCE OF TRUTH & DANH MỤC BẰNG CHỨNG

- **Chủ trì:** `Lead Auditor` & `AGENT 09 (QA Lead)`
- **Trạng thái cây Git trước và sau kiểm toán:** Nhánh `main`, commit `HEAD = 3cbf202` (`feat(oc07): configure a fresh clinic and verify Linux install permissions`), **0 tệp mã nguồn/tài liệu gốc bị chỉnh sửa** (tuân thủ tuyệt đối nguyên tắc `AUDIT ONLY` Mục 8). Toàn bộ đầu ra kiểm toán nằm độc lập trong `Docs/audit/full-project-review-2027-01-02/`.

---

## 1. PHÂN ĐỊNH TÀI LIỆU SOURCE OF TRUTH, TÀI LIỆU LỖI THỜI & TÀI LIỆU MÂU THUẪN

| Phân loại | Tập tài liệu / Mã nguồn cụ thể | Giải thích căn cứ hiệu lực tại `HEAD = 3cbf202` (`02/01/2027`) |
| --- | --- | --- |
| **SOURCE OF TRUTH (Căn cứ chuẩn hiện hành)** | • `AGENTS.md` (Quy tắc kiến trúc, dữ liệu, YHCT & UI/UX)<br>• `Docs/process/current.md` (các mục từ `31/12/2026` đến `01/01/2027`, gồm `1.17A`, `5.14A`, `8.8 OneDrive`, `42` mục mở `oc07-42-local.md`)<br>• `Docs/requirements/oc07-trao-doi-2026-12-22.md` & `1.md..9.md` (lời khách hàng gốc)<br>• `openspec/changes/enable-multi-workstation-clinic-workflow/{proposal,design,tasks,specs/*}`<br>• `scripts/web-migrations.mjs` & `src/backend/infrastructure/database/migrations/001..097` (`44` migrations, `62` bảng vật lý) | Phản ánh chính xác mô hình Web đa thiết bị 6 vị trí (`OC-07`), các quyết định mở lại Giá trị dịch vụ nội bộ (`1.17A`), QR dự phòng nhập tay khóa ảnh thật (`5.14A`) và chuyển sao lưu sang OneDrive tổ chức (`8.8`). |
| **LỖI THỜI / CHỈ CÒN GIÁ TRỊ LỊCH SỬ (Superseded / Historical)** | • `Docs/_archive/*` (nhật ký quyết định trước `ĐP08`)<br>• Các phần đặc tả vỏ Electron Windows 1 máy, khay hệ thống, bộ cài Windows 11 offline, Windows Task Scheduler và Cloudinary trong `OC-01`, `OC-05`, `OC-06` (`6.22–6.32`)<br>• Các dòng ghi chú cũ dưới trang `current.md` (trước `31/12/2026`) còn ghi *"hoãn giá trị dịch vụ và quét QR"* hoặc *"73 mục mở"*<br>• Con số *"54 bảng / 39 migration"* ở một số đoạn mô tả cũ trong `README.md` | Đã bị thay thế tường minh bởi quyết định `W1B` (`1.7A–1.10A`) và các quyết định ngày `31/12/2026 – 01/01/2027` ở đầu tệp `Docs/process/current.md:17-37` (nay là `62` bảng, `44` migrations, `218/260` mục `OC-07`, còn `42` mục mở). |
| **ĐANG MÂU THUẪN CẦN XỬ LÝ (Conflicting)** | • **Mâu thuẫn 1 (`CONF-01` / `FIND-001`):** `AGENTS.md:9` & `W1B` (*"Một website, một đăng nhập cho cả 7 module"*) **><** `web-access.ts:173-180` & `deploy/production/README.md:54-101` (gỡ Web Admin/Danh mục/Báo cáo trên HTTPS từ xa, bắt dùng CLI `site.mjs` + JSON).<br>• **Mâu thuẫn 2 (`CONF-02` / `FIND-004`):** `W5A` (tắt phòng Hồ sơ riêng, giao Bác sĩ phụ trách hồ sơ cuối đợt) **><** `positions.ts:60-61, 98` (khóa cứng quyền `W9` & kỳ 7 ngày cho vị trí `RECORDS`).<br>• **Mâu thuẫn 3 (`CONF-03` / `FIND-003, 012`):** Ghi âm `5.m4a` (*"không gõ lý do dài, chạm bỏ mục chưa làm"*) **><** `Technician.tsx` (ép gõ văn bản lý do sớm & thiếu nút bỏ mục). | Đã lập biên bản phân xử chi tiết tại `04-BUSINESS-LOGIC-AUDIT.md` (Mục 3.2) và `12-FINDINGS-AND-BUG-BACKLOG.md`. |

---

## 2. MA TRẬN ĐỘ PHỦ KIỂM TOÁN BẮT BUỘC (AUDIT COVERAGE MATRIX — MỤC 4)

Hội đồng kiểm toán tuân thủ nghiêm nguyên tắc trung thực: **tuyệt đối không tuyên bố đã xác minh những hạng mục vật lý/ngoại vi nằm ngoài môi trường kiểm toán được phép**.

| Khu vực kiểm toán | Đã đọc tài liệu / đặc tả | Đã kiểm tra Source Code | Đã chạy Kiểm thử / Mô phỏng thực tế | Khu vực CHƯA THỂ xác minh thực nghiệm | Lý do chính xác chưa thể xác minh |
| --- | :---: | :---: | :---: | --- | --- |
| **1. Quản trị, Quy trình, ADR & 7 gói OpenSpec (`OC-01..07`)** | **100%** (`AGENTS.md`, `README.md`, `current.md`, `oc07-gates-local.md`, `oc07-42-local.md`, `OC-01..07` proposals/designs/tasks/specs, `adr-index.md`) | **100%** (`scripts/check-process.mjs`, `scripts/web/release-scope.mjs`) | **VERIFIED PASS** (`12/12` OpenSpec strict, `9/9` check-process) | Chữ ký phê duyệt trên Phiếu BRD `D01–D12` của khách hàng | Tài liệu gốc tại kho mã đang để trống chữ ký của đại diện phòng khám (`FIND-018`). |
| **2. Nghiệp vụ khách hàng & Pháp luật Y tế / YHCT / BHYT Việt Nam** | **100%** (8 bản trích ghi âm `1.md..9.md`, `oc07-decisions.md`, `yhct-vietnam.md` + tra cứu 7 văn bản Luật/NĐ/TT/QĐ Bộ Y tế đến 2026–2027) | **100%** (`web-flow.ts`, `visit-workflow.ts`, `LegacyEntry.tsx`, `010..097.sql`) | **PARTIALLY VERIFIED** (Kiểm tra máy trạng thái & quy tắc 21/7/42, W2, W3A, W4B, W5A, W6B, W7A, W9, 1.17A, 5.14A) | • Loại hình GPHĐ chính thức của phòng khám (ngoại trú vs ban ngày)<br>• Mẫu giao diện thật của phần mềm HIS/BHYT cũ tại cơ sở | Thuộc hồ sơ pháp lý nội bộ và máy tính riêng tại phòng khám chưa cung cấp vào kho mã (`BQ-01, BQ-03`). |
| **3. Cơ sở dữ liệu PostgreSQL 18 & Toàn vẹn dữ liệu** | **100%** (`03-backend-lld.md`, `scripts/web-migrations.mjs`) | **100%** (Toàn bộ **44 tệp migration SQL** `001..097`, `PgUnitOfWork`, `PgConditions`) | **VERIFIED PASS** (Khởi tạo cụm **PG 18.7 thật**, trích xuất `62` bảng, `1.084` constraints, `6` GiST, ACL runtime role + chạy **63 bài tích hợp PG18** qua nửa đêm/tranh chấp) | Hiệu năng nâng cấp trên dữ liệu lịch sử thật của phòng khám (nếu có) | Cơ sở chọn cài mới CSDL trống (`current.md:5`); chưa có tệp Excel lịch sử thật của khách. |
| **4. Kiến trúc Backend, Bảo mật, Phiên & Phân quyền RBAC** | **100%** (`03-backend-lld.md`, `clinic-lan-runtime/spec.md`) | **100%** (`domain/identity/*`, `use-cases/identity/*`, `routers/{web-access,browser,clinical-flow}.ts`, `web-host.ts`, `jwt.ts`, `site.mjs`) | **VERIFIED** (`626/626` unit/HTTP/FE tests + live probes `TC-ARCH-01`, `TC-RBAC-01/02`, `TC-SEC-01/02`) | Khả năng cài đặt & vận hành chứng thư mTLS `.p12` trên Safari iOS / Chrome Android qua mạng 4G nhà mạng Việt Nam | Môi trường kiểm toán chỉ có máy chủ local & Chromium; không có iPhone/Android vật lý gắn SIM 4G (`mục 7.41, 8.19`). |
| **5. Động cơ Thuật toán Điều phối nguồn lực** | **100%** (`oc07-dispatch-review.md`, `configurable-dispatch` spec) | **100%** (`src/backend/domain/scheduling/{solve,generate,validate,availability,gaps,score,types}.ts`) | **100% VERIFIED** (Thực thi trực tiếp **20 kịch bản `S01..S20`** + **5 bài đối chứng tối ưu `OPT-1..5`** trên `dist/backend/domain/scheduling/solve.js`) | Độ khớp giữa thời lượng định mức (`27p/15p/20p/2p`) với thao tác tay thực tế của từng KTV tại cơ sở | Phải đo bấm giờ thực địa trong tuần Pilot đầu tiên ở chế độ `Gợi ý (1.9A)`. |
| **6. Giao diện UI/UX & Kiến trúc Frontend (7 Module)** | **100%** (`Docs/design/frontend.md`, `oc07-ux-web-p123-2027-01-01.md`) | **~95%** (`main.tsx`, `App.tsx`, `Worklist.tsx`, `WebDesk.tsx`, `Clinical.tsx`, `Doctor.tsx`, `Technician.tsx`, `Guidance.tsx`, `MedicalRecords.tsx`, `LegacyEntry.tsx`, `Board.tsx`, `Reports.tsx`, `WebSystem.tsx`, `Settings.tsx`, `SimulationPage.tsx`) | **VERIFIED TRÊN CHROMIUM** (Chạy ứng dụng thật, chụp **84 ảnh PNG** trên **12 màn × 7 kích thước** `320×680` → `1920×1080`, đo tràn ngang & vùng chạm) | • Cảm giác chạm thực tế trên màn cảm ứng điện thoại thật khi tay ướt/dính dầu<br>• Phép đo **Quy tắc 3 giây** với nhân viên thật<br>• Trình đọc màn hình (NVDA/VoiceOver) & đầu đọc QR USB vật lý | Theo `AGENTS.md:36`, không được kết luận đạt Quy tắc 3 giây khi chưa đo trực tiếp với nhân viên phòng khám thật (`mục 1.14, 8.14, 9.3`). |
| **7. Hạ tầng Triển khai Linux VPS & Sao lưu OneDrive PITR** | **100%** (`08-web-vps.md`, `deploy/production/README.md`, `oc07-linux-install.md`, `oc07-wal-link-recovery.md`) | **100%** (`scripts/web/{site,install-fresh,backup,wal,onedrive}.mjs`, `deploy/production/*`) | **PARTIALLY VERIFIED** (Kiểm tra logic `site.mjs` / `composeWebAccess` và đối chiếu kết quả diễn tập PG18/WSL2 local) | • Chạy systemd + Nginx TCP/TLS trên **VPS Linux riêng của khách hàng**<br>• Đẩy & tải khôi phục từ **tenant Microsoft 365 OneDrive tổ chức thật** sang máy Linux độc lập | Khách hàng chưa mua/bàn giao VPS sản xuất riêng và chưa cấp quyền kho M365 OneDrive thật (`mục 1.18, 8.1–8.10, 8.21–8.24`). |

---

## 3. DANH MỤC ĐẦY ĐỦ TỆP ĐẦU RA & BẰNG CHỨNG KIỂM TOÁN ĐÃ LƯU TRỮ

Toàn bộ tài liệu và bằng chứng dưới đây nằm trong `Docs/audit/full-project-review-2027-01-02/` (đã kiểm tra **0 mật khẩu thật, 0 khóa bí mật, 0 token phiên, 0 dữ liệu bệnh nhân thật**):

### 3.1. Bộ 18 Báo cáo Kiểm toán Chuyên sâu (Markdown)
1. `00-EXECUTIVE-SUMMARY.md` — Báo cáo tổng hợp điều hành, Điểm sức khỏe dự án & Kết luận Go/No-Go.
2. `01-PRODUCT-ANALYSIS.md` — Phân tích giá trị sản phẩm, bảng phân loại tính năng & 10 Product KPIs (`Agent 01 PA`).
3. `02-PRODUCT-SCOPE-AND-BACKLOG.md` — Tầm nhìn, truy vết Scope Creep, MoSCoW & tiêu chí nghiệm thu 4 tầng (`Agent 02 PO`).
4. `03-PROJECT-STATUS-AND-RISKS.md` — Tiến độ thực tế, đường găng, nợ kỹ thuật & ước lượng `P50/P90` (`Agent 03 PM`).
5. `04-BUSINESS-LOGIC-AUDIT.md` — Kiểm toán vòng đời bệnh nhân `5.1–5.6`, 11 đơn vị đếm, máy trạng thái & xung đột (`Agent 04 BA`).
6. `05-HEALTHCARE-AND-COMPLIANCE.md` — Kiểm toán nghiệp vụ YHCT, BHYT `XML3` & văn bản pháp luật Việt Nam (`Agent 05 Healthcare`).
7. `06-ARCHITECTURE-AUDIT.md` — Kiểm toán kiến trúc 5 tầng, Split-Brain HTTPS & 10 kịch bản đồng thời (`Agent 06 Architect`).
8. `07-DATABASE-AND-DATA-INTEGRITY.md` — Kiểm toán 62 bảng PostgreSQL 18.7, 6 GiST constraints, ACL & 21 ca rủi ro cao (`Agent 06 DB`).
9. `08-SCHEDULING-ALGORITHM-AUDIT.md` — Kiểm toán toán học bộ giải, 20 kịch bản mô phỏng `S01–S20` & 5 bài tối ưu `OPT-1..5` (`Agent 07 Scheduling`).
10. `09-UI-UX-AUDIT.md` — Kiểm toán UI/UX theo 6 vị trí, kết quả đo 7 khung nhìn & kiến trúc Frontend ShopeeClone (`Agent 08 UI/UX`).
11. `10-QA-AND-TEST-COVERAGE.md` — Kết quả thực thi kiểm thử độc lập & phân tích 5 điểm mù kiểm thử (`Agent 09 QA`).
12. `11-REQUIREMENTS-TRACEABILITY.md` — Ma trận truy vết yêu cầu xuyên suốt từ lời khách đến test case (`Agent 04 & 09`).
13. `12-FINDINGS-AND-BUG-BACKLOG.md` — Hồ sơ chi tiết 22 phát hiện kiểm toán (`FIND-001..022`) đủ 20 trường chuẩn Mục 9.
14. `13-OVER-ENGINEERING-REVIEW.md` — Đánh giá thiết kế quá mức & Top 10 hạng mục đơn giản hóa ngay.
15. `14-DEPLOYMENT-READINESS.md` — Đánh giá sẵn sàng triển khai Demo / UAT / Pilot / Production & DR.
16. `15-RECOMMENDED-ROADMAP.md` — Lộ trình 7 giai đoạn sau kiểm toán theo rủi ro và phụ thuộc thực tế.
17. `16-BUSINESS-QUESTIONS.md` — 10 câu hỏi nghiệp vụ & pháp lý cần Chủ phòng khám chốt.
18. `17-AUDIT-COVERAGE-AND-EVIDENCE.md` — Ma trận độ phủ kiểm toán, Source of Truth & danh mục bằng chứng (tệp này).

### 3.2. Bộ 08 Bảng Ma trận Dữ liệu (CSV mở trực tiếp bằng Excel)
- `findings-register.csv` (`22` phát hiện `FIND-001..022`)
- `test-case-matrix.csv` (`19` nhóm/ca kiểm thử thực nghiệm đủ 11 cột bắt buộc)
- `permission-matrix.csv` (`9` vai trò/vị trí × quyền × điều kiện bảo vệ server × trạng thái Remote HTTPS)
- `business-rules-matrix.csv` (`16` nhóm quy tắc nghiệp vụ cốt lõi × phân loại pháp lý 6 cấp)
- `risk-register.csv` (`8` rủi ro cấp dự án và kế hoạch giảm thiểu)
- `scheduling-benchmark.csv` (`21` dòng kết quả thực nghiệm `S01..S20` với 19 cột đo lường)
- `requirements-traceability-matrix.csv` (`16` chuỗi yêu cầu toàn trình `REQ-01..16`)
- `uat-checklist.csv` (`7` gói kịch bản nghiệm thu hiện trường cho 6 vị trí + Chủ phòng khám)

### 3.3. Thư mục Bằng chứng Thực nghiệm (`evidence/`)
- `evidence/scheduling-audit-benchmark.mjs`, `evidence/scheduling-benchmark-results.json`, `evidence/scheduling-run.log`
- `evidence/run-live-audit.mjs`, `evidence/run-pg18-suites.mjs`
- `evidence/db-schema-audit.json` (trích xuất trực tiếp từ `PostgreSQL 18.7`)
- `evidence/live-qa-results.json`, `evidence/qa-run.log`, `evidence/pg18-integration-sample.log`
- `evidence/ui-viewport-metrics.json` và **`84` tệp ảnh chụp giao diện thực tế** trong `evidence/screenshots/*.png` (`12 màn hình × 7 kích thước`).
