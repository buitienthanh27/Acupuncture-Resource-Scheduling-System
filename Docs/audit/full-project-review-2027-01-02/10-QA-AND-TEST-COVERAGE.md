# 10 — KIỂM TOÁN ĐỘC LẬP CHẤT LƯỢNG KIỂM THỬ & ĐỘ PHỦ QA (QA & TEST COVERAGE)

- **Chuyên gia chủ trì:** `AGENT 09 — Senior QA Lead & Software Tester`
- **Môi trường thực thi kiểm thử độc lập:** Windows x64 · Node `24.21.0` · Vitest `4.1.12` · Cụm `PostgreSQL 18.7` khởi tạo cô lập trên cổng loopback ngẫu nhiên · Trình duyệt `Chromium 159.0.8154.113` (Playwright) · **100% dữ liệu giả lập (0 dữ liệu bệnh nhân thật)**.
- **Ma trận Test Case đầy đủ 11 trường:** [test-case-matrix.csv](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/test-case-matrix.csv)
- **Nhật ký chạy thực tế:** [evidence/qa-run.log](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/evidence/qa-run.log), [evidence/pg18-integration-sample.log](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/evidence/pg18-integration-sample.log), [evidence/live-qa-results.json](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/evidence/live-qa-results.json), [evidence/scheduling-run.log](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/evidence/scheduling-run.log).

---

## 1. TỔNG HỢP KẾT QUẢ THỰC THI KIỂM THỬ ĐỘC LẬP CỦA HỘI ĐỒNG AUDIT

Không chấp nhận việc chỉ đọc báo cáo test cũ trong kho mã, Hội đồng QA đã tự khởi tạo cụm PostgreSQL 18.7 độc lập, tự dựng lại cả backend (`tsconfig.build.json`) lẫn frontend (`npm run web:build`), chạy bộ kiểm thử sẵn có và **viết thêm 3 bộ harness kiểm toán độc lập** (`scheduling-audit-benchmark.mjs`, `run-live-audit.mjs`, `run-pg18-suites.mjs`) để đánh giá cả Happy Path, Alternative Path và Exception/Adversarial Path:

| Hạng mục kiểm thử | Quy mô đã chạy trực tiếp | Trạng thái QA | Kết quả & Phát hiện cốt lõi |
| --- | --- | :---: | --- |
| **Static Analysis, Typecheck & Architecture AST** (`TC-STATIC-01`) | 3 `tsconfig`, ESLint 10, `scripts/architecture.mjs` (600+ tệp nguồn) | **VERIFIED PASS** | `EXIT = 0` — 0 lỗi kiểu, 0 vi phạm ranh giới 5 tầng & 3 chủ bảng. |
| **OpenSpec & Process Governance** (`TC-SPEC-01`) | 12 tệp spec strict + 9 kiểm tra quy trình | **VERIFIED PASS** | `12/12` OpenSpec strict PASS; `9/9` check-process PASS. |
| **Unit, HTTP Contract & Frontend Component Tests** (`TC-UNIT-01`) | **88 tệp test · 626 test cases** (`tests/unit`, `tests/http`, `tests/frontend`) | **VERIFIED PASS** | **626/626 PASS** *(lưu ý: phải truyền `--exclude=tmp/**` nếu còn thư mục clone G5 trong `tmp/` — `FIND-022`)*. |
| **Database Schema, GiST Constraints & Least-Privilege ACL** (`TC-DB-01`) | 44 tệp migration SQL trên **PostgreSQL 18.7 thật** (`62` bảng, `1.084` constraints) | **VERIFIED PASS** | Xác nhận 6 ràng buộc GiST chống trùng tài nguyên, `audit_logs` cấm `UPDATE/DELETE`, bảng ảnh CCCD khóa `REVOKE ALL` (`5.14A`). |
| **Database & Concurrency Integration Tests trên PG18.7** (`TC-PG18-01`) | **5 bộ tích hợp nặng · 63 bài test giao dịch PG18 thật** (`oc07-web-access`, `scheduling-contention`, `execution-midnight`, `discharges`, `daily-executions`) | **VERIFIED PASS** | **63/63 PASS (`172,39 giây`)** — chống tranh chấp giường đồng thời, chuẩn xác qua `00:00` nửa đêm, bàn giao hồ sơ giữ nguyên câu hỏi treo. |
| **Security & Session Isolation Live Probes** (`TC-SEC-01`, `TC-SEC-02`, `TC-CLIN-01`) | Kiểm tra trực tiếp trên Chromium 159 + Express 5 đang chạy | **VERIFIED PASS** | Thiếu CSRF bị chặn `403`, logout thu hồi phiên tức thì (`204 → 401`), lệch `X-ClinicFlow-Viewer` liên tab bị chặn `401`, chặn bác sĩ tự duyệt chạy lại máy mình vừa làm. |
| **Remote HTTPS Deployment Routing Probe** (`TC-ARCH-01`) | Khởi tạo `composeWebAccess(..., local = undefined)` đúng chế độ VPS Linux | **VERIFIED FAIL** | **Phát hiện lỗi `P0` (`FIND-001`):** Gỡ toàn bộ Web Admin, Danh mục, Nguồn lực & Báo cáo khi `local = undefined`; `OWNER`/`ADMIN` không đăng nhập được trên trình duyệt. |
| **State Transition & RBAC Matrix Probes** (`TC-RBAC-01`, `TC-RBAC-02`) | Tổ hợp `W5A (dedicatedRecords = false)` × `W9/POS-26` và `SaveWebAccount (ADMIN + DOCTOR)` | **VERIFIED FAIL** | **Phát hiện 2 lỗi `P1` (`FIND-004`, `FIND-005`):** Bác sĩ phụ trách hồ sơ theo `W5A` bị tước rỗng `deliveryGrants`; Chủ PK/Admin bị cấm XOR giữ vị trí `DOCTOR`. |
| **Scheduling Stress, Boundary & Optimality Simulation** (`TC-SCHED-01..04`) | **20 kịch bản mô phỏng ca `S01..S20` + 5 bài đối chứng tối ưu `OPT-1..5`** | **VERIFIED FAIL (3 lỗi logic/hiệu năng)** | `0` vi phạm ràng buộc cứng trên cả 20 kịch bản, NHƯNG phát hiện suy giảm nghịch biến khi `>= 6` NV (`FIND-002`), chặn chồng pha đơn `>= 3` mục (`FIND-007`) và `gapFinder` bỏ sót máy lưu động (`FIND-010`). |
| **Responsive & Accessibility 7-Viewport Live UI Audit** (`TC-UI-01`) | **12 màn hình × 7 kích thước (`320×680` → `1920×1080`) = 84 ảnh PNG thật** | **PARTIALLY VERIFIED** | `0/84` khung tràn ngang, `0` gạch cạnh trái trái chuẩn; còn một số nút phụ `< 44×44px` (`FIND-020`). |
| **Field Devices, 2 Networks (Wi-Fi/4G) & Real Staff UAT** (`TC-ONSITE-01`) | Điện thoại iOS/Android vật lý, đầu đọc QR quầy, đại diện 6 vị trí thật | **NOT TESTED** | Môi trường kiểm toán local không có thiết bị vật lý & nhân sự phòng khám (`42` mục `OC-07` mở). |
| **Organization M365 OneDrive Offsite PITR** (`TC-ONSITE-02`) | Kho Microsoft 365 OneDrive tổ chức thật + máy Linux độc lập | **BLOCKED** | Chưa được cấp quyền kết nối tenant M365 OneDrive thật của khách hàng (`8.8, 8.24`). |
| **Legacy HIS Field Mapping & Facility License Check** (`TC-BIZ-01`) | Mẫu ẩn danh HIS/BHYT cũ + Giấy phép hoạt động KCB của phòng khám | **REQUIRES BUSINESS CONFIRMATION** | Cần khách hàng cung cấp mẫu HIS cũ và ký biên bản chuyên môn `D01–D12` (`16-BUSINESS-QUESTIONS.md`). |

---

## 2. PHÂN TÍCH "KHOẢNG TRỐNG KIỂM THỬ" (WHY EXISTING 626+ TESTS PASSED YET MISSED `FIND-001..010`)

Mặc dù kho mã có tới **184 tệp test (`32.078 dòng`)** với chất lượng kiểm thử giao dịch, biên nửa đêm và hồi quy UI rất công phu, Hội đồng QA chỉ ra **5 điểm mù phương pháp luận (Test Blindspots)** khiến bộ test hiện có đều xanh nhưng vẫn lọt các lỗi `P0/P1`:

1. **Điểm mù 1 — Lạm dụng `LoopbackPortal` trong kiểm thử Web E2E (`lọt FIND-001`):**
   - Hầu hết script Playwright (`web-smoke.mjs`, `oc07-service-values.mjs`, `system-smoke.mjs`) đều khởi động máy chủ qua `scripts/web.mjs` (`startLocalWeb`), nơi biến `local` (`localPortal`) luôn bật để nối tắt `owner`/`admin` sang router desktop cũ! Các bài test `serveStationHost` (`local = undefined`) chỉ kiểm 6 vị trí vận hành và CLI `site.mjs`, chưa có bài E2E nào thử **Chủ phòng khám mở trình duyệt HTTPS từ xa để xem Báo cáo ngày hay sửa Danh mục**.
2. **Điểm mù 2 — Tập dữ liệu test Điều phối dùng số nhân viên nhỏ (`2–4 KTV`) (`lọt FIND-002`):**
   - Các fixture kiểm thử điều phối (`oc02-demo.sql`, `team.sql`, `dispatch.sql`) chỉ tạo từ 2 đến 4 kỹ thuật viên nên $N_{\text{staff}}^4 \le 256 \ll 10.000$. Chưa có bài kiểm thử tham số hóa (parameterized scaling test) tăng dần $N_{\text{staff}} = 5 \to 9$ trên hàng chờ hỗn hợp để kiểm tra tính đơn điệu không giảm của thông lượng (`Throughput(N + 1) >= Throughput(N)`).
3. **Điểm mù 3 — Kiểm thử đơn lẻ từng tính năng thay vì tổ hợp chéo cấu hình (`Pairwise Config Testing`) (`lọt FIND-004`, `FIND-007`):**
   - `W5A` (`dedicatedRecords = false`) được test riêng cho `COMPLETE_RECORD`, còn `W9` / `POS-26` được test riêng với `dedicatedRecords = true` (`position = 'RECORDS'`), thiếu bài test tổ hợp `dedicatedRecords = false` × `W9 / Xuất kỳ 7 ngày`.
   - Tương tự, chồng pha `W7A` chỉ được test với đơn đúng 2 thủ thuật (`Điện châm + Cứu`), thiếu trường hợp tương đương (equivalence partition) đơn 3 thủ thuật (`Điện châm + Cứu + Xoa bóp`).
4. **Điểm mù 4 — Thiếu bài đối chiếu chéo bất biến giữa `solve()` và `gapFinder()` (`lọt FIND-010`):**
   - Chưa có property-based / metamorphic test kiểm tra bất biến: *"Nếu `solve()` xếp được 1 ca chương trình $P$ ngay tại `asOf`, thì `gapFinder(snapshot, [P])` bắt buộc phải báo $\ge 1$ khoảng trống"*.
5. **Điểm mù 5 — Kiểm thử UI tự động chưa đo "Chi phí thao tác con người" (Human Ergonomic Cost) (`lọt FIND-003`, `FIND-006`):**
   - Playwright bấm 9 modal xác nhận `W9` trong 200ms không thấy mệt, nhưng nhân viên Hồ sơ bấm 720 modal cho 80 bệnh nhân cuối ngày sẽ tê liệt vận hành. Cần đưa ngưỡng ngân sách thao tác (`<= 5 chạm/ca KTV`, `<= 1 xác nhận/lượt W9`) vào tiêu chí nghiệm thu UAT.
