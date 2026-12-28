# 04. Frontend LLD — React 19/Vite 8

**[OC-07 · 28/12/2026](../process/oc07-gates-local.md)** · 1.3A, 1.5A và 1.16A giới hạn thao tác theo vị trí và người được giao. Quầy hiển thị hiện tại, báo cáo theo kỳ. Phân biệt người, lượt, buổi, chờ trung bình đủ mốc và người đang chờ lâu nhất. Lỗi giao tệp giữ nhắc hiện có. Không lưu nội dung sang phiên sau.

## OC-07 · Kiến trúc web hiện hành

Áp dụng [chuẩn ShopeeClone của dự án](../design/frontend.md) và [quy tắc bắt buộc](../../AGENTS.md). Các mô tả Windows phía dưới chỉ dùng để tra cứu lịch sử khi khác quyết định web.

| Phạm vi trong `src/frontend/src` | Trách nhiệm |
| --- | --- |
| `pages/<Page>`, `pages/<Page>/components` | Trang và phần riêng, xuất mặc định qua `index.ts`. Nạp theo vị trí qua shell hiện hành. |
| `components/<Name>`, `shared/ui` | Khối dùng lại giữa các trang và primitive chung. Nhận dữ liệu, callback, trạng thái bận và quyền theo tác vụ. |
| `hooks/useX.ts` | Trạng thái tương tác, truy vấn phụ thuộc lựa chọn, hủy khi đổi phiên hoặc đổi đối tượng. |
| `types/*.type.ts`, `apis/*.api.ts`, `utils/http.ts` | Kiểu dữ liệu và API theo miền dùng một client. Truyền phiên bản, khóa chống lặp và thông tin phiên theo luồng hiện có. |

Không nhập ngược từ API sang trang. Giữ kiểm quyền và ràng buộc ở máy chủ. Với Hồ sơ, danh sách và bộ lọc thuộc MedicalRecords, Bàn khám cùng Hồ sơ dùng CourseRecord. Phần so sánh chỉ trình bày dữ kiện trả về. Khi chuyển giao, tải lại theo đúng người và phiên bản trước khi cho ghi.

> **[OC-07 · Bệnh nhân BN01A–BN08A](../requirements/oc07-patient-review.md)** · Phạm vi web đã chốt ngày 23/12/2026. Tiếp nhận ưu tiên tìm, quét và xác nhận trực tiếp. Danh sách bệnh nhân có một dòng mỗi người và mở ba ngày hoạt động gần nhất. Lượt hôm nay có một dòng mỗi lượt, mặc định chưa xong. Các ngoại lệ BN09–BN16 còn lấy ý kiến.

> **OC-07 · Hệ thống**. Dùng một trang `/login` cho mọi vai trò. Giữ token trong cookie HttpOnly, kiểm CSRF. Không hiện JSON hay yêu cầu chọn cổng. Quản lý mẫu quyền theo [chuẩn frontend web](../design/frontend.md), kiểm phạm vi từng vị trí và tác động thu hồi phiên. Xem [quyết định B/A/B](../process/current.md#oc07-system).

> **OC-07 · đề xuất 22/12/2026**. [Hợp đồng vị trí](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) dùng chung shell theo quyền, sáu danh sách công việc theo vị trí, một biểu mẫu khám theo lượt, nháp có đối chiếu. Gắn đích thao tác với ID và phiên bản, giữ nháp trong phiên hợp lệ, che khi mất Internet, xóa khi đổi người. Dashboard vận hành và báo cáo tiền kiểm riêng. Với website, kiểm trình duyệt được duyệt, mở lại tab, tập trung vào việc đang giao trên điện thoại và tránh lộ dữ liệu giữa phiên.

> **[Điều phối web](../requirements/oc07-dispatch-review.md).** Mở Chờ phân giường kèm năm tổng và việc vướng. Xem trước N lượt ngay, duyệt rõ số lượng, thay đổi thì xem lại. Dùng chung lựa chọn theo ID giữa Bảng, Lịch theo giường và Phòng. Tách khe đủ gói khỏi mục tiêu. Nêu điều kiện thiếu theo pha, người trực tiếp và giờ cá nhân, không báo đã xếp từ bản dự kiến. Thử 7.50 trước 7.51.

[Quyết định 18/12/2026 · ba vai trò](../process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn. Chỉ Owner/Admin chỉnh tham số và ưu tiên thuật toán. Cả ba chọn chế độ, điều phối hàng chờ, đổi trạng thái đi làm, xác nhận vượt và dùng báo cáo theo phạm vi đã triển khai.

| Thuộc tính | Chi tiết |
| --- | --- |
| Mã / phiên bản | ARCH-LLD-FE-001 / v1.12, 18/12/2026. Bổ sung giao diện điều phối và mô phỏng cục bộ |
| Stack | React 19, Vite 8, strict TypeScript, React Router, CSS Modules/design tokens |
| Scope | [Electron trên một máy Windows](05-windows-standalone.md) mở React từ Express nội bộ. Một giao diện trung tâm theo quyền, ba vai trò đăng nhập. |
| Nguồn | [Baseline](../requirements/mvp-scope-baseline-v1.md), [Backend permissions/contracts](03-backend-lld.md), [verification](../requirements/verification-contracts.md) |

Với OC-07, soát luồng và trạng thái theo [chuẩn chung](../design/frontend.md). Dùng [Google Stitch](../design/stitch/README.md) khi có giá trị tham khảo. Tách shell trong app, thành phần và token dùng chung trong shared, dữ liệu và thao tác nghiệp vụ trong features. Dùng một nguồn màu và chuyển động cả trong portal, một vùng toast, một quy trình xác nhận. [Prompt sơ đồ giường](../design/stitch/01-board.md) đề xuất sơ đồ trực quan với các nhóm trạng thái lọc được. Giữ định danh và vị trí giường ổn định, không xếp lại theo trạng thái khi đang thao tác.

[Hướng dẫn review giao diện Windows](07-desktop-ui-review.md) áp dụng cho bố cục, thứ tự bàn phím, dữ liệu thay đổi và bằng chứng NFR-08.

**OC-04 đã triển khai cục bộ.** [Nhóm 44–49](../design/stitch/10-oc04-review.md) dùng [bảng điều phối](../../src/frontend/src/features/dispatch/Board.tsx) và [mô phỏng](../../src/frontend/src/features/dispatch/SimulationPage.tsx). [Kết nối SSE](../../src/frontend/src/features/dispatch/useBoard.ts) trước khi tải bảng, đồng bộ theo revision, kiểm tra lại định kỳ và khi đến mốc xét lại. Mất kết nối khóa ghi, đăng ký lại và tải ảnh trạng thái mới. Giữ vị trí trạm khi báo “Xét lại lịch” cho bước quá giờ. Trong ngăn thao tác chỉ kiểm phiên bản, chặn xác nhận khi dữ liệu đã đổi. Phân biệt lịch dự kiến về sau với nhóm có thể duyệt ngay. Dải dự báo có ngăn giả định riêng. [OC-05](14-oc05-readiness.md) bổ sung thao tác thực tế tại trạm và kiểm đồng bộ khi bàn giao. Báo cáo thực hiện thuộc OC-06.

**Khởi động.** React trong bản Windows dùng đường dẫn tương đối cùng nguồn Express. Cấu hình origin Vite chỉ cho phát triển. Đọc [trạng thái khởi động](05-windows-standalone.md#khởi-động-và-nhận-diện-dữ-liệu) qua phiên ứng dụng. Không chờ ready 200 mới cho đăng nhập đối chiếu. Tránh vòng thử lại thứ hai. Hủy kết quả cũ khi đổi yêu cầu. Mọi nhánh khởi động không dùng thông tin bệnh nhân hoặc thông tin kết nối.

## 1. Routes và quyền

| Route | Quyền / chức năng |
| --- | --- |
| /login | Auth; requiresPasswordChange dẫn sang đổi mật khẩu; chỉ user không bị hạn chế mới vào workspace theo permissions |
| /setup · Thiết lập ngay tại máy | Chỉ mở trên bộ dữ liệu mới đã xác minh, Owner tự nhập mật khẩu và nhận mã khôi phục một lần |
| /recover · Trợ giúp từ /login | Nhập mã khôi phục tài khoản, đặt mật khẩu mới, nhận mã thay thế một lần và đăng nhập lại. Không yêu cầu khóa sao lưu |
| /recovery-code | Chỉ Owner xác thực lại để thay mã tài khoản. Mã hiện một lần, tách khỏi khóa sao lưu |
| /change-password | Phiên còn hiệu lực, đổi mật khẩu chính chủ; cờ bắt đổi chặn patient/board/report/SSE nghiệp vụ, đổi xong yêu cầu login lại |
| /users | Owner/Admin quản lý tài khoản và issue/reset mật khẩu tạm cho tài khoản không có vai trò Owner, secret chỉ hiển thị lúc trả về |
| /board | Board read của ba vai trò điều hành; điều phối/tiến độ mọi trạm theo execution:any; đủ chức năng không phụ thuộc điện thoại |
| /intake | Cả ba tiếp nhận, hoàn tất khám và ghi nhận chẩn đoán theo căn cứ và nhân viên đã xác nhận |
| /intake/history-import | Tùy chọn. Cả ba có thể tải mẫu Excel, xem trước, lưu lỗi, ghi nhận đối chiếu chuyên môn và xác nhận nhóm hợp lệ. Phân biệt với nhập thông tin bệnh nhân cơ bản |
| /resources | Xem trạm và máy theo resources:read. Quản lý và lịch sử gắn/tháo cần resources:manage. [Giường và máy](../design/stitch/03-resources-review.md) tách trạng thái quản lý khỏi sử dụng. [Nhân viên và lịch](../design/stitch/06-oc02-review.md) dùng `?tab=staff` và `?tab=calendar`. Trạng thái trực theo employees:duty |
| /catalog | Thủ thuật, gói, chính sách và mã bệnh theo phiên bản. Công bố cần Owner/Admin. `?tab=preferences` tách ưu tiên và cảnh báo vận hành khỏi duyệt chuyên môn |
| /reports | Mô phỏng công suất hiện có. KPI vận hành và nhập bổ sung theo quyền là phần riêng đang chờ |
| /reports/daily | Báo cáo theo ngày tại Việt Nam. Lọc nhân viên và thủ thuật, chi tiết từng người tham gia, xem trước theo trang và lưu Excel |
| /reports/pending | Ngày cần xuất lại, xem ngày hoặc xuất đủ ngày. Danh sách đọc lại từ máy chủ kể cả khi tệp không có dòng |
| /reports/overruns | Liệu trình vượt đã tính, lọc theo bệnh nhân, đợt và trạng thái. Mở đúng hồ sơ bằng mã và ID trong bộ nhớ phiên |
| /audit | Owner/Admin, allowlist fields |
| /ops/recovery | Restricted recovery workspace theo ops:recovery:review; đối chiếu physical/history, không cho dùng normal board để nhận/phân bổ mới trước release |

Backend mục 5 là nguồn chuẩn. Giao diện đọc vai trò và giới hạn phiên từ /auth/me. Máy chủ kiểm lại quyền cho từng thao tác. 100% chức năng nằm trên workspace trung tâm không đồng nghĩa TEAM_LEAD được approve clinical. Không có quyền thì ẩn thao tác hoặc giải thích quyền cần thiết, không gửi lệnh giả được chấp nhận.

[Giao diện 58–64](../design/stitch/15-oc06-review.md) · Giữ phiên trong bộ nhớ. Khi hết hạn hoặc đổi quyền, tháo nội dung, ngăn và modal. Khi nhận lại focus, kiểm tra phiên cả khi yêu cầu trước đang xử lý. Không lưu mã khôi phục, mật khẩu hay token vào Web Storage. Hai trang daily và pending chỉ chuyển ngày, mã nhân viên hoặc thủ thuật qua preload. Electron Main kiểm cửa sổ, khung chính, nguồn và trang, mở hộp lưu của hệ điều hành, ghi độc quyền và kiểm lại hàm băm. Chỉ bản đầy đủ được xác nhận với máy chủ. Không giao quyền chọn đường dẫn tùy ý cho React.

Read-only catalog/roster và patient search/history dùng quyền đọc riêng cho các vai trò điều hành; Điều phối viên không cần quyền sửa catalog mới xem được gói ACTIVE, trạng thái nhân viên hoặc eligibility. Chỉ drafters xem dữ liệu clinical chưa duyệt.

## 2. Cấu trúc

```text
src/frontend/src/
  app/{App.tsx,router.tsx,layout/}
  shared/{api/,sse/,clock/,audio/,ui/}
  features/
    auth/{LoginPage,ChangePasswordPage,UsersPage}
    intake/{PatientTypeahead,InitialExamForm,PatientDiagnosisHistory,MethodEligibilityPanel}
    dashboard/{StationDashboardPage,StationCard,EmployeeDutyStrip,RecommendationBanner,ExceptionActionDrawer}
    resources/{BedEditor,MachineEditor,EmployeeDutyTable}
    catalog/{ProcedureEditor,DiagnosisCodeEditor,PolicyEditor,ClinicalApprovalPanel}
    reports/{KpiPage,DailyExecutionReport,SimulationPage,RetroactiveBackfillForm,PrintFallbackSheet}
    audit/
    operations/{OperationalHealthPanel,RecoveryReviewPage}
```

Entity/SQL types không đi vào UI; api-types theo HTTP contracts. Với lệnh ghi nghiệp vụ, HTTP client tạo một Idempotency-Key cho mỗi ý định và giữ cùng key khi timeout/retry. Credential issue/reset/change không dùng cache/replay secret và không tự retry; no-store, không ghi password vào URL/log/persistence. Cancellation/timeout hữu hạn, lệnh nghiệp vụ chưa rõ thì refetch command/snapshot.

## 3. Dashboard trung tâm

Board có 3 nhóm: Đang điều trị (gồm RESERVED), Sẵn sàng, Đang vệ sinh; thêm hàng đợi khám/giường, intake gate, Recommend/Auto, FIXED mặc định, chỉ bật FLEXIBLE trong phạm vi y lệnh, gói và chính sách cho phép và EmployeeDutyStrip. Beds MAINTENANCE/RETIRED/DRAINING có badge riêng, không giả READY. Gợi ý giường đang CLEANING chỉ là ETA; nút commit chưa bật tới khi server xác nhận READY và đánh giá lại.

StationCard hiển thị bệnh nhân tối thiểu, course progress, method/phases, người thực hiện và giám sát riêng với người bấm xác nhận, thời gian actual/planned, countdown. Hết máy báo OVERDUE_CLOSEOUT; không tự complete/nhả tài nguyên. Nút Bắt đầu/Hoàn tất bước; finish-treatment chỉ khi server báo đủ required steps; cleanup có timer tối thiểu và cần Owner/Admin/Leader xác nhận. Interrupted card giữ nhãn Tính buổi/Bảo lưu và lý do xuyên bước vệ sinh, không đổi thành ca hoàn tất bình thường.

**Hàng chờ.** Xếp theo mốc đủ điều kiện chờ giường, hiển thị giờ gốc, số phút chờ, số lượt bị vượt và lý do. Khi đạt ngưỡng cấu hình, mặc định 2 lượt hoặc 30 phút, thì hiện nhắc Leader bằng chữ và biểu tượng. Hẹn hiển thị theo reviewDueAt và serverTime dù không có SSE mới, đồng bộ lại khi trở về tab. Hiển thị trạng thái dữ liệu cũ khi mất kết nối. Người trực quầy duyệt ngoại lệ có lý do. Khi chưa dùng giường, Leader xác nhận “Tạm vắng” và lý do, thấy giữ chỗ được nhả, danh sách vắng tách riêng với “Đã có mặt lại”. Không có thao tác lấy lại giường của người khác.

**83A–86A.** Hiển thị nhóm đồng thời cùng giờ, phân biệt ưu tiên người cũ và lý do chọn người khác để phục vụ được nhiều khách. Khi có thay người tự động, cập nhật đúng phiên, nêu ai thay ai, lúc nào, lý do và trường hợp cần xử lý. Không tự xác nhận chưa dùng giường. Người trực quầy đặt mốc xét lại kèm lý do. Giữ mốc chờ gốc, số lần bị vượt và nhắc việc. Ghi cả người và máy khi chuyển. Không đổi tên người thực hiện chỉ vì có người chuyển máy.

**Nguồn lực.** Hiển thị tải hiện tại trên trần cá nhân, “Chưa duyệt” khi thiếu mức và cảnh báo vượt tải. Chỉ OWNER/ADMIN sửa trần, có phiên bản. Thẻ trạm và lịch nhân viên hiển thị người đang dọn khác người bấm xác nhận. Đồng hồ dọn dùng đệm cấu hình, khởi tạo 1 phút giữa thủ thuật hoặc 2 phút cuối từ lúc bắt đầu dọn, không vẽ thêm khoảng dọn.

**Sự cố.** Banner ngay trên bảng của Leader và phụ trách chuyên môn khi không có máy thay, giường hỏng hoặc mất người giám sát. Hiện rõ giờ, vị trí, người còn đảm nhiệm và khoảng chưa có người. Chỉ hiện thao tác chuyển khi có sự cố, yêu cầu xác nhận chuyên môn, kiểm lại trạm đích và ghi bàn giao. Giường cũ có thẻ dọn riêng theo đoạn, không hiển thị nút cộng buổi. Xung đột thì tải lại và giữ cảnh báo.

### 3.1. IntakeWindowPanel và RemainingCapacityPanel

Trên Dashboard/intake có ngày/ca đang mở, shiftEnd, cutoff mặc định/gia hạn hiệu lực, countdown theo serverTime, trạng thái manual OPEN/PAUSED và effective gate reason. Mở từng ca bằng intake:gate; không kế thừa OPEN qua ca/ngày. Extension drawer chỉ intake:extend, bắt reason/until<=shiftEnd và hiển thị người duyệt và hạn mới. Cả ba vai trò được gia hạn khi đủ điều kiện. Đồng hồ client chỉ hiển thị, server quyết định nhận mới sau khóa. Đi làm/Nghỉ và xử lý actual đang chạy độc lập.

RemainingCapacityPanel tách bốn số đang chờ/có phương án kịp/chưa có phương án kịp/nhận mới thêm, kèm unknown khi thiếu dữ liệu. Có package/mix và tỷ lệ khám đầu, assumptions/rounding/asOf/độ mới và nhãn ước tính; NEEDS_PROFILE không giả0. Giữ queue không kịp có danh sách/lý do/chuyển ca, không tự hủy hoặc đổi y lệnh. Dự báo0 trước cutoff chỉ cảnh báo; sau cutoff ghi0 do ngừng nhận. Worker timeout trả best-found/uncertainty đúng nhãn, không nói đã chứng minh tối đa nếu thiếu cận hợp lệ. Ghi rõ nguồn lực, thứ tự chờ và thời lượng đã gồm dọn, tách người tạm vắng khỏi bốn số.

**88A+B, 89A.** Khi hết thời gian, phân biệt kết quả Auto đã ghi với Gợi ý chưa duyệt và trường hợp chưa đủ điều kiện. Không tự gửi lại hoặc hiện nút duyệt trên kết quả đã ghi. Ghi rõ giới hạn tìm kiếm. Với 10 khách chờ, 3 chưa đủ dữ liệu, ghi “Ước tính trên 7 khách, chưa tính 3” bên cạnh số có thể nhận thêm. Tách kết quả mới có điều kiện khỏi dữ liệu cũ cần tải lại.

Refetch khi revision/config/nguồn lực/order/ca/extension hoặc thời gian làm kết quả cũ; coalesce/cancel request cũ, không tạo loop ghi hay auto-reserve. Chọn khách thật vẫn evaluate/commit; kế hoạch mới gồm cleanup phải kịp ca. Khóa start phiên chưa bắt đầu khi không kịp nhưng vẫn cho closeout/complete/handoff/cleanup an toàn với phiên đã chạy, kể cả sau shiftEnd.

## 4. Cong tac Di lam / Nghi nhan vien

EmployeeDutyStrip trên /board và bảng /resources cùng dữ liệu, gồm tên, kỹ năng, công tắc Đi làm/Nghỉ, Tạm nghỉ, số direct tasks/monitor đang mở, thời điểm/actor cập nhật. Màu kèm nhãn, không chỉ dựa màu; công tắc aria-label theo tên, keyboard hoạt động, target >=48px.

- ON: Đi làm/ON_DUTY, có thể được xét nhận mới nếu trống lịch và đủ kỹ năng.
- OFF: Nghỉ/OFF_DUTY, không có gợi ý mới. Tạm nghỉ/ON_BREAK cũng không nhận mới.
- Yêu cầu nghỉ lúc còn việc: server trả 202; công tắc hiện Đang bàn giao → Nghỉ, loại ngay khỏi nhận mới; drawer liệt kê direct/monitor cần handoff và người thay hợp lệ. Không hiển thị đã nghỉ hoặc tự giải phóng ca trước kết quả server.
- Không có người thay: hiển thị lý do và việc cần Leader xử lý; không gán người thiếu chứng chỉ/bận. Hủy yêu cầu nghỉ bằng ON được audit. Không tự reset khi sang ngày/restart; hiện nhãn Cập nhật lần cuối và yêu cầu xác nhận thực tế nếu cần.
- Sau response/event refetch duty + recommendations; 409 do phiên bản cũ giữ state server mới, không bật/tắt lạc quan như đã thành công. Đăng nhập không tự thay đổi trạng thái đi làm.

## 5. Gợi ý nhân viên và giới hạn phương pháp

Theo 68A–72A, phân biệt kỳ kỹ năng và từng bước còn thiếu, tách khỏi lý do bận hoặc vượt trần. Khi sửa gói hoặc mã bệnh, giữ riêng bản nháp và bản có hiệu lực. Dùng ID phiên bản cụ thể, đọc lại khi xung đột. Đánh dấu phần chưa bắt đầu bị giữ do ngừng thủ thuật, nêu mục nào cần duyệt lại và vì sao. Giữ kết quả đã làm, không tự thay thủ thuật hay nhả giường. Backend quyết định quyền và trạng thái.

**75A–79A.** Phân biệt lượt hoãn cũ, tạm vắng trong ca và lượt mới. Hiện liệu trình đang mở nếu đã có. Tách chờ xác minh y lệnh và chờ bổ sung kết quả khám khỏi chờ giường. Giữ đúng mốc bàn và người đã hoàn thành khám. Phân biệt tiếp xúc sớm với tiếp xúc khi bắt đầu. Khi trả chỗ, chưa có thông tin tiếp xúc phải yêu cầu xác minh. Không đặt sẵn lựa chọn chưa dùng.

Gợi ý ghi rõ: Đang đi làm, Trống lịch cho bước dự kiến (gồm đệm/CLOSEOUT/monitor), đủ kỹ năng; so các phương án phục vụ đồng thời và thời gian chờ, sau đó giải thích tiêu chí phụ hiện hành là người cũ hoặc cân bằng tải. Người cũ đang bận không đứng trên người phù hợp đang rảnh. Leader chọn chờ là thao tác riêng có reason/ETA, không mặc định giữ bệnh nhân chờ vì continuity. Tái khám truy history theo patient qua các course.

MethodEligibilityPanel hiển thị mỗi thủ thuật: số đã thực hiện/giới hạn hiện hành, trạng thái có thể chọn/tạm khóa, lý do, phương pháp khác đã hoàn tất và mốc được quay lại. Đạt L thì chặn lần tiếp theo, phương pháp khác đã hoàn tất và đủ D × 24 giờ mới mở lại. UI không cho sửa số đếm/timestamp, không reset khi đổi course/employee/tên catalog. Khi unlock đến hạn refetch server trước chọn/commit; không dùng đồng hồ client để cấp quyền.
Với 80A, phân biệt số thật và số trong chỉ định. Hiển thị lý do vượt khi 20 + 2. Không tự cắt hoặc gửi riêng một phần.

DiagnosisCodeEditor CRUD danh mục, retire giữ lịch sử; PatientDiagnosisHistory có người chuyên môn xác nhận và reason/effective time khi thay đổi. Theo 81A, hiển thị yêu cầu xác nhận riêng từng lượt sau ngưỡng được duyệt (mặc định 42) tính theo lượt hoàn tất liên tiếp cùng mã chính. Không điền sẵn quyết định từ lượt trước. Không có nút đảo mã tự động/đổi mã chỉ để né kiểm tra bảo hiểm; reviewer ghi quyết định dựa tình trạng thực tế. Đây là dữ liệu clinical reference tối thiểu, không mở rộng thành EMR/HIS hoặc tự kê chẩn đoán.

### Chuyển lịch sử theo INT-10

Cho phép **Bắt đầu mới** khi chưa có dữ liệu và **Nhập lịch sử Excel** khi có tệp. Không thêm bước bắt buộc trước đăng nhập hoặc mở ca. Có thể vào lại từ màn hình tiếp nhận để nhập bổ sung sau. Chỉ hiển thị nút xác nhận khi có history:confirm. Tệp trống hoặc hủy không phát lệnh ghi, không báo mọi bệnh nhân thiếu lịch sử.


**87B.** Khi buổi có nhiều nhân viên, bước đối chiếu phải ghi đúng một người chính có căn cứ cho buổi đó, không chọn sẵn từ thứ tự dòng. Thiếu hoặc thay đổi ánh xạ thì giữ lỗi nhóm bệnh nhân với mã buổi và dòng liên quan. Không ngăn ghi các nhóm độc lập hợp lệ. Không sửa tệp để duyệt thay quyền chuyên môn.
Thực hiện theo [mẫu nghiệp vụ](../requirements/business-review-guide.md#nhập-lịch-sử-khi-chuyển-sang-clinicflow). Luồng gồm tải mẫu Excel, chọn tệp .xlsx, xem trước, xác nhận nhóm và tra kết quả. Hiển thị số bệnh nhân, buổi, lần thực hiện và người tham gia riêng biệt. Lọc dòng lỗi theo trường và lý do, kiểm tra liên kết danh mục, đối chiếu trước/sau cho từng người. Không gộp theo tên hoặc chọn sẵn nhóm chưa khớp.
Theo 82A, cho chuyên môn đối chiếu ngay trường hợp mã đã ngừng hoặc người xác nhận cũ đã nghỉ. Tách quyền xác minh và duyệt ghi, hiển thị riêng căn cứ gốc và hai người thao tác hiện tại. Không yêu cầu kích hoạt lại mã. Chỉ chấp nhận xác nhận khi dấu vân tay, ánh xạ và dữ liệu đích vẫn khớp.

Nếu tệp hoặc dữ liệu đích đổi sau xem trước, yêu cầu so lại. Hiển thị nhóm thành công, đã có, cần sửa và chờ xác nhận chuyên môn. Khi mất phản hồi, đối chiếu kết quả trước khi gửi lại. Xóa nội dung tệp và bản xem trước khi rời luồng hoặc hết phiên. Không lưu hồ sơ vào bộ nhớ bền phía giao diện. Cho phép lưu danh sách lỗi tối thiểu qua hộp thoại tại máy. Ví dụ, nhập 95 người đã kiểm và giữ 5 người lỗi để sửa. Khi đổi người trực, mở lại tệp dưới tài khoản có quyền xác nhận.

## 6. Bao cao ngay va Excel

/reports có tab Thực hiện trong ngày, chọn ngày mặc định theo Asia/Ho_Chi_Minh, preview các cột tương ứng workbook, nút Xuất Excel theo reports:daily-execution:export. Một dòng = một lần thực hiện phương pháp + một nhân viên thực sự tham gia, không phải nhân viên bấm hộ. Cùng method qua SETUP/RUN/CLOSEOUT và cùng người gộp một dòng; khác người tách dòng, cùng patient có nhiều method/lần đến tách execution ID.

Có patient/name, employee/name, method, diagnosis snapshot, actual start/end, role, actualDirectMinutes, execution/session IDs, status và nhãn nhập bù; không phone/birth-year/clinical notes. Nhiều participant không làm tăng bộ đếm thủ thuật hoặc KPI. Workbook .xlsx thật, text cells an toàn, metadata timezone/revision/filter/generatedAt; rỗng vẫn header. Loading/cancel/failure rõ, giữ filter khi lỗi, không tải file có HTML error nhưng đặt đuôi xlsx. Report aggregate export vẫn pseudonymized, không dùng permission báo cáo ngày để tải mọi PII.

**106A–107A.** Danh sách vượt tổng có lọc theo bệnh nhân, đợt và trạng thái. Hiện từng đợt, số thực/tổng và số vượt, kể cả đã đóng. 10/10 dự kiến thêm một chỉ hiện cảnh báo ở lượt. Danh sách ngày cần xuất lại đọc từ máy chủ theo quyền xuất, giữ khi đổi người hoặc mở lại. Chỉ bỏ ngày đã lưu đủ bản mới nhất, kể cả ngày cũ rỗng. Hiện rõ tệp có bộ lọc, lỗi ghi, hủy hoặc đính chính mới. Tải lại khi có thay đổi, bỏ dữ liệu người trước khi hết phiên.

## 7. Phiên người dùng, SSE và trạng thái kết nối

Sau bàn giao, đăng nhập Windows tự mở đến /login. Không tự đăng nhập hoặc mở ca. Khi đang điều trị, X thu nhỏ xuống khay. Mở lại khi phiên còn hạn không yêu cầu nhập lại mật khẩu. Kiểm phiên, quyền và lấy trạng thái mới trước khi hiển thị dữ liệu. Khi phiên mất hiệu lực, đóng stream, xóa dữ liệu cũ. Nhắc việc do tiến trình nội bộ phát chỉ nêu có việc đến hạn, không có thông tin nhận diện.

Theo quyết định 52, luôn hiện chế độ Auto hoặc Gợi ý trên bảng. Nếu Auto đã gán trong lúc không có người đăng nhập, hiển thị các lượt do hệ thống gán khi trở lại theo quyền. Gợi ý tiếp tục chờ duyệt. Lệnh Thoát tách khỏi X và yêu cầu xác nhận kèm cảnh báo dừng nhắc việc và Auto. Hủy thì giữ nguyên.

**66B.** Sau dừng bất thường, phân biệt chế độ Auto với khả năng gán mới. Đồng bộ lượt đã ghi, thể hiện đang chờ người trực xác nhận và chỉ gửi khi có chủ đích, có dispatch:mode theo 67A (Owner, Admin, Leader). Tải lại, SSE, đăng nhập hoặc đổi chế độ không tự xác nhận. Nếu đang phục hồi thì theo OPS-05.

Absolute10h/idle30m theo server. UI gửi activity được coalesce khi có thao tác người dùng, không dùng SSE/poll/countdown/heartbeat nền để kéo dài idle. Có thông báo trước/đúng lúc hết hạn theo deadline server; khi đã hết phải login lại, không tự đổi trạng thái buổi/giường. Phiên requiresPasswordChange chỉ vào luồng đổi mật khẩu; cache dữ liệu nghiệp vụ không được mở trước khi hoàn tất và xác thực lại. Reset/đổi password làm các phiên cũ mất quyền, xử lý thông báo/refetch theo Auth. Mật khẩu tạm hạn24 giờ từ cấp/reset; deadline phiên hạn chế không vượt temp expiry, hết hạn phải cấp lại.

Mọi thao tác diễn ra tại quầy. Khi đổi người trực, đăng xuất, đóng luồng dữ liệu, xóa cache nhạy cảm rồi đăng nhập lại. Người đủ quyền chọn đúng nhân viên thực hiện khi xác nhận bước. Không có `/my-tasks`, cửa sổ xem trước KTV hoặc nút mở kênh điện thoại.

SSE theo Backend mục 7: subscribe/buffer/snapshot, revision string, ignore cũ/coalesce/refetch, heartbeat và stale. Reconnect/restart luôn snapshot; không coi EventEmitter có replay. Sau thu hồi quyền/đăng xuất server đóng stream, UI xóa state nhạy cảm và đăng nhập lại/permission message. Handoff làm refetch scope; không giữ thẻ cũ ngoài quyền.

Mất Internet không đồng nghĩa mất kết nối tới Express. Không khóa thao tác theo tín hiệu mạng ngoài của Windows. Khi API nội bộ hoặc PostgreSQL ngừng, báo trạng thái cũ, chặn ghi phụ thuộc máy chủ và cung cấp thử lại. Khi mở lại phải lấy snapshot và đối chiếu lệnh chưa rõ kết quả. Dùng giấy và nhập bù theo quyền chỉ khi không thể vận hành trên máy. Không tự phát lại lệnh.

Hiệu chỉnh countdown từ serverTime, đồng bộ lại khi mở cửa sổ. Dùng nhãn và banner cả khi không có âm thanh. Không tự ghi nhận thao tác theo đồng hồ. Kiểm tương phản, focus và bàn phím trên Windows.

Nếu có hai lệnh xác nhận cùng bước, backend xác thực scope/state/version, first commit thắng; nếu đích đã đạt trả snapshot hiện hành, không nhân đôi. Nếu target khác/conflict thật thì 409 với lý do và refetch; không báo thành công lạc quan.

### 7.1. Sau phục hồi backup

Recovery gate không tự mở theo trạng thái trong backup. UI yêu cầu đăng nhập lại, hiển thị điểm phục hồi/đối chiếu pending và hạn chế thao tác nhận/phân bổ/start mới; workspace đối chiếu vẫn truy cập khi normal readiness503. Owner/Admin/Leader rà giường/máy/nhân viên theo quyền, nguồn giấy/history được xác nhận đúng chuyên môn. Patient còn history chưa rõ có cảnh báo/chặn mới; không cho bấm giả READY hoặc completed để vượt gate. Sau release phải mở thủ công ca hiện tại.

Cache/SSE mang recoveryEpoch+boardRevision. Epoch đổi thì bỏ cache và pending intent cũ, reauth/refetch; không so revision mới thấp hơn với epoch cũ hoặc tự replay lệnh điều trị qua restore. Khởi động lại dịch vụ thông thường giữ epoch. Khi đăng nhập Windows mới không dùng lại phiên người trực trước. Hiển thị RTO tới đối chiếu xong và safe readiness, không coi process online là đã phục hồi xong.

## 8. Kiểm chứng

OperationalHealthPanel tại quầy dành cho ops:status:read. Hiện thời gian và số bản tại đĩa, Cloudinary đang chờ, lần sao lưu ngoài máy thành công gần nhất, mốc WAL, thiếu dung lượng và lỗi cần xử lý. Giữ cảnh báo tại máy khi email tắt hoặc ngoại tuyến. Hiển thị chưa đủ dữ liệu nếu không có nguồn, phân biệt đã nhận với đã khắc phục. Không hiển thị dữ liệu bệnh nhân hoặc khóa. Bộ chọn tệp Excel qua preload, không trao quyền tệp tùy ý.

RTL/Playwright bổ sung cutoff exact boundary/lock wait, manual next-window open, extension role/expiry/PAUSED, forecast3total−1waiting=2additional/unknown/timeout/0advisory, safe overrun và restored epoch/review gate. RTL/Playwright cho duty ON/OFF/pending handoff, trống lịch-before-continuity, gián đoạn/bảo lưu qua cleanup, method 21/7-day boundary, diagnosis review, Excel nhiều participant, mất mạng/reconnect/restart, revoke stream, bàn giao scope và bấm trùng cùng bước. Bàn phím và cửa sổ Windows theo verification contracts. Đây là kế hoạch, tất cả runtime/UI tests Not Run.

Kiểm trên bản đóng gói theo [mục 5.3](../requirements/verification-contracts.md#53-nghiệm-thu-bộ-cài-windows-một-máy) với khay hệ thống, đổi người trực, mã khôi phục, nhập lại tệp và ẩn danh thông báo. Đo riêng các luồng theo 34C.

## Bổ sung 17/12/2026 · Hợp đồng thao tác

- [Cấu hình](../requirements/configurable-dispatch.md) theo quyền. Xem bản đang áp dụng và bản nháp, mức cũ/mới, đơn vị, nguồn cấu hình, ảnh hưởng, lý do từ chối, duyệt và đọc lại khi thay đổi. Số giường, máy, người, thủ thuật và gói lấy từ dữ liệu. Không đặt giới hạn theo bộ mẫu, không tự dùng số mặc định khi thiếu bản đã duyệt.
- Hiện đã tính, tổng, lần dự kiến và số vượt. Yêu cầu lý do cho từng lượt, phân biệt chờ xác nhận vượt tổng với khóa thủ thuật và rà soát mã bệnh. Hiện mới nhất sau khi xác nhận hoặc dữ liệu thay đổi. Không tự xác nhận khi refresh. Cả ba xác nhận vượt. Chỉ Owner/Admin đổi ưu tiên phụ có lưu vết trong ca. Tách thao tác kết thúc của người trực quầy, hiển thị việc còn mở hoặc xung đột khi đóng.
- Tách giờ ghi và giờ thực, tạm ngừng và tiếp tục, người giao và nhận, chờ dọn và đang dọn. Dọn ngay cho gộp mốc, dọn muộn cần giờ bắt đầu. Đính chính hiển thị bản trước/sau và ngày báo cáo cần xuất lại. Thông báo đã thấy độc lập với hoàn tất. Mọi lệnh gửi theo ID và phiên bản cụ thể, tải lại nếu xung đột.
- 108B. Hiện ổ đích, số GB trống, ngưỡng có thể chỉnh theo quyền và tình trạng đủ chỗ cho lần kế. Tách chưa đo được, dưới ngưỡng và không đủ chỗ. Không suy ra số ngày hoặc gợi ý xóa tự động.

## Quầy OC-03 đã kiểm tại máy

[31 ảnh](../process/evidence/oc03-final/index.html) · [Thiết kế nguồn và đối chiếu](../design/stitch/08-oc03-review.md). Tại /intake, xác nhận đủ dữ kiện có thể kết thúc khám kèm chỉ định. Khi sửa mục phải thấy mục cũ, thay đổi và phần phụ thuộc cần duyệt. Không gửi lại ngầm khi điều kiện đổi. /intake/history-import cho phép bỏ qua, nạp tệp sau và lưu riêng lỗi CSV. Tách xem trước, xác minh và duyệt từng nhóm, kiểm phiên khi chuyển người trực. Đường dẫn con phải tải lại được qua gốc Express.

## Cập nhật quầy ngày 18/12/2026

Tại Tiếp nhận → Thêm bệnh nhân, tra cứu có trì hoãn theo mã, tên hoặc số điện thoại. Không tự chọn theo bốn số cuối. Đối chiếu mã, năm sinh, liên hệ đã che, năm buổi gần nhất và tiến độ trước khi nhận. Có thể chuyển từ khóa sang trường trống của hồ sơ mới. Giữ cảnh báo khi trùng đuôi số. Tại Danh mục, hiển thị Xem, Sửa, Ngừng dùng theo quyền và trạng thái. Lưu và áp dụng cần xác nhận tác động và người duyệt. Dùng [Confirmation](../../src/frontend/src/features/Confirmation.tsx) cho quyết định, chỉ đóng lớp trên cùng, trả focus và giữ nguyên biểu mẫu khi hủy. Xem [UI-09/10](07-desktop-ui-review.md).

## OC-06 · KPI, nhật ký và phiếu tại quầy

[Đợt 65–68](../process/evidence/oc06-desk-65-68-2026-12-18.md) dùng `/reports/kpis` cho ca, ngày và khoảng giờ, tách tệp tổng hợp khỏi Excel ngày. `/audit` chỉ đọc cho OWNER/ADMIN. `/intake/print-sheet` dùng mẫu A4 trống qua lệnh in giới hạn đúng trang. `/intake/backfill` kiểm đúng hồ sơ, liệu trình, chứng từ và người chính trước xác nhận. Giữ bản nháp khi hủy, đối chiếu lại sau khi mất phản hồi. Các đường dẫn này tải lại được từ Express. [Sidebar A V2](../design/stitch/18-sidebar-v2-review.md) thay điều hướng ngang trong vùng làm việc đã đăng nhập.

### Điều hướng V2 và vận hành sau phục hồi

[Sidebar](../../src/frontend/src/features/resources/Navigation.tsx) tách tab nội dung khỏi ba nhóm chức năng. Màn hình chuẩn dùng cột 212 px hoặc gọn 96 px. Máy gọn giữ 96 px và dùng dialog phủ khi mở rộng. Đóng lớp trên bằng Escape hoặc nhấp nền đúng lớp. Chặn chuyển trang khi có bản nháp, dùng Confirmation chung, khóa khi ghi. In A4 ẩn điều hướng. Kết nối và xác thực giữ bố cục độc lập.

[Layout tại quầy](../../src/frontend/src/features/resources/DeskLayout.tsx) giữ cùng sidebar qua các trang nghiệp vụ trong phiên đã xác minh. Mục đang chọn lấy từ URL và quyền hiển thị lấy từ phiên. Trạng thái tải mã và nội dung nằm trong vùng làm việc. Tải lại chỉ gọi thao tác của trang hiện tại. Bốn tab danh mục dùng chung lượt đọc danh mục trong nhóm. Các tab báo cáo dùng chung danh sách ngày cần xuất lại và đọc lại danh sách sau xuất Excel. Khi phiên hết hạn, layout nghiệp vụ được gỡ cùng nội dung. Phục hồi vẫn dùng điều hướng hạn chế riêng.

Từ menu người trực đến `/ops/status` và `/ops/backups`. Làm mới mỗi 30 giây. Phân biệt trạng thái chưa xác định, đã cũ và sự cố đang được xử lý. Khôi phục bắt buộc chuyển tới `/ops/recovery`, chỉ có các liên kết đối chiếu. Chủ xác minh quyền từng tài khoản trước khi người khác hỗ trợ. Kết thúc phải đăng nhập lại. Bộ kiểm tra trước cài, bảo trì và phục hồi mở trong cửa sổ kỹ thuật riêng. [Giới hạn và mức kiểm](../process/evidence/oc06-v2-2026-12-18.md).
