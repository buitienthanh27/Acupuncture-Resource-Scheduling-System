# 12 — SỔ ĐĂNG KÝ PHÁT HIỆN KIỂM TOÁN & BACKLOG LỖI (ĐẦY ĐỦ 20 TRƯỜNG MỤC 9)

> Trạng thái và số liệu dưới đây ghi nhận lần đo gốc. Xem [kết quả kiểm lại sau 4af491d](../../process/evidence/oc07-4af491d-audit-followup.md) trước khi sử dụng để quyết định triển khai.

- **Chủ trì hợp nhất:** `Lead Auditor` (Hợp nhất & khử trùng lặp từ 9 chuyên gia `AGENT 01` → `AGENT 09`)
- **Bảng tóm tắt CSV:** [findings-register.csv](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/findings-register.csv)
- **Thống kê phân bố:** Tổng cộng **22 phát hiện độc lập** (`P0`: **1** · `P1`: **8** · `P2`: **9** · `P3`: **4**), phân biệt rõ 5 bản chất: `Lỗi đã xác minh` (**9**), `Rủi ro tiềm ẩn` (**3**), `Khoảng trống yêu cầu` (**2**), `Đề xuất cải tiến` (**5**), `Quyết định cần chủ dự án xác nhận` (**3**).

---

## NHÓM `P0 — CRITICAL` (CHẶN TRIỂN KHAI TRỰC TIẾP)

### `FIND-001` — Đứt gãy kiến trúc "Hai nửa tách rời" (Split-Brain Runtime) giữa LoopbackPortal và Remote HTTPS khiến `OWNER`/`ADMIN` không thể đăng nhập trình duyệt và mất toàn bộ Web Admin, Danh mục, Nguồn lực & Báo cáo trên VPS Linux
- **Finding ID:** `FIND-001`
- **Tiêu đề:** Đứt gãy kiến trúc Split-Brain giữa `LoopbackPortal` cục bộ và máy chủ HTTPS từ xa (`local = undefined`) làm mất toàn bộ Web UI Quản trị, Danh mục, Nguồn lực, Bảng điều phối `/board` và Báo cáo trên VPS đích, đồng thời để tồn dư quyền lâm sàng quầy cũ trong `permissions.ts` ở chế độ Loopback.
- **Agent phát hiện:** `AGENT 02 (PO)` & `AGENT 06 (Solution Architect)` *(xác minh thực nghiệm bởi `AGENT 09 QA`)*.
- **Module:** Module 7 (Hệ thống), Module 5 (Báo cáo), Module 6 (Danh mục), Module 1 (Điều phối).
- **Mức độ nghiêm trọng:** `P0 — Critical` (Không thể vận hành trên môi trường VPS đích).
- **Mức độ tin cậy:** `100%` (*Phân loại: **Lỗi đã xác minh***).
- **Hiện trạng:** Trong `web-access.ts:173-180`, `api.administration` và `local.desk` (chứa toàn bộ router Danh mục, Nguồn lực, Bảng điều phối `/board`, Báo cáo ngày/ra viện/KPI/giá trị dịch vụ và Nhật ký kiểm toán) chỉ được gắn khi `if (local)` đúng. Trên máy chủ Linux đích (`scripts/web/site.mjs:81` → `serveStationHost` truyền `local = undefined`), `OWNER`/`ADMIN` đăng nhập trình duyệt bị từ chối `403 FORBIDDEN`, toàn bộ tuyến quản trị/danh mục/báo cáo trả `404`, buộc phải gõ lệnh SSH TTY `site.mjs resource/account <file.json>` (`deploy/production/README.md:54-101`) và không có cả lệnh CLI xuất Báo cáo Excel. Ngược lại, trên `localhost` (`local != undefined`), `permissions.ts:19-49` vẫn cấp mảng `desk` (`exam:complete`, `execution:any`, `course:close`) cho `OWNER/ADMIN/TEAM_LEAD`.
- **Hành vi mong đợi:** Theo `W1B` và `AGENTS.md:9` (*"Một website, một đăng nhập... RBAC theo hành động"*), trên máy chủ HTTPS từ xa, `OWNER` và `ADMIN` phải đăng nhập được qua trình duyệt để sử dụng Web UI Hệ thống, Danh mục, Nguồn lực/Lịch trực và Báo cáo/Excel, đồng thời bị chặn `403` trước mọi hành động lâm sàng chuyên môn.
- **Bằng chứng:** Kết quả `TC-ARCH-01` (`VERIFIED FAIL`: `hasAdminRoutes=false, hasReportRoutes=false` trong `evidence/live-qa-results.json`) và tài liệu vận hành `deploy/production/README.md:54-101`.
- **Đường dẫn file và dòng code liên quan:** `src/backend/presentation/routers/web-access.ts:76-78, 173-180, 191-198`; `scripts/web/site.mjs:76-118`; `src/backend/domain/identity/permissions.ts:4-49`; `src/backend/bootstrap/container.ts:61-113`.
- **Các bước tái hiện:** (1) Khởi tạo `composeWebAccess(uow, hostEndpoint, limits, undefined)`; (2) Gửi `POST /api/v1/auth/login` với tài khoản `owner` → nhận `403 FORBIDDEN`; (3) Gửi `GET /api/v1/reports/daily` hoặc `GET /api/v1/system/accounts` → nhận `404 NOT_FOUND`.
- **Nguyên nhân gốc:** Khi chuyển từ bản Electron 1 máy (`OC-01..06`) sang Web (`OC-07`), đội phát triển dùng `LoopbackPortal` nối tạm sang `protectedApi` cũ trên `localhost` để test UI nhưng chặn gắn `protectedApi` lên HTTPS từ xa (vì sợ hở quyền lâm sàng mảng `desk`) mà chưa tách riêng một `managementWebRouter` sạch cho HTTPS.
- **Tác động đến người dùng:** Chủ phòng khám và Quản trị viên hoàn toàn không thể dùng phần mềm trên trình duyệt từ xa để điểm danh nhân viên đi làm/nghỉ đầu ca, chỉnh lịch nghỉ lễ, tạo tài khoản, thu hồi phiên hay xem/xuất báo cáo.
- **Tác động đến dữ liệu:** Nếu vá ẩu bằng cách bật `local` trên VPS, `OWNER/ADMIN/TEAM_LEAD` sẽ lộ quyền ghi lâm sàng quầy cũ; nếu giữ nguyên, thao tác nhập JSON thủ công qua SSH rất dễ sai phiên bản hoặc lệch danh mục.
- **Tác động đến vận hành:** Chặn cứng 100% khả năng chạy UAT từ xa, Pilot và Production trên VPS khách hàng.
- **Giải pháp đề xuất:** (1) Xóa toàn bộ quyền ghi lâm sàng (`exam:*`, `diagnosis:*`, `order:verify`, `execution:*`, `course:close`) khỏi mảng `desk` trong `permissions.ts`; (2) Hỗ trợ phiên trình duyệt `BrowserTokens` cho ngữ cảnh quản trị `OWNER`/`ADMIN` trên `webAccessRouter`; (3) Gắn trực tiếp `api.administration`, `catalogRouter`, `resourcesRouter`, `reportsRouter`, `pricesRouter` và `auditRouter` lên `webAccessRouter` (cả khi `local === undefined`) dưới middleware kiểm quyền quản lý tường minh (chỉ giữ `InitializeOwner`, `RecoverOwner`, `RegisterWorkstation` trên CLI `site.mjs`).
- **Phương án thay thế:** Triển khai một cổng quản trị nội bộ qua VPN/WireGuard riêng (vẫn phải tách quyền lâm sàng cũ khỏi `permissions.ts` nên giải pháp gắn thẳng lên `webAccessRouter` chuẩn hơn nhiều).
- **Chi phí và độ phức tạp dự kiến:** Trung bình (`M`, `2–3 ngày công` của 1 Senior Backend Engineer).
- **Acceptance Criteria sau khi sửa:** Trên máy chủ HTTPS chạy với `local === undefined`: (1) `OWNER` và `ADMIN` đăng nhập trình duyệt thành công và thao tác đủ Hệ thống, Danh mục, Nguồn lực, Lịch trực, Báo cáo ngày/Ra viện/KPI/Giá trị dịch vụ; (2) Mọi request từ phiên `OWNER`/`ADMIN` gọi vào endpoint khám/ký chỉ định/thực hiện thủ thuật đều bị chặn `403 FORBIDDEN`.
- **Test Case cần bổ sung:** Bộ kiểm thử tích hợp HTTP/Playwright chạy với `local === undefined` (`serveStationHost`) bao phủ đăng nhập `OWNER`/`ADMIN`, CRUD danh mục, đổi trạng thái `ON_DUTY`, xuất `.xlsx` Báo cáo ngày và kiểm thử âm tính chặn ghi lâm sàng.

---

## NHÓM `P1 — HIGH` (SAI LỆCH LOGIC/ĐIỀU PHỐI HOẶC MA SÁT NGHIÊM TRỌNG)

### `FIND-002` — Nghịch lý suy giảm nghịch biến tổ hợp trong bộ giải điều phối (`solve.ts` / `generate.ts`): 9 nhân viên chỉ hoàn tất 22/36 bệnh nhân (chờ TB 103,95 phút) trong khi 5 nhân viên hoàn tất 36/36 bệnh nhân (chờ TB 7,42 phút)
- **Finding ID:** `FIND-002`
- **Tiêu đề:** Bùng nổ tổ hợp hoán vị nhân viên $N_{\text{staff}}^4$ khi tắt cắt tỉa đối xứng trên đơn máy/đa thủ thuật làm cạn ngân sách `candidates = 10.000` ngay ở Bệnh nhân #1 và trả về lịch rỗng cho 8 giường còn lại.
- **Agent phát hiện:** `AGENT 07 (Scheduling & Optimization Engineer)`.
- **Module:** Module 1 (Điều phối).
- **Mức độ nghiêm trọng:** `P1 — High`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Lỗi đã xác minh***).
- **Hiện trạng:** Khi hàng chờ có đơn Điện châm hoặc đa thủ thuật, `parallelChoice` (`solve.ts:207`) và `bedClasses` (`solve.ts:276`) bị vô hiệu hóa. Hàm `staffed()` (`generate.ts:173-232`) vét cạn mọi tổ hợp nhân viên cho 4 pha của Bệnh nhân #1 trên 9 giường ($9 \times 2 \times 9^4 = 118.098 > 10.000$), làm bật cờ `budget.limited` (`solve.ts:304-310`) và dừng tìm kiếm sớm chỉ với 1 bệnh nhân được xếp mỗi chu kỳ.
- **Hành vi mong đợi:** Tăng số nhân viên đủ năng lực trực ca từ 5 lên 7–9 người phải giữ nguyên hoặc tăng thông lượng phục vụ và giảm thời gian chờ, sử dụng hết số giường/nhân viên đang rảnh ngay tại `asOf`.
- **Bằng chứng:** Kết quả thực nghiệm `S01..S05` và `S08` trong [evidence/scheduling-benchmark-results.json](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/evidence/scheduling-benchmark-results.json) (`S05` 5 NV: `36/36` BN, chờ TB `7,42p`; `S01` 9 NV: `22/36` BN, chờ TB `103,95p`; `S08` đa thủ thuật 7 NV: `7/32` BN).
- **Đường dẫn file và dòng code liên quan:** `src/backend/domain/scheduling/solve.ts:205-267, 276, 304-310`; `src/backend/domain/scheduling/generate.ts:173-232`.
- **Các bước tái hiện:** Chạy `node Docs/audit/full-project-review-2027-01-02/evidence/scheduling-audit-benchmark.mjs` và đối chiếu dòng `S01..S05`, `S08` trong `scheduling-benchmark.csv`.
- **Nguyên nhân gốc:** Dùng chung một ngân sách phẳng `candidates = 10.000` cho cả cây DFS đa bệnh nhân mà không giới hạn/cắt tỉa số hoán vị phân công nhân viên tương đương bên trong một lượt đơn lẻ (`placements()`).
- **Tác động đến người dùng:** Điều phối viên bấm xem gợi ý trong ca đông có 7–9 KTV nhưng hệ thống chỉ đề xuất xếp nhỏ giọt 1 giường/lần hoặc báo hết ngân sách tính toán dù phòng còn nhiều giường và KTV rảnh.
- **Tác động đến dữ liệu:** Không làm sai lệch hay trùng lịch (`0` vi phạm ràng buộc), nhưng làm phương án gợi ý dưới tối ưu nghiêm trọng.
- **Tác động đến vận hành:** Giảm tới 35–40% công suất thông lượng tự động trong ca cao điểm thực tế của phòng khám.
- **Giải pháp đề xuất:** (1) Đặt trần cắt tỉa theo từng lượt (`perVisitOptionsLimit`, giữ top `24–32` phương án tại `earliest` theo điểm giữ một người xuyên suốt + cân tải); (2) Trong `staffed()`, gộp các nhân viên rảnh có cùng tập kỹ năng và tải hiện tại vào một lớp tương đương (symmetry breaking) và chỉ thử tách người `allowCloseoutHandoff` khi nhân viên thiết lập không rảnh ở mốc thu máy.
- **Phương án thay thế:** Chuyển sang gán tham lam theo từng lượt có khóa tái tối ưu cục bộ 2-opt giữa các giường ở cùng mốc `asOf` khi `budget.limited` xảy ra.
- **Chi phí và độ phức tạp dự kiến:** Trung bình (`M`, `2–3 ngày công`).
- **Acceptance Criteria sau khi sửa:** Chạy lại `S01..S05` và `S08`: với `6, 7, 8, 9` nhân viên, số bệnh nhân hoàn tất đạt `36/36` (không thấp hơn `S05` 5 nhân viên), thời gian chờ trung bình `<= 7,5 phút`, `0` vi phạm ràng buộc cứng và thời gian giải mỗi lần `< 200 ms`.
- **Test Case cần bổ sung:** Kiểm thử bất biến đơn điệu `tests/unit/scheduling-scaling.test.ts` với $N_{\text{staff}} \in \{5, 6, 7, 8, 9, 12\}$ trên 36 bệnh nhân đa thủ thuật.

---

### `FIND-003` — Ma sát thao tác quá cao tại giường bệnh cho KTV (8–10 lần chạm/ca, ép gõ văn bản lý do khi xong sớm dù vài giây, khóa cứng 120 giây nút Xác nhận sạch và thiếu đổi nhanh bằng PIN trên máy phòng dùng chung)
- **Finding ID:** `FIND-003`
- **Tiêu đề:** Giao diện thực hiện thủ thuật (`Technician.tsx`) tạo gánh nặng thao tác lớn và thiếu cơ chế chuyển nhanh phiên cá nhân bằng PIN trên máy tính dùng chung tại phòng thủ thuật.
- **Agent phát hiện:** `AGENT 01 (PA)` & `AGENT 08 (UI/UX Designer)`.
- **Module:** Module 3 (Khám và điều trị).
- **Mức độ nghiêm trọng:** `P1 — High`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Rủi ro tiềm ẩn***).
- **Hiện trạng:** Một ca `Điện châm + Cứu` đòi 8–10 lần bấm. Nếu bấm `Hoàn tất` khi `now < x.deadline` dù chỉ vài giây, `Technician.tsx:591, 616-658` chặn lại bắt gõ văn bản `Lý do hoàn tất sớm`. Sau khi bấm `Rời giường`, nút `Xác nhận sạch` bị khóa cứng `disabled={wait > 0 || !mayClean}` (`Technician.tsx:547`) suốt 120 giây. Đổi KTV trên máy phòng chung phải đăng xuất JWT hoàn toàn và gõ lại tên đăng nhập + mật khẩu dài >= 12 ký tự.
- **Hành vi mong đợi:** Phù hợp lời khách tại `5.m4a` (`36:35–41:15`, `53:50–56:10`): thao tác 1 chạm cho luồng chuẩn, không bắt gõ văn bản khi chênh lệch thời gian nhỏ hợp lệ, không bắt đứng chờ đồng hồ 2 phút mới cho bấm xác nhận đã dọn giường, và đổi KTV trên máy phòng trong `<= 3 giây`.
- **Bằng chứng:** Mã nguồn `Technician.tsx:540-668`, `Worklist.tsx:96-108` và bản trích ghi âm `Docs/requirements/oc07-2026-12-22/5.md`.
- **Đường dẫn file và dòng code liên quan:** `src/frontend/src/features/clinical/Technician.tsx:540-668`; `src/backend/application/use-cases/patients/visit-workflow.ts` (`COMPLETE_STEP` `earlyReason`); `src/frontend/src/features/account/Worklist.tsx:96-108`.
- **Các bước tái hiện:** Đăng nhập `tech` tại `/worklist`, bắt đầu một bước Xoa bóp 20 phút, bấm `Hoàn tất` ở phút 19:30 → bị chặn bởi Sheet bắt gõ `Lý do hoàn tất sớm`; sau khi hoàn tất và bấm `Bắt đầu vệ sinh`, nút `Xác nhận sạch` bị vô hiệu hóa cứng trong 120 giây.
- **Nguyên nhân gốc:** Thiết kế quy tắc chống làm tắt thời lượng trên lý thuyết nhưng chưa tính tới điều kiện tay nhân viên dính cồn/dầu xoa bóp và mô hình 4–6 nhân viên dùng chung 1 máy tính/tablet trong phòng.
- **Tác động đến người dùng:** Gây ức chế lớn cho nhân sự thực hiện thủ thuật trong giờ cao điểm (>200 lượt thủ thuật/ngày).
- **Tác động đến dữ liệu:** Nguy cơ rất cao các KTV trong cùng phòng sẽ để 1 tài khoản đăng nhập suốt buổi và bấm chung trên tài khoản đó → **làm sai lệch hoàn toàn người thực hiện pháp lý** trong Báo cáo ngày, Giá trị dịch vụ `1.17A` và đối soát `W9`.
- **Tác động đến vận hành:** KTV bỏ bấm thời gian thực, dồn cuối ca nhờ Hướng dẫn/Điều phối nhập bù làm mất giá trị thời gian thực của Bảng điều phối.
- **Giải pháp đề xuất:** (1) Cho phép dung sai hoàn tất sớm cấu hình được (mặc định `<= 3 phút`) không cần lý do; ngoài ngưỡng đó dùng **chip lý cho 1 chạm** thay vì bắt gõ tự do; (2) Cho phép bấm `Đã dọn sạch` ngay khi lau dọn xong còn hệ thống tự nhả giường sang `READY` đúng mốc hết đệm `2 phút`; (3) Thêm tính năng **Chuyển nhanh người thực hiện tại trạm phòng bằng mã PIN cá nhân 4–6 số** (vẫn cấp session/token đúng `userId` riêng).
- **Phương án thay thế:** Bắt buộc 100% nhân viên dùng điện thoại cá nhân riêng (nhưng vẫn phải nới dung sai `earlyReason`, bỏ đứng chờ 120s và tháo rào cản mTLS `FIND-009`).
- **Chi phí và độ phức tạp dự kiến:** Trung bình (`M`, `2 ngày công`).
- **Acceptance Criteria sau khi sửa:** Luồng chuẩn 1 ca kết hợp giảm còn `<= 5` lần chạm, `0` lần gõ bàn phím; đổi KTV A sang KTV B trên máy phòng qua PIN mất `<= 3 giây` và ghi đúng `employeeId` thực hiện.
- **Test Case cần bổ sung:** E2E test luân phiên 2 KTV qua PIN trên cùng máy trạm và test hoàn tất trong/ngoài biên độ dung sai 3 phút.

---

### `FIND-004` — Xung đột khóa chéo (`Catch-22`) giữa chế độ `W5A` (tắt phòng Hồ sơ riêng, giao Bác sĩ phụ trách hồ sơ cuối đợt) với quyền sao chép `W9` & xuất kỳ 7 ngày (`deliveryGrants`)
- **Finding ID:** `FIND-004`
- **Tiêu đề:** Khi tắt phòng Hồ sơ riêng (`dedicatedRecords = false` theo `W5A`), Bác sĩ được giao hồ sơ cuối đợt bị tước toàn bộ 9 quyền `deliveryGrants` (`ENTRY_*` cho `W9` và `PERIOD_*` cho kỳ 7 ngày), còn nếu chuyển sang vị trí `RECORDS` thì bị chặn truy cập đợt đó.
- **Agent phát hiện:** `AGENT 02 (PO)` & `AGENT 04 (BA)` *(xác minh thực nghiệm bởi `AGENT 09 QA`)*.
- **Module:** Module 4 (Hồ sơ) & Module 7 (Hệ thống).
- **Mức độ nghiêm trọng:** `P1 — High`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Lỗi đã xác minh***).
- **Hiện trạng:** Khi `dedicatedRecords = false`, `requireRecordRecipient` (`positions.ts:149`) giao hồ sơ cho vị trí `DOCTOR` và `assignedRecord` (`visit-workflow.ts:242-251`) bắt buộc `actor.position === 'DOCTOR'`. Thế nhưng `positions.ts:60-61, 98` lại viết cứng `const delivery = position === 'RECORDS' ? deliveryGrants.filter(has) : []`, và `visit-workflow.ts:1068-1070` chặn `REQUEST_DETAIL` cuối đợt nếu `actor.position !== 'RECORDS'`.
- **Hành vi mong đợi:** Ở phòng khám không có phòng Hồ sơ riêng (`W5A`), Bác sĩ phụ trách hồ sơ cuối đợt phải thực hiện trọn vẹn được việc đối chiếu/sao chép `W9`, xuất tệp kỳ 7 ngày và yêu cầu bổ sung trên đợt mình phụ trách.
- **Bằng chứng:** Kết quả `TC-RBAC-01` (`VERIFIED FAIL`: `mayCompleteRecord=true, mayRecordDischarge=true, delivery=[]` trong `evidence/live-qa-results.json`).
- **Đường dẫn file và dòng code liên quan:** `src/backend/domain/identity/positions.ts:48-62, 98, 143-149`; `src/backend/domain/identity/templates.ts:95`; `src/backend/application/use-cases/patients/visit-workflow.ts:242-251, 1068-1070`.
- **Các bước tái hiện:** Tắt công tắc Phòng Hồ sơ riêng trong Cấu hình → Giao hồ sơ đợt cho Bác sĩ D → Bác sĩ D mở đợt để sao chép `W9` hoặc xuất kỳ 7 ngày → bị từ chối do thiếu `deliveryGrants`.
- **Nguyên nhân gốc:** Mâu thuẫn giả định giữa hai đợt cài đặt `4.41` (`W5A`: Bác sĩ làm hồ sơ ngay tại vị trí `DOCTOR`) và `4.44` (`W9/POS-26`: chỉ cho phép vị trí `RECORDS`).
- **Tác động đến người dùng:** Bác sĩ kiêm Hồ sơ ở cơ sở nhỏ bị kẹt không thể xuất kỳ 7 ngày hoặc đối soát `W9`.
- **Tác động đến dữ liệu:** Các đợt gán với `dedicatedRecords = false` bị treo khâu đối soát đầu ra.
- **Tác động đến vận hành:** Làm hỏng hoàn toàn tùy chọn cấu hình `W5A` dành cho phòng khám không có nhân viên Hồ sơ chuyên trách.
- **Giải pháp đề xuất:** Cho phép `personalGrants.DOCTOR` bao gồm `deliveryGrants` và mở điều kiện `selectPosition` / `REQUEST_DETAIL` cho bác sĩ được giao hồ sơ khi `dedicatedRecords = false` (hoặc thống nhất bỏ cờ chia đôi `dedicatedRecords` trên bản giao để bác sĩ chuyển sang vị trí kiêm nhiệm `RECORDS` vẫn mở được mọi hồ sơ gán cho `accountId` của mình).
- **Phương án thay thế:** Khóa cứng `dedicatedRecords = true` trên giao diện cấu hình và hướng dẫn cấp thêm vị trí `RECORDS` cho Bác sĩ kiêm nhiệm.
- **Chi phí và độ phức tạp dự kiến:** Thấp – Trung bình (`S-M`, `1–1,5 ngày công`).
- **Acceptance Criteria sau khi sửa:** Với `dedicatedRecords = false`, Bác sĩ phụ trách hồ sơ thực hiện thành công 100% chuỗi: `REQUEST_DETAIL` → `ENTRY_*` (`W9`) → `PERIOD_*` (xuất kỳ 7 ngày) → `COMPLETE_RECORD` → `RECORD_DISCHARGE`.
- **Test Case cần bổ sung:** Integration test tổ hợp `W5A (dedicatedRecords = false)` × `W9` × `POS-26`.

---

### `FIND-005` — Ràng buộc loại trừ cứng XOR (`!!roles.length === !!grants.length`) cấm Chủ phòng khám / Quản trị viên là Bác sĩ giữ vị trí chuyên môn trên cùng một tài khoản cá nhân
- **Finding ID:** `FIND-005`
- **Tiêu đề:** `SaveWebAccount` cấm tuyệt đối một tài khoản vừa có vai trò quản lý (`OWNER`/`ADMIN`) vừa có vị trí tác nghiệp (`DOCTOR`/`DISPATCH`), buộc Chủ phòng khám kiêm Bác sĩ phải dùng 2 tài khoản riêng.
- **Agent phát hiện:** `AGENT 02 (Senior PO)`.
- **Module:** Module 7 (Hệ thống).
- **Mức độ nghiêm trọng:** `P1 — High`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Lỗi đã xác minh***).
- **Hiện trạng:** `src/backend/application/use-cases/identity/web-admin.ts:65` kiểm tra `!!roles.length === !!grants.length` và ném `FORBIDDEN`; dòng `85` gọi `protectOwner(before?.roles ?? [], roles)` chặn luôn việc gắn `employeeId` bác sĩ và vị trí `DOCTOR` cho tài khoản `OWNER`.
- **Hành vi mong đợi:** Một cá nhân thật chỉ dùng **một tài khoản duy nhất**; không tự suy quyền bác sĩ từ `OWNER`/`ADMIN`, nhưng nếu người đó là bác sĩ có `EmployeeLink` (`canExamine = true`) thì được phép cấp thêm vị trí `DOCTOR` và chuyển ngữ cảnh làm việc rõ ràng (`Quản trị` ↔ `Bác sĩ`, không cộng quyền trong cùng một thao tác).
- **Bằng chứng:** `TC-RBAC-02` (`VERIFIED FAIL`) tại `src/backend/application/use-cases/identity/web-admin.ts:60-66, 85`.
- **Đường dẫn file và dòng code liên quan:** `src/backend/application/use-cases/identity/web-admin.ts:60-66, 85`; `src/backend/domain/identity/permissions.ts:109-111`.
- **Các bước tái hiện:** Gọi `SaveWebAccount.execute()` với `roles: ['ADMIN']`, `employeeId: '<id-bac-si>'` và `grants: [{ position: 'DOCTOR', ... }]` → bị từ chối `403 FORBIDDEN`.
- **Nguyên nhân gốc:** Diễn giải quá cứng quy tắc *"OWNER không tự thành bác sĩ"* thành cấm gán vị trí trên cùng tài khoản.
- **Tác động đến người dùng:** Chủ phòng khám YHCT (thường chính là Bác sĩ khám chính) phải nhớ và đăng nhập qua lại 2 tài khoản khác nhau mỗi ngày.
- **Tác động đến dữ liệu:** Phân mảnh nhật ký kiểm toán (`audit_logs`) của cùng một con người thật thành 2 `actor_user_id` rời rạc.
- **Tác động đến vận hành:** Dễ dẫn tới thói quen mở sẵn tài khoản `owner`/`admin` trên máy chung tại quầy không đăng xuất.
- **Giải pháp đề xuất:** Bỏ điều kiện XOR `!!roles.length === !!grants.length`, giữ nguyên kiểm tra `EmployeeLink` (`canExamine`/`canTreat`) và bổ sung ngữ cảnh `MANAGEMENT` vào menu chuyển vị trí của phiên (khi ở `MANAGEMENT` không có quyền ghi lâm sàng; khi ở `DOCTOR` không có quyền sửa hệ thống).
- **Phương án thay thế:** Duy trì 2 tài khoản tách biệt có quy chế đặt tên chuẩn (`bs.ten` và `quantri.ten`) nếu Chủ phòng khám chủ động muốn tách hoàn toàn mật khẩu quản trị.
- **Chi phí và độ phức tạp dự kiến:** Thấp – Trung bình (`S-M`, `1–1,5 ngày công`).
- **Acceptance Criteria sau khi sửa:** Tài khoản Bác sĩ Trưởng phòng khám giữ được cả `OWNER`/`ADMIN` và `DOCTOR` khi liên kết đúng nhân viên có `canExamine = true`; bị chặn ngay nếu nhân viên không có `canExamine`.
- **Test Case cần bổ sung:** Unit & HTTP test chuyển đổi ngữ cảnh `ADMIN ↔ DOCTOR` trên 1 tài khoản.

---

### `FIND-006` — Luồng đối chiếu nhập sang phần mềm HIS/BHYT cũ (`W9`) thiếu bảng tổng hợp toàn ngày (>80 ca/ngày), bật ~720 modal xác nhận/ngày theo từng trường lẻ và thiếu trường chuẩn `XML3` BHYT
- **Finding ID:** `FIND-006`
- **Tiêu đề:** `LegacyEntry.tsx` bắt mở từng hồ sơ lẻ, bật hộp thoại xác nhận cho từng trường đơn lẻ (`Phương pháp`, `Thời gian`, `Nhân viên`) và thiếu `Mã máy (MA_MAY)`, `Số CCHN (MA_BAC_SI)`, `Giờ y lệnh (NGAY_YL)` khi đối chiếu BHYT.
- **Agent phát hiện:** `AGENT 01 (PA)` & `AGENT 05 (Healthcare Domain Consultant)`.
- **Module:** Module 4 (Hồ sơ).
- **Mức độ nghiêm trọng:** `P1 — High`.
- **Mức độ tin cậy:** `95%` (*Phân loại: **Khoảng trống yêu cầu***).
- **Hiện trạng:** `MedicalRecords.tsx` chỉ mở `LegacyEntry` bên trong từng đợt điều trị đơn lẻ. Trong `LegacyEntry.tsx:124-150`, mỗi thủ thuật chia làm 3 trường và hàm `review()` bật modal `ask('Đã nhập vào phần mềm cũ?')` cho **từng trường một** (80 ca × 3 thủ thuật × 3 trường = ~720 modal/ngày). Đồng thời chưa hiển thị `Mã máy` đã thực hiện, `Số CCHN` người chỉ định/thực hiện và `Mã ICD` theo Bảng 3 (`XML3`) của `QĐ 130/QĐ-BYT` & `QĐ 4750/QĐ-BYT`.
- **Hành vi mong đợi:** Nhân viên Hồ sơ có một **Bảng đối soát `W9` toàn ngày** liệt kê tất cả >80 lượt đã thực hiện trong ngày với đủ các cột cần nhập sang HIS/BHYT đích, bấm Copy nhanh từng ô/dòng không hiện modal chặn, và chỉ bấm **1 nút xác nhận `"Đã nhập HIS lượt này"`** trên mỗi dòng lượt.
- **Bằng chứng:** `src/frontend/src/pages/MedicalRecords/components/LegacyEntry/LegacyEntry.tsx:124-150`; ghi âm `5.m4a` (`52:35–57:30`); chuẩn `XML3` tại `QĐ 130/QĐ-BYT` & `QĐ 4750/QĐ-BYT`.
- **Đường dẫn file và dòng code liên quan:** `src/frontend/src/pages/MedicalRecords/components/LegacyEntry/LegacyEntry.tsx:124-160`; `src/frontend/src/pages/MedicalRecords/MedicalRecords.tsx`; `src/backend/infrastructure/database/migrations/089_legacy_entry.sql`.
- **Các bước tái hiện:** Đăng nhập `records`, mở một đợt có 3 thủ thuật hoàn tất trong ngày → mở `Sao chép dữ liệu` → để đánh dấu hoàn tất cả 3 thủ thuật phải bấm qua 9 hộp thoại xác nhận riêng lẻ và không thấy mã máy điện châm đã dùng.
- **Nguyên nhân gốc:** Thiết kế biên nhận hạt mịn ở cấp trường dữ liệu khi chưa lấy được ảnh chụp mẫu giao diện ẩn danh của phần mềm HIS cũ từ khách hàng (`mục 1.16 / 8.15`).
- **Tác động đến người dùng:** Tốn thêm 1,5–2 giờ nhấp chuột đóng popup mỗi cuối ngày cho nhân viên Hồ sơ.
- **Tác động đến dữ liệu:** Thiếu `Mã máy` và `Số CCHN` khiến nhân viên vẫn phải mở sổ/màn khác tra chéo khi nhập hồ sơ BHYT.
- **Tác động đến vận hành:** Gây tồn đọng hồ sơ cuối ngày — đúng điểm đau khách hàng đã cảnh báo ở `5.m4a` (`56:10–57:30`).
- **Giải pháp đề xuất:** (1) Lấy ngay mẫu ẩn danh phần mềm HIS cũ (`UBQ-03`); (2) Bổ sung chế độ xem **Bảng đối soát `W9` toàn ngày** hiển thị sẵn `Mã/Tên BN`, `Mã ICD`, `Bác sĩ ký (Số CCHN)`, `Giờ ký`, `Thủ thuật`, `Mã máy`, `Người thực hiện (Số CCHN)`, `Giờ bắt đầu – kết thúc`; (3) Copy 1 chạm không bật modal, xác nhận hoàn tất 1 chạm ở cấp **Lượt-Ngày** (vẫn tự chuyển về `Cần kiểm lại` và tô sáng đúng ô đổi nếu dữ liệu thực hiện bị đính chính), gộp 6 quyền `ENTRY_*` thành 1 quyền.
- **Phương án thay thế:** Xuất thêm tệp Excel/CSV đúng định dạng cột import của phần mềm HIS cũ nếu HIS cũ hỗ trợ nạp file.
- **Chi phí và độ phức tạp dự kiến:** Trung bình (`M`, `2–3 ngày công`).
- **Acceptance Criteria sau khi sửa:** Đối soát 80 lượt cuối ngày trên 1 bảng duy nhất chỉ cần tối đa 80 lần bấm xác nhận (`0` popup khi copy) và đủ 100% trường của phần mềm HIS đích.
- **Test Case cần bổ sung:** E2E test đối soát danh sách ngày và kiểm tra tự bật cờ `Cần kiểm lại` khi đính chính giờ hoặc đổi máy/người làm.

---

### `FIND-007` — Đơn điều trị có từ 3 thủ thuật trở lên (ví dụ `Điện châm + Cứu + Xoa bóp`) hoặc lượt có khám đầu bị chặn ngầm tính năng chồng pha `Điện châm + Cứu` đã duyệt
- **Finding ID:** `FIND-007`
- **Tiêu đề:** Điều kiện cứng `items.length === 2 && skeleton.length === 4 && !v.needsExam` trong `generate.ts:60` và `validate.ts:51` vô hiệu hóa chồng pha `W7A` trên mọi đơn có từ 3 thủ thuật trở lên.
- **Agent phát hiện:** `AGENT 07 (Scheduling Engineer)` & `AGENT 04 (BA)`.
- **Module:** Module 1 (Điều phối).
- **Mức độ nghiêm trọng:** `P1 — High`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Lỗi đã xác minh***).
- **Hiện trạng:** Khi bác sĩ kê đơn 3 thủ thuật rất phổ biến trong YHCT (`Điện châm + Cứu + Xoa bóp`) và tích cho phép chồng `Điện châm + Cứu`, `generate.ts:56-68` bỏ qua nhánh sinh lịch chồng pha vì `items.length === 3 !== 2`, ép chạy tuần tự `66 phút` thay vì `50 phút`.
- **Hành vi mong đợi:** Cặp thủ thuật được duyệt chồng pha `runWithDirect` phải được lồng pha hợp lệ bất kể đơn điều trị có thêm thủ thuật thứ 3 (như Xoa bóp/Kéo giãn ở trước hoặc sau) hay có bước khám đầu `5 phút`.
- **Bằng chứng:** Bài đối chứng thực nghiệm `OPT-2` trong `evidence/scheduling-benchmark-results.json`: khi còn `55 phút` cuối ca, đơn 3 thủ thuật `Điện châm + Cứu + Xoa bóp` có duyệt chồng pha bị `solve()` loại với `NO_SLOT` (`0` ca), trong khi nghiệm hợp lệ chỉ mất `50 phút`.
- **Đường dẫn file và dòng code liên quan:** `src/backend/domain/scheduling/generate.ts:55-82, 146-171`; `src/backend/domain/scheduling/validate.ts:48-65`.
- **Các bước tái hiện:** Gọi `solve()` với 1 bệnh nhân có 3 mục `[EA, MOXA, MASSAGE]`, `runWithDirect: ['item-ea', 'item-moxa']` khi ca còn `55 phút` → trả về `skipped: [{ reason: 'NO_SLOT' }]`.
- **Nguyên nhân gốc:** Cài đặt `W7A` ban đầu giải cấu trúc mảng cố định `const [setup, run, close, direct] = skeleton` cho đúng trường hợp mẫu 2 mục.
- **Tác động đến người dùng:** Khách hàng có gói 3 thủ thuật bị báo không đủ giờ nhận cuối ca hoặc chiếm giường lâu thêm `16 phút/lượt` không cần thiết.
- **Tác động đến dữ liệu:** Không sai dữ liệu nhưng sai lệch dự báo công suất thực tế.
- **Tác động đến vận hành:** Làm mất hiệu lực tiết kiệm thời gian giường của `W7A` trên chính nhóm bệnh nhân điều trị tích cực nhất (3 thủ thuật/buổi).
- **Giải pháp đề xuất:** Tìm đúng chỉ số của các pha thuộc `v.runWithDirect[0]` (`SETUP_DIRECT`, `MACHINE_RUN`, `CLOSEOUT`) và `v.runWithDirect[1]` (`DIRECT`) bên trong mảng `skeleton` bất kỳ độ dài $k \ge 2$ (miễn là không vi phạm `dependsOn`), lồng pha `DIRECT` vào trong `MACHINE_RUN` và dịch thời điểm bắt đầu của các mục đứng sau lên tương ứng.
- **Phương án thay thế:** Không có lý do gì để giữ giới hạn 2 mục; sửa tổng quát trong `generate.ts` và `validate.ts` là gọn nhất.
- **Chi phí và độ phức tạp dự kiến:** Thấp – Trung bình (`S-M`, `1–2 ngày công`).
- **Acceptance Criteria sau khi sửa:** Bài kiểm `OPT-2` (đơn `Điện châm + Cứu + Xoa bóp` có duyệt chồng pha, còn `55 phút` cuối ca) được xếp lịch thành công trong `50 phút` với `0` vi phạm ràng buộc trong `validate.ts`.
- **Test Case cần bổ sung:** Unit test chồng pha cho đơn 3–4 thủ thuật (cặp chồng nằm ở đầu đơn, cuối đơn và kèm `needsExam = true`).

---

### `FIND-008` — Thiếu trường Số Chứng chỉ hành nghề / Giấy phép hành nghề (`Số CCHN/GPHN`) trên danh mục Nhân viên và nguy cơ lệch danh xưng pháp lý khi gán người thực hiện Điện châm dưới vị trí `TECHNICIAN (KTV)`
- **Finding ID:** `FIND-008`
- **Tiêu đề:** Bảng `employees` thiếu thông tin Giấy phép hành nghề theo `Luật KCB 15/2023/QH15` & `XML3 BHYT`, đồng thời cần chuẩn hóa danh xưng và phân quyền kỹ thuật Điện châm theo `Quyết định 486/QĐ-BYT (13/02/2026)`.
- **Agent phát hiện:** `AGENT 05 (Senior Healthcare Domain Consultant)`.
- **Module:** Module 6 (Danh mục) & Module 3 (Khám và điều trị).
- **Mức độ nghiêm trọng:** `P1 — High`.
- **Mức độ tin cậy:** `95%` (*Phân loại: **Quyết định cần chủ dự án xác nhận***).
- **Hiện trạng:** Bảng `employees` (`010_resources_catalog.sql`) chỉ lưu `code`, `full_name`, `job_title`, `can_examine`, `can_treat` mà không có `Số CCHN/GPHN` và phạm vi hoạt động chuyên môn. Trên giao diện và mã vị trí, toàn bộ nhân sự thực hiện thủ thuật tại giường đều mang nhãn `Kỹ thuật viên (TECHNICIAN)`.
- **Hành vi mong đợi:** Theo **Điều 39 Luật KCB 15/2023/QH15**, **QĐ 130/4750/QĐ-BYT (`MA_BAC_SI`)** và **Quyết định 486/QĐ-BYT (13/02/2026)**: mỗi nhân sự y tế hành nghề phải lưu rõ Số CCHN/GPHN và phạm vi chuyên môn; quy trình Điện châm bắt buộc người trực tiếp châm kim & thông điện là **Bác sĩ hoặc Y sĩ YHCT** có phạm vi phù hợp (Điều dưỡng hỗ trợ/theo dõi, KTV PHCN làm vật lý trị liệu/xoa bóp trong phạm vi chứng chỉ).
- **Bằng chứng:** `src/backend/infrastructure/database/migrations/010_resources_catalog.sql`; `Docs/process/yhct-vietnam.md:25-27`; `Quyết định 486/QĐ-BYT` ngày `13/02/2026`.
- **Đường dẫn file và dòng code liên quan:** `src/backend/infrastructure/database/migrations/010_resources_catalog.sql`; `src/frontend/src/features/account/system.ts`; `src/frontend/src/features/resources/*`.
- **Các bước tái hiện:** Mở trang Quản lý Nhân viên tạo hồ sơ Bác sĩ/Y sĩ/KTV → không có trường nhập Số CCHN/GPHN để xuất ra báo cáo hoặc đối soát `W9`.
- **Nguyên nhân gốc:** Mô hình nhân sự giai đoạn MVP tập trung vào cờ điều phối (`canExamine`, `canTreat`, `employee_qualifications`) mà chưa bổ sung trường định danh hành nghề pháp định.
- **Tác động đến người dùng:** Bác sĩ/Y sĩ YHCT khi đăng nhập thực hiện châm cứu bị hiển thị vai trò là *"Kỹ thuật viên"*; nhân viên Hồ sơ thiếu Số CCHN để nhập `MA_BAC_SI` bên HIS BHYT.
- **Tác động đến dữ liệu:** Hồ sơ nhân sự chưa đủ trường truy vết chứng chỉ hành nghề khi Sở Y tế/BHXH kiểm tra.
- **Tác động đến vận hành:** Nguy cơ cấp nhầm quyền `SETUP_DIRECT` của Điện châm cho nhân sự chưa đủ phạm vi hành nghề nếu Phụ trách chuyên môn không rà duyệt trên phần mềm.
- **Giải pháp đề xuất:** (1) Thêm migration bổ sung `license_number`, `license_scope`, `license_issued_by` vào `employees` (và hiển thị trên `W9` / Báo cáo ngày); (2) Đổi nhãn hiển thị tiếng Việt của vị trí `TECHNICIAN` thành **`Thực hiện thủ thuật`** (giữ nguyên mã enum nội bộ `TECHNICIAN` để không vỡ API); (3) Lập biên bản để Phụ trách chuyên môn phòng khám ký duyệt ma trận Nhân viên × Kỹ thuật theo `QĐ 486/QĐ-BYT` trước ngày Pilot (`UBQ-02`).
- **Phương án thay thế:** Lưu tạm Số CCHN nối vào trường `code` hoặc `job_title` của nhân viên (không khuyến nghị vì thiếu kiểm tra cấu trúc).
- **Chi phí và độ phức tạp dự kiến:** Thấp – Trung bình (`S-M`, `1–2 ngày công` + buổi duyệt chuyên môn).
- **Acceptance Criteria sau khi sửa:** Hồ sơ nhân viên y tế lưu và xuất được Số CCHN/GPHN; nhãn giao diện hiển thị `Thực hiện thủ thuật`; chỉ nhân sự được Phụ trách chuyên môn duyệt chứng chỉ mới được gán pha châm kim/điện châm.
- **Test Case cần bổ sung:** Kiểm thử CRUD nhân viên có Số CCHN và xuất Số CCHN lên màn `W9` / Excel Báo cáo ngày.

---

### `FIND-009` — Bắt buộc chứng thư máy trạm mTLS (`requestCert: true, rejectUnauthorized: true`) trên cả điện thoại di động cá nhân của nhân viên y tế gây rủi ro gián đoạn vận hành thực tế
- **Finding ID:** `FIND-009`
- **Tiêu đề:** Thiết kế mTLS bắt buộc ở tầng TLS socket cho mọi thiết bị truy cập (`web-host.ts:22-23`, `ADR-0004`) quá phức tạp đối với điện thoại iOS/Android cá nhân của nhân viên phòng khám.
- **Agent phát hiện:** `AGENT 01 (PA)`, `AGENT 02 (PO)` & `AGENT 06 (Solution Architect)`.
- **Module:** Module 7 (Hệ thống / Hạ tầng triển khai).
- **Mức độ nghiêm trọng:** `P1 — High`.
- **Mức độ tin cậy:** `95%` (*Phân loại: **Quyết định cần chủ dự án xác nhận***).
- **Hiện trạng:** `src/backend/bootstrap/web-host.ts:22-23` đặt cứng `requestCert: true, rejectUnauthorized: true` và `deploy/production/README.md:107` dùng Nginx TCP stream passthrough cổng `443` thẳng tới `18445`, yêu cầu mọi thiết bị (kể cả điện thoại của Bác sĩ, Hướng dẫn, KTV) phải cài đặt chứng thư số client `.p12` do CA nội bộ của phòng khám ký. Hiện tại mục `7.41` và `8.19` vẫn **chưa từng được thử trên điện thoại iOS/Android vật lý thật**.
- **Hành vi mong đợi:** Nhân viên y tế mở trình duyệt Safari/Chrome trên điện thoại qua Wi-Fi phòng khám hoặc 4G phải vào được trang đăng nhập ổn định, dễ bảo trì khi thay điện thoại/cập nhật hệ điều hành mà vẫn đảm bảo chỉ thiết bị được Chủ phòng khám duyệt mới đăng nhập được.
- **Bằng chứng:** `src/backend/bootstrap/web-host.ts:16-24`; `deploy/production/README.md:64-67, 102-109`; `Docs/process/evidence/oc07-42-local.md:15`.
- **Đường dẫn file và dòng code liên quan:** `src/backend/bootstrap/web-host.ts:16-24`; `src/backend/presentation/routers/web-access.ts:118-136`; `scripts/web/uat.mjs`.
- **Các bước tái hiện:** Mở địa chỉ HTTPS của `serveStationHost` từ một chiếc iPhone hoặc Android chưa cài profile chứng thư `.p12` qua Apple Configurator / cài đặt bảo mật Android → kết nối bị ngắt ngay ở tầng TLS handshake trước khi hiển thị bất kỳ trang thông báo hướng dẫn nào.
- **Nguyên nhân gốc:** Áp dụng mô hình Zero-Trust Enterprise PKI của tập đoàn lớn cho một phòng khám 9 giường không có nhân viên IT tại chỗ.
- **Tác động đến người dùng:** Cài `.p12` trên iOS rất nhiều bước (Tải profile → Cài đặt → Đã tải về hồ sơ → Cài đặt chung → Giới thiệu → Tin cậy chứng thư); khi hỏng/hết hạn nhân viên thấy màn hình lỗi mạng trắng của trình duyệt không biết xử lý.
- **Tác động đến dữ liệu:** Việc gửi file `.p12` kèm mật khẩu qua Zalo/tin nhắn cho nhân viên tự cài lên điện thoại dễ làm rò rỉ khóa riêng chứng thư trạm.
- **Tác động đến vận hành:** Nhân viên bỏ dùng điện thoại, quay lại dồn về 1 máy PC tại quầy bấm hộ — phá hỏng mục tiêu cốt lõi của `W1B`.
- **Giải pháp đề xuất:** Chuyển sang HTTPS TLS 1.3 chuẩn trên cổng `443` kết hợp **Phê duyệt thiết bị ở tầng ứng dụng (Application-Layer Device Enrollment)**: lần đầu thiết bị mới đăng nhập, Chủ phòng khám bấm duyệt mã ghép thiết bị 6 số trong `/sessions`, máy chủ cấp cookie `HttpOnly + Secure + SameSite=Strict` ký mật mã gắn chặt với bản ghi `workstations` trong DB (có thể thu hồi tức thời 1 nhấp và hiển thị trang thông báo tiếng Việt rõ ràng khi thiết bị chưa được duyệt), kèm **TOTP 2FA / Passkey** cho `OWNER`/`ADMIN`.
- **Phương án thay thế:** Chỉ bật mTLS trên cổng/tên miền riêng cho các máy PC cố định tại quầy, còn điện thoại nhân viên dùng Device Enrollment Cookie.
- **Chi phí và độ phức tạp dự kiến:** Thấp – Trung bình (`S-M`, `1–2 ngày công`).
- **Acceptance Criteria sau khi sửa:** Điện thoại iPhone (Safari) và Android (Chrome) truy cập qua cả Wi-Fi và 4G không cần cài file `.p12`; thiết bị lạ chưa được Owner duyệt vẫn bị chặn 100% với thông báo tiếng Việt rõ ràng; Owner thu hồi thiết bị trong `/sessions` cắt phiên trong `< 1 giây`.
- **Test Case cần bổ sung:** Kiểm thử thực tế trên iPhone và Android thật qua Wi-Fi + 4G (`mục 7.41, 8.19`).

---

## NHÓM `P2 — MEDIUM` (KHOẢNG TRỐNG LUỒNG PHỤ, ĐỘ PHỨC TẠP VẬN HÀNH & NỢ KIẾN TRÚC)

### `FIND-010` — Công cụ tìm `Khoảng trống` (`gapFinder`) lọc cứng `FIXED_TO_STATION` nên báo `0` khoảng trống cho Điện châm trên mọi giường dùng máy lưu động (`PORTABLE_POOL`)
- **Finding ID:** `FIND-010`
- **Tiêu đề:** `gapFinder()` (`src/backend/domain/scheduling/gaps.ts:65`) bỏ qua hoàn toàn máy lưu động `PORTABLE_POOL`, gây sai lệch thông tin nhận khách trên màn Khoảng trống.
- **Agent phát hiện:** `AGENT 07 (Scheduling Engineer)`.
- **Module:** Module 1 (Điều phối).
- **Mức độ nghiêm trọng:** `P2 — Medium`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Lỗi đã xác minh***).
- **Hiện trạng:** Dòng `65` của `gaps.ts` viết `const machines = s.machines.filter((m) => m.admin === 'ACTIVE' && m.mobility === 'FIXED_TO_STATION')`.
- **Hành vi mong đợi:** Nếu phòng khám có máy điện châm lưu động (`PORTABLE_POOL`) đang rảnh (cộng `1 phút` di chuyển `p.move`), `gapFinder()` phải tìm thấy khoảng trống tương thích với `solve()`.
- **Bằng chứng:** Bài đối chứng `OPT-5` trong `evidence/scheduling-benchmark-results.json` (`solverScheduledCount = 1`, `gapFinderOpeningsCount = 0`).
- **Đường dẫn file và dòng code liên quan:** `src/backend/domain/scheduling/gaps.ts:65, 95-115`.
- **Các bước tái hiện:** Cấu hình 1 giường trống, 1 KTV rảnh và 1 máy điện châm `PORTABLE_POOL` → gọi `gapFinder()` cho gói Điện châm → trả về `slots: []`.
- **Nguyên nhân gốc:** Giản lược sớm khi viết công cụ tìm khoảng trống mà chưa đồng bộ với mô hình máy di động của `generate.ts:91`.
- **Tác động đến người dùng:** Lễ tân/Điều phối nhìn màn Khoảng trống tưởng hết máy không dám nhận khách mới dù máy lưu động đang rảnh.
- **Tác động đến dữ liệu:** Không làm hỏng dữ liệu lưu trữ.
- **Tác động đến vận hành:** Giảm hiệu quả khai thác máy điện châm lưu động giữa các phòng.
- **Giải pháp đề xuất:** Mở bộ lọc `gaps.ts:65` nhận cả `PORTABLE_POOL` (`m.mobility === 'PORTABLE_POOL' || m.location === bed.id`) và cộng `s.policy.move` vào `requiredMinutes` khi máy lưu động khác vị trí giường.
- **Phương án thay thế:** Không có; sửa trực tiếp trong `gaps.ts` rất gọn.
- **Chi phí và độ phức tạp dự kiến:** Thấp (`S`, `0,5–1 ngày công`).
- **Acceptance Criteria sau khi sửa:** `OPT-5` trả về `gapFinderOpeningsCount >= 1`, khớp thời gian cần thiết với `solve()`.
- **Test Case cần bổ sung:** Property test đối chiếu tính nhất quán giữa `solve()` và `gapFinder()` cho cả máy cố định lẫn máy lưu động.

---

### `FIND-011` — Tồn tại song song "Hai thế giới giao diện Web" (`/board` + `/intake` trên `DeskLayout` vs `/worklist`), nhánh `!web` Electron Desktop cũ và ~78% mã frontend còn nằm ở `features/` cạnh `pages/`
- **Finding ID:** `FIND-011`
- **Tiêu đề:** Phân mảnh hai bộ màn hình Điều phối/Tiếp nhận trên cùng bản Web và duy trì mã chết của Electron Desktop làm nhân đôi chi phí bảo trì và gây lệch trải nghiệm giữa Quản lý và Nhân viên.
- **Agent phát hiện:** `AGENT 01 (PA)` & `AGENT 08 (Frontend Architect)`.
- **Module:** Module 1 (Điều phối), Module 2 (Bệnh nhân) & Toàn bộ Frontend.
- **Mức độ nghiêm trọng:** `P2 — Medium`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Lỗi đã xác minh***).
- **Hiện trạng:** `src/frontend/src/main.tsx:31-120` vừa giữ các nhánh `!web` (Electron Desktop `src/desktop/*`), vừa mở song song `/board` (`Board.tsx` 3 tab) + `/intake` (`Intake.tsx`) bên cạnh `/worklist` (`Clinical/Dispatch` 5 nhóm hàng chờ + `WebDesk.tsx`). Khoảng `46.000 / 59.604` dòng mã frontend vẫn ở `features/*` song song cấu trúc mới `pages/*`.
- **Hành vi mong đợi:** Mỗi nghiệp vụ chỉ có **một màn hình Web chuẩn duy nhất** phản ánh đầy đủ quy tắc `OC-07` mới nhất, hiển thị nút thao tác theo quyền.
- **Bằng chứng:** `src/frontend/src/main.tsx:31-120`; `README.md:47-61`; ảnh chụp `03-dispatch-worklist` vs `08-owner-board` trong `evidence/screenshots/`.
- **Đường dẫn file và dòng code liên quan:** `src/frontend/src/main.tsx:31-130`; `src/frontend/src/features/dispatch/Board.tsx`; `src/frontend/src/features/clinical/Clinical.tsx:464`; `src/desktop/*`.
- **Các bước tái hiện:** Đăng nhập `owner` vào `/` (chuyển tới `/board` có 3 tab hàng chờ, không có mục giao Hướng dẫn) so với đăng nhập `dispatch` vào `/worklist` (5 nhóm hàng chờ + giao Hướng dẫn).
- **Nguyên nhân gốc:** Ghép thêm `/worklist` trong quá trình chuyển đổi `OC-07` mà chưa hợp nhất/thay thế màn hình quầy `OC-05` cũ.
- **Tác động đến người dùng:** Chủ phòng khám/Tổ trưởng và nhân viên Điều phối nhìn hai bố cục bảng điều phối khác nhau.
- **Tác động đến dữ liệu:** Cùng đọc một CSDL nhưng tập bộ lọc trạng thái hiển thị khác nhau dễ gây hiểu nhầm số đếm khi trao đổi miệng.
- **Tác động đến vận hành:** Nhân đôi khối lượng test UI và dễ phát sinh lỗi hồi quy.
- **Giải pháp đề xuất:** Hợp nhất `/intake` về `WebDesk` và hợp nhất Điều phối về không gian chuẩn `OC-07` (hoặc biến `/board` thành màn TV quan sát chỉ đọc thuần túy); đóng băng và gỡ bỏ nhánh `!web` Electron khỏi router Web; chỉ chuyển dần `features/` sang `pages/` theo phạm vi sửa thực tế.
- **Phương án thay thế:** Giữ `/board` làm Wallboard TV chỉ đọc trên màn hình lớn tại quầy, ẩn mọi nút thao tác trùng với `/worklist`.
- **Chi phí và độ phức tạp dự kiến:** Trung bình – Cao (`M-L`, `3–5 ngày công`).
- **Acceptance Criteria sau khi sửa:** Không còn 2 giao diện Tiếp nhận khác nhau; số đếm nhóm chờ đồng nhất 100% giữa góc nhìn Quản lý và Điều phối.
- **Test Case cần bổ sung:** Kiểm thử điều hướng xuyên vai trò xác nhận dùng chung một nguồn component chuẩn.

---

### `FIND-012` — Thiếu thao tác 1–2 chạm để KTV bỏ chọn nhanh thủ thuật khách không làm trong buổi bằng chip lý do ngắn (dễ dẫn tới KTV bấm khống hoàn tất)
- **Finding ID:** `FIND-012`
- **Tiêu đề:** `Technician.tsx` thiếu nút đánh dấu nhanh *"Khách không thực hiện mục này hôm nay"* bằng chip lý do ngắn như khách yêu cầu tại `5.m4a` (`40:00–41:15`).
- **Agent phát hiện:** `AGENT 01 (PA)` & `AGENT 04 (BA)`.
- **Module:** Module 3 (Khám và điều trị).
- **Mức độ nghiêm trọng:** `P2 — Medium`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Khoảng trống yêu cầu***).
- **Hiện trạng:** Khi y lệnh có 3 thủ thuật nhưng khách bận xin bỏ mục cuối (ví dụ bỏ Xoa bóp), KTV không có nút bỏ mục chưa chạy trên `Technician.tsx` mà phải mở menu phụ gửi báo cáo sự cố `REPORT_ISSUE` chờ Điều phối `ACK_ISSUE` rồi dừng lượt `INTERRUPT` kèm gõ lý do.
- **Hành vi mong đợi:** Với thủ thuật ở trạng thái `PLANNED` (chưa bắt đầu), KTV có thể chọn `"Không thực hiện mục này"` + 1 chip lý do ngắn (*Khách xin về sớm / Khách từ chối mục này / Chờ bác sĩ khám lại*), giải phóng ngay phần thời gian giữ giường còn lại và chỉ ghi nhận đúng các mục đã làm thật.
- **Bằng chứng:** Ghi âm `Docs/requirements/oc07-2026-12-22/5.md` (`40:00–41:15`) đối chiếu `src/frontend/src/features/clinical/Technician.tsx:64-249, 549-624`.
- **Đường dẫn file và dòng code liên quan:** `src/frontend/src/features/clinical/Technician.tsx:549-624`; `src/backend/application/use-cases/patients/visit-workflow.ts`.
- **Các bước tái hiện:** Phân 1 ca 2 thủ thuật tuần tự cho `tech`, hoàn tất thủ thuật 1, tìm cách bỏ riêng thủ thuật 2 tại màn hình `tech` để chuyển sang vệ sinh giường → không có thao tác trực tiếp.
- **Nguyên nhân gốc:** Xử lý việc khách bỏ bớt 1 thủ thuật trong buổi như một sự cố gián đoạn cấp Điều phối thay vì thao tác thực tế thường ngày.
- **Tác động đến người dùng:** Tốn thời gian gọi qua lại giữa KTV và Điều phối.
- **Tác động đến dữ liệu:** **Rủi ro dữ liệu cao:** Để khỏi phiền Điều phối, KTV có xu hướng bấm khống `Bắt đầu → Hoàn tất` cho mục khách không làm, gây sai lệch Báo cáo ngày, Giá trị dịch vụ `1.17A` và hồ sơ BHYT!
- **Tác động đến vận hành:** Giường bị giữ khống hoặc phải chờ Điều phối can thiệp thủ công.
- **Giải pháp đề xuất:** Thêm hành động `SKIP_PLANNED_ITEM` kèm 3 chip lý do cố định cho mục chưa bắt đầu; tự động hủy giữ tài nguyên phần mục bị bỏ, chuyển lượt sang bước kế hoặc vệ sinh giường, gửi thông báo hậu kiểm cho Điều phối/Bác sĩ và không tính mục đã bỏ vào Báo cáo ngày / `W9` / Giá trị dịch vụ.
- **Phương án thay thế:** Cho phép KTV gửi yêu cầu bỏ mục 1 chạm nhưng chuyển thẳng giường sang vệ sinh ngay không bắt KTV đứng chờ Điều phối duyệt.
- **Chi phí và độ phức tạp dự kiến:** Trung bình (`M`, `1,5–2 ngày công`).
- **Acceptance Criteria sau khi sửa:** Ca 3 thủ thuật hoàn tất 2 mục và bỏ mục 3 chỉ với 2 chạm; Báo cáo ngày, Giá trị dịch vụ và `W9` chỉ ghi nhận đúng 2 thủ thuật đã làm thật.
- **Test Case cần bổ sung:** E2E test bỏ 1 thủ thuật cuối buổi kiểm tra giải phóng lịch và số liệu 3 báo cáo đầu ra.

---

### `FIND-013` — Hàng chờ duyệt chuyên môn tách 2 bác sĩ (`ReviewQueue` / migration `077`) và cấm bác sĩ tự duyệt chạy lại máy ca mình làm gây nguy cơ kẹt luồng trong ca trực chỉ có 1 bác sĩ
- **Finding ID:** `FIND-013`
- **Tiêu đề:** Cơ chế phê duyệt chéo bắt buộc bác sĩ thứ hai (`ReviewQueue.tsx` và `mayApproveResume` tại `web-flow.ts:138`) gây deadlock vận hành khi ca trực chỉ có 1 bác sĩ.
- **Agent phát hiện:** `AGENT 01 (PA)` & `AGENT 05 (Healthcare Consultant)`.
- **Module:** Module 3 (Khám và điều trị).
- **Mức độ nghiêm trọng:** `P2 — Medium`.
- **Mức độ tin cậy:** `95%` (*Phân loại: **Đề xuất cải tiến***).
- **Hiện trạng:** (1) Bác sĩ khám không có đủ cờ `REVIEW_CATEGORY`/`REVIEW_DIAGNOSIS` trong chế độ nghiêm ngặt phải đẩy ca sang `ReviewQueue` chờ bác sĩ khác duyệt rồi mới ký được; (2) Nếu chính bác sĩ duy nhất trong ca trực tiếp làm bước máy (như Kéo giãn) và máy tạm dừng, `mayApproveResume` (`web-flow.ts:138`) trả `false` chặn bác sĩ đó tự duyệt chạy tiếp (`TC-CLIN-01`).
- **Hành vi mong đợi:** Bác sĩ đủ năng lực khám đang trực ca phải tự chịu trách nhiệm ký xác nhận lâm sàng tại chỗ (inline clinical attestation có ghi `audit_logs`) mà không bị kẹt chờ bác sĩ thứ hai khi ca chỉ có 1 bác sĩ.
- **Bằng chứng:** `src/frontend/src/features/clinical/Doctor.tsx:469-490, 523-588`; `ReviewQueue.tsx`; `src/backend/domain/clinical/web-flow.ts:131-139`; `TC-CLIN-01`.
- **Đường dẫn file và dòng code liên quan:** `src/backend/domain/clinical/web-flow.ts:131-139`; `src/frontend/src/features/clinical/Doctor.tsx:469-588`; `src/frontend/src/features/clinical/ReviewQueue.tsx`.
- **Các bước tái hiện:** Cấu hình ca trực chỉ có 1 bác sĩ `ON_DUTY`, bác sĩ đó trực tiếp thực hiện bước máy rồi bấm `Tạm dừng` → không có tài khoản nào trong ca có thể duyệt `APPROVE_RESUME`.
- **Nguyên nhân gốc:** Áp mô hình hội chẩn 2 cấp của bệnh viện lớn vào phòng khám tư nhân 9 giường (1–2 bác sĩ/ca).
- **Tác động đến người dùng:** Bác sĩ bị kẹt thao tác giữa ca, buộc phải nhờ Điều phối hủy lượt làm lại.
- **Tác động đến dữ liệu:** Hủy lượt tạo dữ liệu gián đoạn giả tạo thay vì tiếp tục ca điều trị thực tế.
- **Tác động đến vận hành:** Gây nghẽn ca trưa/chiều hoặc ngày cuối tuần chỉ bố trí 1 bác sĩ trực.
- **Giải pháp đề xuất:** (1) Mặc định cấp sẵn quyền đánh giá mốc 21/42 ngày ngay trong biểu mẫu ký của mọi Bác sĩ khám (chỉ giữ `ReviewQueue` cho yêu cầu lễ tân gửi xác minh quên sổ/phiếu ngoài); (2) Trong `mayApproveResume`, cho phép bác sĩ có `canExamine = true` (khác KTV thường) tự ghi nhận căn cứ lâm sàng và duyệt tiếp tục khi mình là bác sĩ trực, vẫn chặn KTV tự chạy lại máy chưa có bác sĩ duyệt.
- **Phương án thay thế:** Chỉ cho phép bác sĩ tự duyệt `APPROVE_RESUME` khi hệ thống kiểm tra trong ca hiện chỉ có `<= 1` bác sĩ `ON_DUTY`.
- **Chi phí và độ phức tạp dự kiến:** Thấp – Trung bình (`S-M`, `1–1,5 ngày công`).
- **Acceptance Criteria sau khi sửa:** Ca trực có duy nhất 1 bác sĩ hoàn tất trọn vẹn được cả đánh giá ngày 21 lẫn duyệt chạy tiếp máy tạm dừng kèm lý do lưu `audit_logs`; KTV không phải bác sĩ vẫn bị chặn tự duyệt 100%.
- **Test Case cần bổ sung:** Unit test `mayApproveResume` cho ca 1 bác sĩ trực vs KTV thường.

---

### `FIND-014` — Ba nút thắt cổng chặn đa tài khoản tuần tự giữa ca cao điểm: giao `Hướng dẫn` chặn phân giường (`ĐP03A`), `Tăng ca` đòi từng KTV tự sửa `Giờ của tôi` (`ĐP08B`), và lễ tân thiếu cờ `medicalStaff` bị chặn xác nhận đo HA (`W4B`)
- **Finding ID:** `FIND-014`
- **Tiêu đề:** Ba cổng khóa trạng thái tuần tự giữa nhiều tài khoản gây nguy cơ treo giường trống và vô hiệu hóa ngầm thao tác Tăng ca trong giờ cao điểm.
- **Agent phát hiện:** `AGENT 01 (PA)` & `AGENT 04 (BA)`.
- **Module:** Module 1 (Điều phối) & Module 2 (Bệnh nhân).
- **Mức độ nghiêm trọng:** `P2 — Medium`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Rủi ro tiềm ẩn***).
- **Hiện trạng:** (1) Giao Hướng dẫn khóa cứng việc phân giường ở mọi chế độ đến khi Hướng dẫn mở điện thoại bấm đủ 2 bước (`Clinical.tsx:117`); (2) Điều phối bấm `Tăng ca` kéo dài ca nhưng nếu từng KTV đang bận tay châm cứu không mở máy tự sửa `Giờ của tôi` (`MY_HOURS`), bộ giải vẫn cắt lịch KTV ở giờ kết thúc cũ (`ĐP08B`); (3) Lễ tân không gắn `medicalStaff = true` không thể tích xác nhận khách đã được đo huyết áp tại bàn đón (`positions.ts:118`).
- **Hành vi mong đợi:** Các bước hỗ trợ phải trôi chảy: cho phép phân giường đích trước để Hướng dẫn dẫn khách tới thẳng giường đó; cho phép Điều phối tích chọn những nhân viên đã đồng ý ở lại tăng ca ngay tại hộp thoại `Tăng ca`; cho phép tích gộp xác nhận đã đo HA (kèm người đo) tại bàn tiếp nhận được ủy quyền.
- **Bằng chứng:** `src/frontend/src/features/clinical/Clinical.tsx:117-118`; `src/backend/domain/identity/positions.ts:118`; `Docs/requirements/oc07-dispatch-review.md:30, 59, 74, 80`.
- **Đường dẫn file và dòng code liên quan:** `src/frontend/src/features/clinical/Clinical.tsx:117-118`; `src/backend/presentation/routers/web-access.ts:255-275`; `src/backend/domain/identity/positions.ts:118`.
- **Các bước tái hiện:** Lúc 11:10 Điều phối bấm `Tăng ca` thêm 20 phút nhưng không đăng nhập vào tài khoản từng KTV để sửa `Giờ của tôi` → bộ giải vẫn báo `0` nhân viên khả dụng sau 11:30.
- **Nguyên nhân gốc:** Mô hình hóa mọi tương tác phối hợp miệng tại phòng khám nhỏ thành các hàng rào khóa đa tài khoản cứng nhắc.
- **Tác động đến người dùng:** Điều phối viên bối rối khi đã bật Tăng ca hoặc thấy giường trống mà hệ thống vẫn khóa không cho xếp khách.
- **Tác động đến dữ liệu:** Không hỏng dữ liệu nhưng khiến người dùng bỏ dùng tính năng giao Hướng dẫn / Tăng ca trên phần mềm.
- **Tác động đến vận hành:** Gây ứ hàng chờ đầu buổi sáng và cuối buổi sáng.
- **Giải pháp đề xuất:** (1) Cho phép xếp/giữ giường đồng thời với giao Hướng dẫn và tự hoàn tất hướng dẫn khi KTV bấm nhận khách tại giường; (2) Thêm danh sách tick chọn nhân viên đồng ý tăng ca ngay trong lệnh `OVERTIME` của Điều phối (ghi rõ người xác nhận vào `audit_logs`); (3) Cho phép tích `"Đã đo huyết áp (người đo: ...)"` trong hộp `Đối chiếu sổ` khi bàn quầy có máy đo HA tự động.
- **Phương án thay thế:** Hiển thị cảnh báo thật rõ ngay trong hộp thoại `Tăng ca` (*"Hiện có 0/6 KTV mở giờ cá nhân tới 11:50"*) kèm nút gửi yêu cầu/cập nhật hộ có quyền `CONFIRM_FOR_OTHER`.
- **Chi phí và độ phức tạp dự kiến:** Trung bình (`M`, `2 ngày công`).
- **Acceptance Criteria sau khi sửa:** Điều phối bật Tăng ca và chọn 2 KTV đồng ý tăng ca thấy ngay khoảng trống mở rộng mà KTV không cần rời giường ra mở máy.
- **Test Case cần bổ sung:** Integration test lệnh `OVERTIME` kèm danh sách nhân sự đồng ý tăng ca.

---

### `FIND-015` — Bùng nổ ma trận 61 quyền hạt mịn mặc định TẮT, cấu hình chồng pha rời rạc qua 4 tầng danh mục và tách cứng 2 bước `Hoàn thiện hồ sơ` → `Ghi nhận ra viện`
- **Finding ID:** `FIND-015`
- **Tiêu đề:** Độ phức tạp cấu hình quản trị (61 cờ quyền vi mô mặc định tắt + 4 nơi khai báo chồng pha + tách 2 tài khoản chốt hồ sơ) quá nặng cho phòng khám 10–15 người.
- **Agent phát hiện:** `AGENT 01 (PA)` & `AGENT 02 (PO)`.
- **Module:** Module 7 (Hệ thống), Module 6 (Danh mục), Module 4 (Hồ sơ).
- **Mức độ nghiêm trọng:** `P2 — Medium`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Đề xuất cải tiến***).
- **Hiện trạng:** `src/frontend/src/features/account/system.ts:13-77` tách 61 mã quyền (6 quyền Excel lịch sử, 6 quyền copy 3 ô `W9`, 4 quyền phiếu giấy, 3 quyền kỳ 7 ngày…) tất cả mặc định TẮT khi nâng cấp; bật 1 cặp chồng pha phải sửa khớp 4 danh mục (`oc07-catalog.md:23-29`); chốt hồ sơ cuối đợt tách `COMPLETE_RECORD` và `RECORD_DISCHARGE`.
- **Hành vi mong đợi:** Tạo tài khoản nhân viên mới theo vị trí có sẵn gói quyền chuẩn hoạt động ngay trong `<= 30 giây`, và kiểm tra cấu hình chồng pha tại 1 màn hình duy nhất.
- **Bằng chứng:** `src/frontend/src/features/account/system.ts:13-77`; `src/backend/domain/identity/workbook.ts:22`; `Docs/requirements/oc07-catalog.md:23-29`.
- **Đường dẫn file và dòng code liên quan:** `src/frontend/src/features/account/system.ts:13-77`; `src/frontend/src/features/account/WebSystem.tsx`; `src/backend/domain/identity/positions.ts:7-38`.
- **Các bước tái hiện:** Cấp cho nhân viên Hồ sơ quyền `HISTORY_CONFIRM` nhưng quên tích `HISTORY_UPLOAD` hoặc `HISTORY_PREVIEW` → bị chặn ngầm tại `workbook.ts:22`.
- **Nguyên nhân gốc:** Sinh thêm cờ quyền mới cho mỗi kịch bản biên trong quá trình viết đặc tả.
- **Tác động đến người dùng:** Chủ phòng khám dễ tích sót quyền con làm nhân viên mất nút thao tác giữa ca.
- **Tác động đến dữ liệu:** Không ảnh hưởng dữ liệu đã lưu.
- **Tác động đến vận hành:** Tốn nhiều thời gian hỗ trợ phân quyền trong tuần đầu Go-Live.
- **Giải pháp đề xuất:** Giữ kiểm tra quyền chi tiết ở backend nhưng trên UI Quản trị cung cấp **6 Gói vai trò chuẩn bật sẵn đủ quyền thường ngày** + **6 công tắc đặc quyền cấp cao** (ẩn 61 cờ chi tiết vào mục *"Tùy chỉnh nâng cao"*), mặc định gộp `Hoàn thiện & Kết thúc hồ sơ đợt` cho vị trí Hồ sơ, và thêm hộp kiểm tra tương thích chồng pha ngay trên trang Mẫu nhóm bệnh.
- **Phương án thay thế:** Seed sẵn 6 `Position Templates` đầy đủ quyền chuẩn ngay trong lệnh `installFresh` (`scripts/web/install-fresh.mjs`).
- **Chi phí và độ phức tạp dự kiến:** Thấp – Trung bình (`S-M`, `1,5–2 ngày công`).
- **Acceptance Criteria sau khi sửa:** Quản trị viên tạo 6 tài khoản cho 6 vị trí từ gói chuẩn trong `< 3 phút` và chạy thông suốt luồng E2E không vướng lỗi thiếu quyền lẻ.
- **Test Case cần bổ sung:** Kiểm thử khởi tạo mới `installFresh` với bộ mẫu vai trò chuẩn.

---

### `FIND-016` — Hai thiếu sót defense-in-depth ở phân quyền: `selectPosition()` không kiểm `!!link` cho vị trí `GUIDE` khi nhân viên bị gỡ liên kết, và router `clinical-flow.ts` ánh xạ `DECIDE_CLINICAL_REVIEW` vào quyền đọc `READ_DETAIL`
- **Finding ID:** `FIND-016`
- **Tiêu đề:** Bất nhất kiểm tra `EmployeeLink` của vị trí `GUIDE` giữa `SaveWebAccount` và `selectPosition()`, cùng việc gán nhãn action `'READ_DETAIL'` cho lệnh ghi `DECIDE_CLINICAL_REVIEW` ở tầng router.
- **Agent phát hiện:** `AGENT 02 (PO)` & `AGENT 06 (Architect)`.
- **Module:** Module 7 (Hệ thống) & Module 3 (Khám và điều trị).
- **Mức độ nghiêm trọng:** `P2 — Medium`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Lỗi đã xác minh***).
- **Hiện trạng:** (1) `web-admin.ts:92` bắt buộc `GUIDE` phải gắn `employee` đang hoạt động lúc lưu tài khoản, nhưng `selectPosition()` (`positions.ts:87-92`) chỉ ném `INVALID_EMPLOYEE_LINK` khi `!link` đối với `DOCTOR` và `TECHNICIAN` (nếu `link === null` do gỡ liên kết ở đường khác, `selectPosition` vẫn cấp phiên `GUIDE` với `employeeId: null`); (2) `src/backend/presentation/routers/clinical-flow.ts:654` truyền action `'READ_DETAIL'` cho endpoint ghi `DECIDE_CLINICAL_REVIEW` (dù bên trong use-case vẫn kiểm `mayReviewCategory` / `REVIEW_DIAGNOSIS`).
- **Hành vi mong đợi:** `selectPosition()` phải chặn `position === 'GUIDE' && !link` nhất quán với `SaveWebAccount`, và router phải khai báo đúng mã hành động ghi chuyên môn.
- **Bằng chứng:** `src/backend/domain/identity/positions.ts:87-92` đối chiếu `src/backend/application/use-cases/identity/web-admin.ts:92`; `src/backend/presentation/routers/clinical-flow.ts:654`.
- **Đường dẫn file và dòng code liên quan:** `src/backend/domain/identity/positions.ts:87-92`; `src/backend/presentation/routers/clinical-flow.ts:652-660`.
- **Các bước tái hiện:** Gọi `selectPosition('acc-1', [{ position: 'GUIDE', permissions: [] }], 'GUIDE', null)` → không ném `INVALID_EMPLOYEE_LINK` mà trả về `employeeId: null`.
- **Nguyên nhân gốc:** Sót nhánh `position === 'GUIDE'` khi bổ sung quy tắc `GUIDE` bắt buộc gắn nhân viên ở `web-admin.ts`.
- **Tác động đến người dùng:** Thấp (vì use-case bên trong vẫn kiểm tra lại), nhưng làm yếu lớp bảo vệ cửa ngõ.
- **Tác động đến dữ liệu:** Ngăn ngừa rủi ro bản ghi phiên `GUIDE` thiếu `employeeId`.
- **Tác động đến vận hành:** Không gây gián đoạn khi vá.
- **Giải pháp đề xuất:** Thêm `|| (position === 'GUIDE' && !link)` tại `positions.ts:90` và đặt action tường minh cho `DECIDE_CLINICAL_REVIEW` tại `clinical-flow.ts:654`.
- **Phương án thay thế:** Không cần.
- **Chi phí và độ phức tạp dự kiến:** Rất thấp (`XS`, `0,5 ngày công`).
- **Acceptance Criteria sau khi sửa:** `selectPosition` với `GUIDE` và `link = null` ném `INVALID_EMPLOYEE_LINK` 100%.
- **Test Case cần bổ sung:** Unit test `positions.test.ts` cho `GUIDE` khi `link = null` hoặc `link.active = false`.

---

### `FIND-017` — Khóa ký JWT lưu thuần trong RAM ngẫu nhiên (`jwt.ts:6`) làm mất toàn bộ access token khi restart tiến trình, kết hợp `ChangeWebPosition` quét hủy toàn bộ phiên trạm và reload trang
- **Finding ID:** `FIND-017`
- **Tiêu đề:** Khóa HMAC JWT không bền qua khởi động lại dịch vụ và thao tác đổi vị trí của nhân sự kiêm nhiệm hủy toàn bộ phiên cấp máy trạm kèm `window.location.reload()`.
- **Agent phát hiện:** `AGENT 06 (Solution Architect)` & `AGENT 08 (Frontend Architect)`.
- **Module:** Module 7 (Hệ thống).
- **Mức độ nghiêm trọng:** `P2 — Medium`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Rủi ro tiềm ẩn***).
- **Hiện trạng:** (1) `src/backend/infrastructure/security/jwt.ts:6` tạo khóa mặc định `key: Buffer = randomBytes(64)` trong RAM mỗi khi tiến trình Node khởi động, làm mọi JWT access token và mã CSRF đang mở bị vô hiệu ngay khi restart dịch vụ; (2) `ChangeWebPosition` (`web-sessions.ts:55, 199`) gọi `devices.endSessions(station.id)` + `revokeStreams` và `Worklist.tsx:102` gọi `window.location.reload()` mỗi lần nhân sự kiêm nhiệm đổi vị trí (`RECEPTION ↔ DISPATCH`).
- **Hành vi mong đợi:** Khởi động lại nhanh tiến trình web (rolling/systemd restart) không làm đứt mã CSRF/access token hợp lệ còn hạn 15 phút, và nhân sự kiêm nhiệm chuyển vị trí trên cùng tài khoản diễn ra mượt trong SPA dưới `< 300 ms` không cần reload toàn bộ bundle.
- **Bằng chứng:** `src/backend/infrastructure/security/jwt.ts:5-7`; `src/backend/application/use-cases/identity/web-sessions.ts:55, 199`; `src/frontend/src/features/account/Worklist.tsx:100-106`.
- **Đường dẫn file và dòng code liên quan:** `src/backend/infrastructure/security/jwt.ts:6`; `src/backend/application/use-cases/identity/web-sessions.ts:44-70, 194-203`; `src/frontend/src/features/account/Worklist.tsx:102`.
- **Các bước tái hiện:** Đang mở phiên làm việc, restart dịch vụ Node hoặc bấm đổi vị trí `Tiếp nhận` → `Điều phối` 10 lần liên tiếp trong ca → trang phải tải lại toàn bộ HTML/JS và kết nối lại SSE từ đầu mỗi lần.
- **Nguyên nhân gốc:** Thiết kế phòng thủ đơn giản hóa "restart = xóa sạch khóa RAM; đổi vị trí = thu hồi cả máy trạm".
- **Tác động đến người dùng:** Giật/chậm thao tác cho lễ tân kiêm điều phối phải chuyển qua lại liên tục trong ca sáng.
- **Tác động đến dữ liệu:** Phiên bản ghi CSDL vẫn an toàn trong `user_sessions`, nhưng nháp UI chưa lưu bị xóa khi reload.
- **Tác động đến vận hành:** Gây gián đoạn ngắn không cần thiết nếu systemd tự restart tiến trình.
- **Giải pháp đề xuất:** Dẫn xuất khóa ký JWT từ tệp bí mật `/etc/clinicflow/session.key` (`0640` root/clinicflow_web) kết hợp `recovery_epoch` trong CSDL (khi khôi phục bản sao đổi `epoch` vẫn tự vô hiệu token cũ!), và cho phép `ChangeWebPosition` xoay phiên của chính `sessionId` hiện hành + cập nhật state React Router không cần `window.location.reload()`.
- **Phương án thay thế:** Giữ khóa RAM nếu chấp nhận mỗi lần bảo trì/restart chỉ thực hiện ngoài giờ mở ca.
- **Chi phí và độ phức tạp dự kiến:** Thấp (`S`, `1 ngày công`).
- **Acceptance Criteria sau khi sửa:** Đổi vị trí `RECEPTION ↔ DISPATCH` hoàn tất trong `< 300 ms` không tải lại trang HTML và vẫn ghi đủ `WEB_POSITION_CHANGED` trong `audit_logs`.
- **Test Case cần bổ sung:** Test chuyển vị trí liên tiếp trên Playwright kiểm tra không phát sinh navigation reload.

---

### `FIND-018` — Khoảng trống nghiệm thu hiện trường, hạ tầng đích & hồ sơ pháp lý trước Pilot (`42/260` mục mở của `OC-07`)
- **Finding ID:** `FIND-018`
- **Tiêu đề:** `42` đầu việc thực địa/hạ tầng đích của `OC-07` chưa hoàn tất: xác nhận loại hình giấy phép ngoại trú vs nhãn *"Ra viện"*, tuân thủ `Luật BVDLCN 91/2025/QH15` & `NĐ 356/2025/NĐ-CP`, VPS riêng khách hàng, kho M365 OneDrive thật và chữ ký UAT 6 vị trí.
- **Agent phát hiện:** `AGENT 03 (PM)` & `AGENT 05 (Healthcare Consultant)`.
- **Module:** Toàn hệ thống (Triển khai & Pháp lý).
- **Mức độ nghiêm trọng:** `P2 — Medium` *(là điều kiện cổng chặn trước Pilot/Production)*.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Quyết định cần chủ dự án xác nhận***).
- **Hiện trạng:** Mọi bằng chứng kiểm thử hiện có đều chạy trên PC phát triển hoặc vùng RAM tạm của VPS dùng chung (`Docs/process/evidence/oc07-42-local.md`); Phiếu `BRD D01–D12` chưa có chữ ký của Phụ trách chuyên môn phòng khám; chưa có thông báo xử lý dữ liệu cá nhân nhạy cảm tại quầy theo `NĐ 356/2025/NĐ-CP`; chưa kết nối tenant Microsoft 365 OneDrive thật của phòng khám; chưa xác nhận giấy phép ngoại trú để chốt nhãn *"Ra viện"* hay *"Kết thúc đợt điều trị"*.
- **Hành vi mong đợi:** Hoàn tất 100% bằng chứng trên hạ tầng đích tách biệt, có biên bản ký duyệt chuyên môn/pháp lý và biên bản UAT của đại diện 6 vị trí thực tế trước khi mở Pilot với dữ liệu bệnh nhân thật.
- **Bằng chứng:** `Docs/process/evidence/oc07-42-local.md:10-21`; `Docs/requirements/oc07-brd-review.md:5`; `Docs/process/yhct-vietnam.md:23`.
- **Đường dẫn file và dòng code liên quan:** `Docs/process/evidence/oc07-42-local.md`; `deploy/production/README.md`; `scripts/web/onedrive.mjs`.
- **Các bước tái hiện:** Chạy `npm run review:scope` kiểm tra danh mục `outstandingEvidence` → còn 39 mục bằng chứng đích + 3 cổng phát hành `9.4..9.6` = `42` mục mở.
- **Nguyên nhân gốc:** Chiến lược `OC07-LOCAL-FIRST` hoàn thiện kỹ thuật tại máy phát triển trước khi ra hiện trường.
- **Tác động đến người dùng:** Chưa có phản hồi thực tế của nhân viên phòng khám (đặc biệt phép đo Quy tắc 3 giây).
- **Tác động đến dữ liệu:** Chưa được phép nhập dữ liệu người bệnh thật khi chưa có kho sao lưu OneDrive độc lập đã kiểm chứng phục hồi và thông báo bảo vệ dữ liệu cá nhân.
- **Tác động đến vận hành:** Chặn cổng G6 (`9.4`).
- **Giải pháp đề xuất:** Thực thi Roadmap Giai đoạn 4–6 (`15-RECOMMENDED-ROADMAP.md`) và chốt 10 câu hỏi trong `16-BUSINESS-QUESTIONS.md` với Chủ phòng khám.
- **Phương án thay thế:** Không có đường tắt — bắt buộc nghiệm thu thực địa theo đúng `LAN-06`.
- **Chi phí và độ phức tạp dự kiến:** Cao về điều phối hiện trường (`L`, `5–8 ngày lịch`).
- **Acceptance Criteria sau khi sửa:** Đóng đủ 39 mục bằng chứng đích với chữ ký tươi của Chủ phòng khám & 6 vị trí, diễn tập PITR OneDrive thật đạt `RPO <= 15p, RTO <= 30p`, sau đó Hội đồng ký G6 (`9.4`).
- **Test Case cần bổ sung:** `TC-ONSITE-01`, `TC-ONSITE-02`, `TC-BIZ-01` trong `test-case-matrix.csv`.

---

## NHÓM `P3 — LOW` (TỐI ƯU VI MÔ, VÙNG CHẠM PHỤ & DỌN DẸP MÃ DƯ)

### `FIND-019` — Tính cận thị tham lam thời điểm bắt đầu sớm nhất (`Myopic Earliest-Start Greedy`) trong `solve()` chiếm nhân sự đa năng ở phút 0 làm tăng chờ dây chuyền ở một số ca biên
- **Finding ID:** `FIND-019`
- **Tiêu đề:** Quy tắc chỉ giữ phương án tại đúng `earliest` cho lượt đầu (`solve.ts:298-303`) đôi khi chiếm nhân viên đa năng ngay phút `0` thay vì lùi `2 phút` chờ nhân viên chuyên biệt, làm tăng tổng thời gian chờ của lượt sau (`OPT-4`).
- **Agent phát hiện:** `AGENT 07 (Scheduling Engineer)`.
- **Module:** Module 1 (Điều phối).
- **Mức độ nghiêm trọng:** `P3 — Low`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Đề xuất cải tiến***).
- **Hiện trạng:** Trong bài toán nhỏ `OPT-4` (`E01` làm được cả ĐC + XB đang rảnh lúc `0p`; `E02` chỉ làm ĐC rảnh lúc `2p`; `V001` cần ĐC, `V002` cần XB), `solve()` ép `V001` bắt đầu lúc `0p` trên `E01`, khiến `V002` phải đợi `6p` (tổng chờ `6p`), trong khi lùi `V001` sang `2p` trên `E02` thì `V002` làm ngay lúc `0p` trên `E01` (tổng chờ chỉ `2p`).
- **Hành vi mong đợi:** Khi chênh lệch mốc bắt đầu rất nhỏ (`<= 3–5 phút`), ưu tiên giữ nhân sự có kỹ năng hiếm cho lượt đang chờ ngay phía sau trong hàng đợi.
- **Bằng chứng:** Kết quả `OPT-4` trong `evidence/scheduling-benchmark-results.json`.
- **Đường dẫn file và dòng code liên quan:** `src/backend/domain/scheduling/solve.ts:298-303`.
- **Các bước tái hiện:** Chạy `scheduling-audit-benchmark.mjs` và đọc mục `microComparisons[3]` (`OPT-4`).
- **Nguyên nhân gốc:** Đánh đổi có chủ đích để thu hẹp nhánh tìm kiếm và giữ bất biến không trì hoãn lượt đầu.
- **Tác động đến người dùng / dữ liệu / vận hành:** Chênh lệch nhỏ (vài phút ở ca biên có kỹ năng bất đối xứng), không vi phạm an toàn.
- **Giải pháp đề xuất:** Sau khi sửa xong `FIND-002`, có thể cho phép cửa sổ linh hoạt nhỏ `earliest + delta` (`delta <= 3 phút`) khi nhân viên được chọn là người duy nhất làm được kỹ thuật của lượt kế tiếp.
- **Phương án thay thế:** Giữ nguyên quy tắc Earliest-Start hiện tại trong Đợt 1 để ưu tiên tính đơn giản, dễ giải thích cho nhân viên.
- **Chi phí và độ phức tạp dự kiến:** Trung bình (`M`, `2 ngày công` — nên dời sang sau Pilot).
- **Acceptance Criteria sau khi sửa:** `OPT-4` đạt tổng thời gian chờ `2 phút` mà không làm tăng thời gian giải quá `200 ms` trên `S01..S12`.
- **Test Case cần bổ sung:** Unit test phân bổ nhân sự kỹ năng hiếm (`skill scarcity lookahead`).

---

### `FIND-020` — Một số nút phụ, chip lọc và nút thao tác dòng có kích thước nhỏ hơn vùng chạm chuẩn `44 × 44 px`
- **Finding ID:** `FIND-020`
- **Tiêu đề:** Phép đo DOM trên 84 khung nhìn ghi nhận từ `3` đến `22` nút phụ/chip có cạnh `< 44 px` trên một số màn hình quản trị và danh sách.
- **Agent phát hiện:** `AGENT 08 (UI/UX Designer)` & `AGENT 09 (QA)`.
- **Module:** Toàn bộ giao diện Web (`WebSystem`, `Board`, `Technician`, `MedicalRecords`).
- **Mức độ nghiêm trọng:** `P3 — Low`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Lỗi đã xác minh***).
- **Hiện trạng:** Trong `evidence/ui-viewport-metrics.json`, tất cả nút hành động chính đều đạt chuẩn, nhưng các nút phụ/chip bộ lọc/nút biểu tượng phụ còn `< 44 × 44 px` (ví dụ `06-technician-worklist` và `07-records-worklist` ở `390×844` có `3` nút `< 44px`; `08-owner-board` ở `390×844` có `8` nút; `11-owner-system-users` ở `1440×900` có `22` nút bảng).
- **Hành vi mong đợi:** Trên các kích thước cảm ứng (`<= 1024 px`), mọi nút tương tác chạm phải đạt vùng nhận chạm tối thiểu `44 × 44 px` theo chuẩn `AGENTS.md:43` & WCAG 2.5.5.
- **Bằng chứng:** `evidence/ui-viewport-metrics.json` (`undersizedUnder44Count`) và `evidence/screenshots/*.png`.
- **Đường dẫn file và dòng code liên quan:** `src/frontend/src/shared/styles/tokens.css`; CSS Modules của `Board`, `WebSystem`, `Technician`, `MedicalRecords`.
- **Các bước tái hiện:** Chạy `run-live-audit.mjs` hoặc kiểm tra `getBoundingClientRect()` trên `390×844` và `768×1024`.
- **Nguyên nhân gốc:** Chip trạng thái/nút phụ dùng `padding` gọn của giao diện máy tính mà chưa tăng `min-height: 44px` dưới media query `pointer: coarse` / màn hẹp.
- **Tác động đến người dùng:** Hơi khó chạm chính xác nút phụ (`Thêm thao tác`, chip lọc) khi KTV dùng điện thoại bằng một tay.
- **Tác động đến dữ liệu / vận hành:** Thấp (không làm sai dữ liệu, chỉ có thể phải chạm lại lần 2).
- **Giải pháp đề xuất:** Thêm quy tắc `@media (pointer: coarse), (max-width: 1024px)` đặt `min-height: 44px; min-width: 44px` (hoặc mở rộng vùng đệm chạm vô hình `::after`) cho các nút phụ và tab lọc.
- **Phương án thay thế:** Chỉ áp dụng bắt buộc cho 6 màn hình `/worklist` trên điện thoại/tablet.
- **Chi phí và độ phức tạp dự kiến:** Thấp (`S`, `1 ngày công`).
- **Acceptance Criteria sau khi sửa:** `undersizedUnder44Count = 0` trên toàn bộ 6 màn hình `/worklist` ở các khung nhìn `320×680`, `390×844` và `768×1024`.
- **Test Case cần bổ sung:** Đưa ngưỡng `undersizedUnder44Count === 0` cho `/worklist` mobile vào `system-layout-smoke.mjs`.

---

### `FIND-021` — Dư thừa trang `/simulation` (`SimulationPage.tsx`, 431 dòng) trên menu vận hành phòng khám và duy trì hai chuẩn truy cập CSDL song song (`Drizzle ORM` cạnh `pg` SQL thuần)
- **Finding ID:** `FIND-021`
- **Tiêu đề:** Trang Mô phỏng A/B trên giao diện người dùng và pilot Drizzle ORM cho 3 bảng danh mục làm tăng diện tích bảo trì mà không mang lại giá trị vận hành thực tế cho phòng khám.
- **Agent phát hiện:** `AGENT 01 (PA)` & `AGENT 06 (Architect)`.
- **Module:** Module 1 (Điều phối) & Module 6 (Danh mục).
- **Mức độ nghiêm trọng:** `P3 — Low`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Đề xuất cải tiến***).
- **Hiện trạng:** `SimulationPage.tsx` (431 dòng) cho phép nhập JSON/tham số giả lập `PK1/PK2` trên UI; `PgConditions` dùng `drizzle-orm` cho đúng 3 bảng trong khi 59 bảng còn lại dùng `pg` SQL thuần (`ADR-0006`).
- **Hành vi mong đợi:** Giao diện phòng khám chỉ hiển thị các công cụ phục vụ bệnh nhân thật; giữ một chuẩn truy cập CSDL nhất quán hoặc khóa cứng không mở rộng Drizzle.
- **Bằng chứng:** `src/frontend/src/features/dispatch/SimulationPage.tsx`; `src/backend/infrastructure/persistence/pg-conditions.ts`.
- **Đường dẫn file và dòng code liên quan:** `src/frontend/src/features/resources/sections.ts:13`; `src/frontend/src/features/dispatch/SimulationPage.tsx`; `src/backend/infrastructure/persistence/pg-conditions.ts`.
- **Các bước tái hiện:** Mở menu quản lý thấy mục `Phân tích → Mô phỏng` hiển thị các tham số kỹ thuật `inputHash`, `manifest`.
- **Nguyên nhân gốc:** Giữ lại công cụ thử nghiệm thuật toán từ giai đoạn `OC-04` và bài thử nghiệm kỹ thuật ORM `0.10`.
- **Tác động đến người dùng / dữ liệu / vận hành:** Gây nhiễu menu đối với Chủ phòng khám; không ảnh hưởng an toàn dữ liệu vì Drizzle đã mượn đúng `PoolClient` của `PgUnitOfWork`.
- **Giải pháp đề xuất:** Ẩn/gỡ `/simulation` khỏi menu sản xuất của phòng khám (chuyển thành script CLI benchmark như `scheduling-audit-benchmark.mjs`); giữ nguyên giới hạn `ADR-0006` không mở rộng Drizzle thêm bất kỳ bảng nào.
- **Phương án thay thế:** Đặt công tắc `simulation = false` cố định trong cấu hình cài mới `installFresh`.
- **Chi phí và độ phức tạp dự kiến:** Rất thấp (`XS`, `0,5 ngày công`).
- **Acceptance Criteria sau khi sửa:** Bản cài đặt mới tại phòng khám không hiển thị trang `/simulation` trên thanh điều hướng.
- **Test Case cần bổ sung:** Kiểm tra menu điều hướng mặc định của `installFresh`.

---

### `FIND-022` — Dư lượng bản sao kiểm thử trong `tmp/` làm lỗi lệnh `vitest run` mặc định khi thiếu `--exclude=tmp/**`, và 5 đầu việc mở của `OC-06` (Windows 11 offline & Cloudinary) chưa được đóng dấu `Superseded` chính thức
- **Finding ID:** `FIND-022`
- **Tiêu đề:** Thiếu cấu hình loại trừ `tmp/**` mặc định trong Vitest và chưa đóng chuyển tiếp 5 mục `OC-06` (`6.27, 6.28, 6.30, 6.32, 7.1`) đã bị thay thế bởi kiến trúc Web VPS + OneDrive.
- **Agent phát hiện:** `AGENT 03 (PM)` & `AGENT 09 (QA)`.
- **Module:** Quản trị dự án, OpenSpec & Hạ tầng kiểm thử.
- **Mức độ nghiêm trọng:** `P3 — Low`.
- **Mức độ tin cậy:** `100%` (*Phân loại: **Đề xuất cải tiến***).
- **Hiện trạng:** Khi chạy `vitest run tests/integration/...` mà không truyền `--exclude=tmp/**` (hoặc khi `cwd` khác hoa/thường ổ đĩa Windows `e:/` vs `E:\`), Vitest quét cả các cây clone cũ trong `tmp/` gây lỗi `Vitest failed to find the current suite`. Đồng thời `openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md:101-120` vẫn treo 5 mục `[ ]` của Windows 11 offline và Cloudinary.
- **Hành vi mong đợi:** Cấu hình gốc của Vitest tự động loại trừ `tmp/**` và `dist/**`; tài liệu phạm vi ghi nhận chính thức bảng ánh xạ `Superseded by OC-07` cho 5 mục `OC-06`.
- **Bằng chứng:** Log lỗi thực tế lần chạy đầu của `pg18-integration-sample.log` (quét nhầm 30 file trong `tmp/*`) và `OC-06 tasks.md:101-120`.
- **Đường dẫn file và dòng code liên quan:** `package.json:94`; `scripts/test-pg.mjs:11`; `openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md:101-120`.
- **Các bước tái hiện:** Chạy `npx vitest run tests/integration/discharges.test.ts` khi thư mục `tmp/` có bản clone G5.
- **Nguyên nhân gốc:** Đặt `--exclude=tmp/**` trong lệnh CLI `package.json` thay vì đặt trong `vitest.config.ts`.
- **Tác động đến người dùng / dữ liệu / vận hành:** Chỉ ảnh hưởng trải nghiệm kỹ sư/QA và làm nhiễu con số báo cáo tiến độ OpenSpec (`83/88`).
- **Giải pháp đề xuất:** Thêm `exclude: ['**/node_modules/**', '**/dist/**', '**/tmp/**']` vào `vitest.config.ts` và bổ sung bảng ánh xạ đóng chuyển tiếp 5 mục `OC-06` sang `OC-07 8.2..8.12` (OneDrive + VPS Linux).
- **Phương án thay thế:** Dọn sạch `tmp/` sau mỗi đợt chạy G5.
- **Chi phí và độ phức tạp dự kiến:** Rất thấp (`XS`, `0,5 ngày công`).
- **Acceptance Criteria sau khi sửa:** Chạy `npx vitest run` trực tiếp không cần cờ phụ vẫn bỏ qua `tmp/**` 100%; báo cáo phạm vi phát hành không còn treo hạng mục Cloudinary/Windows 11.
- **Test Case cần bổ sung:** Chạy `openspec validate --all --strict` và `npx vitest run` sau khi cập nhật.
