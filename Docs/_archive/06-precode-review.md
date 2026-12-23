# ClinicFlow · Rà soát trước khi triển khai

> **OC-07 · đề xuất 22/12/2026**. Xem [kết luận và phần mở](../requirements/oc07-web-review.md) cùng [kế hoạch v0.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Rà lại G1–G4 cho thay đổi web từ xa, dữ liệu, quyền, chính sách, giá và báo cáo. Bảng review cũ chỉ cho OC-01–06. Năm việc OC-06 và mọi kiểm chứng thực thi OC-07 giữ trạng thái riêng. [Đợt review Điều phối](../requirements/oc07-dispatch-review.md) bổ sung kiểm quyền, duyệt nhóm, giờ tăng ca, điều kiện cùng người giám sát, bước bác sĩ và xung đột trên hai trạm. Chưa có kiểm chứng thực thi các bổ sung này.

> [Cập nhật phân quyền ngày 18/12](../process/records.md#desk-roles-20261218) thay thế các lựa chọn phân quyền trước đây trong bản review này, kể cả 104A và 105A. Dùng [ma trận hiện hành](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) khi triển khai và kiểm thử.

**17/12/2026 · Main tại `ed206f1` và bản kế hoạch cục bộ sau câu 108.** [103A–107A, 108B](../process/records.md#arch-review-q103-q108-20261217) · [Ma trận yêu cầu và đầu việc](../process/evidence/architecture-review-q103-q108-trace-2026-12-17.json) · [Quyết định 90A–96A](../process/records.md#arch-review-q90-q96-20261217) · [97A–102A](../requirements/configurable-dispatch.md) · [Review OC-06](12-review-oc06.md) · [Quyết định 60A–66B](../process/records.md#arch-review-q60-q66-20261216) · [67A–74A](../process/records.md#arch-review-q67-q74-20261216) · [75A–82A](../process/records.md#arch-review-q75-q82-20261216) · [83–89](../process/records.md#arch-review-q83-q89-20261216) · [Review OC-05](11-review-oc05.md) · [Review OC-04](10-review-oc04.md) · [Review OC-03](09-review-oc03.md) · [Review OC-01, OC-02 và quyền](08-review-oc01-oc02.md) · [Kiểm tra UI khi đến lượt](../architecture/07-desktop-ui-review.md)

## 1. Kết luận

**G3 đã duyệt kiến trúc sáu gói. G4 đã duyệt riêng OC-01.** Theo [ARCH-APPROVAL-OC01-20261217](../process/records.md#arch-approval-oc01-20261217), bắt đầu phần nền tảng sau commit kế hoạch trên main. Các mục dưới ghi nhận kết quả rà soát trước quyết định này.

**Khuyến nghị trình duyệt phạm vi nền tảng OC-01 trước.** Sau [103A–107A, 108B](../process/records.md#arch-review-q103-q108-20261217), không thấy quyết định nghiệp vụ còn thiếu cản trở phần nền tảng. Giữ một ứng dụng Windows, Electron + React 19/Vite 8, Node.js 24 + Express nội bộ, PostgreSQL 18 Windows Service, pg và PgUnitOfWork, ba module và 26 bảng. Ghép thêm dịch vụ hoặc một bộ máy luật tổng quát lúc này sẽ làm tăng việc cài đặt và khôi phục. Dữ liệu có phiên bản đủ cho các thay đổi đã mô tả trong [hợp đồng cấu hình](../requirements/configurable-dispatch.md).

- **Trước khi Apply bất kỳ gói nào**, kiểm revision được chủ dự án duyệt, quyền triển khai và checkpoint của planning hiện hành trên main. [G3/G4](../process/handbook.md#quality-gates-g1g7) được quyết định theo từng phạm vi. Chỉ triển khai gói đã được giao. `ready` trong CLI là trạng thái artifact.
- **R01 đã chốt hướng xử lý ở cấp thiết kế**. Trước khi tích hợp, kiểm hợp đồng OC-01/02/06 và cách xác nhận tiếp tục Auto với OC-04/05. R02–R05 đã có hướng xử lý 75A–82A trong [review OC-03](09-review-oc03.md). R06 đã chốt kiểm cặp ở cả hai lớp theo 74A, chưa chạy thử. R07–R08 cần kiểm trước bàn giao.
- **OC-04.** 83A–86A, 87B, 88A+B và 89A đã được cập nhật trong thiết kế. Cách áp dụng 88 theo chế độ cần được kiểm khi hết thời gian. [OC-05](11-review-oc05.md) đã chốt 90A–96A. [97A–102A](../requirements/configurable-dispatch.md) bổ sung kiểm cấu hình xuyên gói. [OC-06](12-review-oc06.md) đã chốt sáu lựa chọn về quyền, báo cáo và vận hành.
- [Câu 52](../process/records.md#arch-review-q52-confirmed-20261216) áp dụng khi ứng dụng còn chạy. 66B xử lý riêng lần dừng bất thường. 67A xác định quyền tiếp tục Auto. Các khuyến nghị mới trong review chưa phải quyết định sản phẩm.

### Kết quả đối chiếu cuối ngày 17/12/2026

| Ưu tiên và thời điểm | Phát hiện và xử lý trong thiết kế | Minh chứng phải có khi triển khai |
|---|---|---|
| Cao · OC-01/02/04 | R01 có quy tắc chờ tiếp tục Auto nhưng thiếu nơi giữ qua lần mở lại tiếp theo. [010](../architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc) lưu auto_resume_required. Dấu khởi động hỏng hoặc chưa xác minh dữ liệu không được bật Auto. | FND-13-S4, DSP-05-S13. Sau sự cố, mở lại rồi thoát sạch vẫn chờ. Thử thêm đăng xuất bình thường và phục hồi để phân biệt ba luồng. |
| Cao · OC-02/03/05/06 | Nếu chỉ xác nhận vượt mà thiếu kết thúc đợt thì ràng buộc một liệu trình mở có thể giữ bệnh nhân ở đợt cũ. [API và quyền](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) tách hai lệnh. Dùng chung thứ tự khóa với tiếp nhận và chốt buổi. | INT-14-S8, INT-16-S1..S5, SEC-02-S8. Hai lệnh đồng thời không tạo lượt cho đợt đã đóng. Không tự đóng do chạm tổng. |
| Cao · OC-04/05 | Bản ưu tiên có thể đổi khi bộ xếp đang tính. Kiểm lại phiên bản trước ghi. Đã sửa bảng [OC-04](10-review-oc04.md) từng lặp câu 88 thay câu 86 về giữ lịch cả người và máy. | CAT-09-S7, DSP-18-S7, DSP-04, SIM-05. Kiểm khi thay trực, thay ưu tiên, giảm giường và tranh suất cuối. Không đẩy lùi người chờ trước để chờ nhân viên cũ. |
| Cao · OC-05/06 | Ghi xong phản hồi HTTP chưa đủ để bỏ nhắc. [ADR-0014](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0014-daily-export-reconciliation.md) theo từng ngày. Đã đồng bộ cột actualDirectMinutes ở Backend với [hợp đồng Excel](../requirements/verification-contracts.md#3-excel-thực-hiện-hằng-ngày). | EXE-11-S3, SEC-07-S5, RPT-02..04. Thử hủy lưu, tệp thiếu, ngày rỗng và một sửa đổi sau snapshot. Kiểm đợt 11/10 có hai người phục vụ chỉ xuất hiện một lần trong danh sách vượt. |
| Cao · OC-06 trước bàn giao | R07. Lỗi 503 khi chưa sẵn sàng từng được mô tả quá rộng. Giới hạn lệnh mới, giữ đường vào đối chiếu và xử lý an toàn theo quyền. Tài khoản phục hồi có thể đã mất quyền sau ngày tạo bản sao. | OPS-05-S1..S6. Thử quyền đã thu hồi, đổi epoch, phục hồi bản cũ và xác minh lại quyền với Owner. Cần diễn tập mất cả máy và xác thực Owner. |
| Vận hành · trước bàn giao | R08. Ngưỡng GB không thay kiểm đủ chỗ cho lần kế. Không thể giữ mọi bản mãi trên ổ hữu hạn nếu không tăng chỗ lưu. | OPS-09/10. Đo kích thước đỉnh, quy trình bổ sung dung lượng, mốc WAL từng đích, RPO và RTO trên máy đích. Không tự xóa bản tốt. |

### Giới hạn và quyết định kỹ thuật còn phải kiểm

- Trước OC-01 cần duyệt đúng revision, phạm vi và quyền thực hiện. Khi được giao, kiểm 001_extensions, rollback và trả kết nối trên PG18, luồng khởi động, HTTPS nội bộ và tách lớp. Chưa cần mở cả sáu gói cùng lúc.
- Trước tích hợp OC-04, chạy các phép thử tranh chấp và so bộ xếp với bài toán nhỏ có đáp án biết trước. Khi hết thời gian chỉ công bố phương án đã kiểm và giới hạn tìm kiếm. Mức công suất và độ trễ phụ thuộc nguồn lực thực, chưa có số đo.
- Trước phần báo cáo và vận hành, thử độ lớn nhật ký, tệp quá giới hạn và quyền điều chỉnh ngưỡng. Đề xuất dùng audit hiện có để theo dõi ngày, cấp Owner/Admin quyền chỉnh GB, đo theo GB thập phân. Chủ dự án mới chốt nguyên tắc 107A và 108B. Hai mươi GB chỉ là ví dụ. Quy mô vượt trần Excel phải được xử lý để có thể xuất đủ trước khi gỡ nhắc.
- Phòng khám chỉnh được quy trình từ các kiểu bước, tài nguyên và tiêu chí đã hỗ trợ. Một kiểu tài nguyên mới có quy tắc đồng thời riêng vẫn cần đánh giá kỹ thuật. Không cam kết mọi thay đổi tương lai đều không cần code.

## 2. Phát hiện ưu tiên cao

### R01 · Thiết lập lần đầu, đăng nhập và chế độ phục hồi

**OC-01, OC-02, OC-04, OC-05, OC-06** · [FND-03/09/11/12/13](../../openspec/changes/establish-clinicflow-local-foundation/specs/local-runtime-foundation/spec.md) · [SEC-06, OPS-05/07](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Windows](05-windows-standalone.md) · [API](../architecture/03-backend-lld.md#6-hop-dong-http)

**Vấn đề đã xác minh.** FND-09-S2 vốn đã cho phép đối chiếu khi readiness trả 503. Lỗ hổng của bản trước là cách nhận biết nguyên nhân và thủ tục bàn giao. Không được đợi readiness 200 mới cho phép truy cập đối chiếu.

**Thiết kế đã chốt.** [Luồng startup](05-windows-standalone.md#khởi-động-và-nhận-diện-dữ-liệu) tách hợp đồng trước đăng nhập khỏi health, giới hạn tự thử và nhận diện đúng dữ liệu. Phiên bàn giao riêng cấp quyền khởi tạo Owner một lần. OC-01 bổ sung giao dịch PostgreSQL thật và kiểm chứng Electron tối thiểu. Sau dừng bất thường, chờ Owner, Admin hoặc Leader xác nhận theo 67A để Auto tiếp tục. Tên hai lệnh ghi mới trong [Backend LLD](../architecture/03-backend-lld.md#6-hop-dong-http) và cách lưu dấu dừng là chi tiết thiết kế.

**Còn phải chứng minh.** OC-01 task 3.6–3.8, 4.4–4.6, 5.4–5.6. OC-02 task 3.8/3.12. OC-04 task 3.9/3.14, 4.10 và OC-05 task 5.7. OC-06 task 3.11–3.13, 6.17, 6.23, 6.34–6.36 trên bản cài. Mọi kiểm thử ứng dụng vẫn Not Run. Xem [tiêu chí](../requirements/verification-contracts.md#53-nghiệm-thu-bộ-cài-windows-một-máy).

### R02 · Ca chiều có thể nhận nhầm người còn trong hàng chờ sáng

**OC-03, OC-04** · [INT-04/07/09](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) · [DSP-05/12/13](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md) · [Vòng đời lượt](../architecture/02-database-lld.md#3-reservation-khóa-và-lịch-sử)

Đóng nhận vẫn phục vụ được hàng chờ trong ca. Người không kịp có thể chuyển LEFT_WAITING với lý do SHIFT_CAPACITY_DEFERRED. Rủi ro bản cũ là trường hợp nếu 11:30 quầy chưa xử lý P1 đang chờ, P2 tạm vắng hoặc P3 đang giữ giường chưa bắt đầu. Lúc 13:30 mở ca mới, chỉ kiểm ca hiện tại và trạng thái chờ có thể đưa nhầm lượt sáng vào Auto. Việc này càng quan trọng khi người trực đã đăng xuất theo câu 52.

**Đã chốt 75A.** INT-12, DSP-11/12 và RPT-01 so đúng ca theo ngày. Hoãn thì đóng lượt cũ có lý do sau xác minh. Khi khách trở lại đúng cửa nhận, tạo lượt liên kết với mốc mới. Giữ lượt tạm vắng khi trở lại trong cùng ca. Không tự hủy hay nhả chỗ.

**Cách đóng** — Khi được triển khai, kiểm OC-03 task 1.10/2.14/4.7 và OC-04 task 2.12/3.10 với ba trường hợp trên, thêm người đang điều trị. Chạy cả Auto và Gợi ý. Phân biệt rõ ngừng nhận 11:10 với kết thúc ca 11:30. Dự báo không cộng người chưa xác minh vào số khách chắc chắn đang chờ.

### R03 · Đã dùng giường nhưng chưa bắt đầu thủ thuật

**OC-03, OC-05** · [INT-09-S2/S3](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) · [EXE-02/03/07](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md) · [Giao dịch](../architecture/03-backend-lld.md#2-transaction-và-ownership)

CSDL có `bed_contact_at`, `bed_vacated_at` và thời điểm xác nhận dọn. Hợp đồng cũ chưa nêu lệnh nào ghi tiếp xúc khi bệnh nhân đã nằm nhưng chưa bắt đầu thủ thuật. Chỉ dựa vào giờ bắt đầu có thể trả nhầm giường đã dùng về Sẵn sàng.

**Đã chốt 76A.** Ghi sớm theo đoạn giường hoặc cùng lúc với bắt đầu. Thông tin trống cần xác minh. Chỉ cho nhả thẳng giường được xác nhận chưa dùng. Đã tiếp xúc phải qua vệ sinh.

**Cách đóng** — OC-05 task 2.11/3.8/4.8. Hai lệnh đồng thời là trả giường và xác nhận đã dùng phải kiểm cùng phiên bản. Không để giường đã dùng thành READY trước vệ sinh. Dọn giường cũ sau chuyển không cộng buổi.

### R04 · Hợp đồng xác nhận chuyên môn

**OC-02, OC-03, OC-05** · [CAT-03/05/07](../../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md) · [INT-03-S3, INT-06-S3](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) · [Ma trận quyền](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong)

Đặc tả cho phép y lệnh ngoài đã xác nhận, duyệt Scenario B từng trường hợp, rà soát sau 42 buổi và tiếp tục cùng mã nếu đúng thực tế. Bảng API trước lượt 75–82 chưa chỉ ra cách ghi đủ các quyết định này, đặc biệt khi không có khám đầu hoặc khi mã bệnh không thay đổi. Quyền nhập hồ sơ, điều phối hay quản trị không thay thế phê duyệt chuyên môn.

**Đã chốt 77A–81A.** Kiểm một liệu trình mở và cặp lượt với liệu trình. Phân biệt chờ xác minh y lệnh, chờ bổ sung sau khám và chờ giường. Kiểm giới hạn trước duyệt cả chỉ định. Ghi riêng xác nhận lượt 43, 44 và từng lượt tiếp theo còn trên ngưỡng. Duyệt Scenario B theo ca vẫn thuộc OWNER/ADMIN. Xem [Backend LLD](../architecture/03-backend-lld.md#6-hop-dong-http).

**Cách đóng** — OC-02 task 4.4, OC-03 task 2.15/2.16/3.11/4.7. Kiểm Điều phối viên thiếu căn cứ chuyên môn, Admin đang dùng lệnh đính chính, người được phép xác nhận và chỉ định bị sửa sau phê duyệt. Lượt 43 được tiếp tục đúng mã sau khi rà soát hợp lệ và có nguồn.

### R05 · Nhập thêm lịch sử khi đã có buổi mới

**OC-03, OC-04 và OC-06** · [INT-10-S7/S8](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) · [Hợp đồng Excel](../architecture/03-backend-lld.md#chuyển-lịch-sử-excel-tùy-chọn-54b-và-55a59a) · [Mẫu v1](../requirements/templates/ClinicFlow-History-v1.xlsx)

Ba điểm cần xử lý cùng nhau. Mã bệnh cũ có thể đã ngừng dùng trong danh mục hiện tại. Trang nhập có căn cứ xác nhận nhưng nguồn không luôn trùng tài khoản hoặc nhân viên chuyên môn hiện tại. Lịch sử nạp sau có thể làm thay đổi điều kiện của một lượt đã gán. CSDL có trường bắt buộc về người xác nhận và có giới hạn số buổi đã hoàn tất của liệu trình.

**Đã chốt 82A.** Đối chiếu ngay khi nhập, phân biệt mã hợp lệ tại thời điểm lịch sử với mã đang dùng cho chỉ định mới. Ánh xạ bằng chứng nguồn và người đối chiếu riêng, không gán Điều phối viên thành người xác nhận chuyên môn. Nếu không khớp thì giữ lỗi đúng nhóm bệnh nhân. Khóa và đọc lại hồ sơ khi ghi, tính lại các mốc 21/7/42, kiểm lại kế hoạch chưa bắt đầu. Không dựng sự kiện giả, xóa lượt thật hoặc tự dừng công việc đang diễn ra.

**Cách đóng** — OC-03 task 2.11/2.17/3.8/3.12/5.7 và OC-06 task 6.33/6.37. Tệp có 95 nhóm đúng và 5 lỗi. Sau xem trước có thêm một lượt thực, một mã cũ ngừng dùng, một lượt được gán. Chứng minh nhập lại không trùng, giữ đúng số thực khi vượt tổng và có căn cứ, không bỏ qua giới hạn và không chặn bệnh nhân khác. Không có tệp vẫn dùng mới ngay.

## 3. Cần hoàn thiện khi tích hợp và bàn giao

| Mã và phạm vi | Điểm cần kiểm | Kết quả cần chứng minh |
|---|---|---|
| R06 · OC-02/03/04/05, [CAT-04](../../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md), [DSP-06/07/09](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md) | Theo 74A, Application kiểm cặp ở mọi đường ghi, kể cả lịch sử và JSON. DDL của 040 dùng FK ghép tới procedure_versions(procedure_id, id). GiST tách PLANNED và ACTUAL. | INT-03/10 và DSP-06 kiểm cặp sai qua ứng dụng lẫn ghi bước trực tiếp. Kiểm riêng xung đột khi quá giờ, tranh suất giám sát cuối và bàn giao. Chưa thực thi trên PostgreSQL. |
| R07 · OC-06, [SEC-01/06 và OPS-05](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) | Restore thu hồi phiên và mã Owner cũ nhưng bản phục hồi cũng mang theo mật khẩu, vai trò và tài khoản đã bị khóa sau mốc sao lưu. | Task 3.12/6.14–6.19 diễn tập phục hồi sau khi đổi quyền hoặc khóa người trực. Đối chiếu danh tính, quyền và cách Owner xác thực trước mở lại. Không cấp ngầm quyền cho kỹ thuật, không dùng khóa sao lưu thay thông tin đăng nhập. |
| R08 · OC-06, [OPS-02/04/09/10](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) | Giữ mọi bản sao, máy có dung lượng hữu hạn, S3 có thể mất kết nối. 00:00 và hai phiên bản không chứng minh RPO 15 phút. Thời gian chờ Owner nằm trong RTO 30 phút. | Task 6.19/6.28–6.32/6.39 đo dung lượng và tốc độ tăng theo dữ liệu thử, mốc WAL khôi phục được cho từng đích, cảnh báo khi mất mạng hoặc thiếu chỗ. Thử khôi phục trên máy tách biệt bằng cả hai nguồn. Không tự xóa bản cũ để vượt kiểm tra. |

### Điều kiện riêng trước khi làm UI

Theo [ARC-09](../../openspec/specs/architecture-and-development-discipline/spec.md#requirement-arc-09-chủ-dự-án-thiết-kế-từng-giao-diện-trên-google-stitch), trước từng màn hình hoặc chức năng có UI phải chuyển [prompt, phong cách và ví dụ](../design/stitch/README.md) cho chủ dự án thiết kế trên Stitch. Đã chọn hướng B cho Dashboard. Mẫu tham chiếu chưa phải bản thiết kế người dùng gửi lại. Điều kiện này áp dụng cả UI nền tảng OC-01 và đăng nhập OC-06, không chặn các phần kỹ thuật độc lập.

## 4. Độ phủ và thứ tự triển khai

| Gói và tài liệu | Yêu cầu | Kịch bản | Task chưa chạy | ADR | Phạm vi cần giữ khi triển khai |
|---|---:|---:|---:|---:|---|
| [OC-01 Nền tảng](../../openspec/changes/establish-clinicflow-local-foundation/design.md) | 13 | 34 | 29 | 6 | Startup, PgUnitOfWork, kiểm Electron, health, Compose dev và ranh giới import. Chưa tạo bảng nghiệp vụ. |
| [OC-02 Danh mục](../../openspec/changes/define-core-clinical-resources-and-catalog/design.md) | 9 | 42 | 48 | 4 | 010 tạo 12 bảng gồm trạng thái có dataset_id. Không giả người phê duyệt để seed policy. Kết nối IAM sau 020. |
| [OC-03 Tiếp nhận](../../openspec/changes/implement-course-intake-and-initial-exam/design.md) | 16 | 82 | 65 | 3 | 030/031 hỗ trợ hồ sơ, khám, duyệt lại và hoãn lượt INT-12. Đọc lịch sử thực hiện, kiểm phần việc khi đóng INT-16 và ghi INT-10/13 hoàn chỉnh cần 040. |
| [OC-04 Điều phối](../../openspec/changes/introduce-configurable-automatic-dispatch/design.md) và [mô phỏng](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md) | 23 | 99 | 65 | 10 | 040 thêm phiên, bước và giữ lịch người chuyển máy. 66B và 67A bảo vệ việc gán sau sự cố. Kiểm dùng chung thuật toán hợp lệ, không ghi khi mô phỏng, không gọi kết quả hết thời gian là tối ưu. |
| [OC-05 Tại quầy](../../openspec/changes/build-station-dashboard-and-execution-workflow/design.md) | 12 | 59 | 53 | 2 | Bảng trạm, người thực hiện, giao việc, vệ sinh, cập nhật và phiên người trực. |
| [OC-06 Quyền, báo cáo và vận hành](../../openspec/changes/harden-security-rbac-reporting-and-ops/design.md) | 21 | 103 | 87 | 14 | Tách phần IAM 020 ra sớm, Excel và vận hành sau khi có dữ liệu thực hiện. |
| **Tổng** | **94** | **419** | **347** | **39** | 36 ADR Accepted và 3 Superseded. Giữ sáu gói. |

**Thứ tự theo phụ thuộc** dựa trên [manifest](../architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc) làm chuẩn. OC-01 → OC-02 phần 010 → OC-06 phần 020 → hoàn thiện quyền OC-02 → OC-03 phần 030/031 → OC-04 phần 040 → OC-05, tích hợp lịch sử OC-03 và phần báo cáo OC-06. Kiểm toàn vẹn và seed 050 theo manifest, chạy thử lại dữ liệu khám từ 031 trước khi đóng tích hợp. Không chờ hoàn thành toàn bộ OC-03 mới làm 040, vì như vậy phần ghi lịch sử sẽ tự chặn.

Cả sáu gói có proposal, specs, design, adr-index và tasks theo `intent-driven`. 94/94 yêu cầu có kịch bản và task tham chiếu. Đây là kiểm tra độ phủ tài liệu. Chưa có bằng chứng code, thời gian đáp ứng, thử tranh chấp PostgreSQL, UI thật, phục hồi hoặc nghiệm thu khách hàng.

## 5. Đối chiếu dự án tham chiếu

**Đối chiếu lần cuối.** Đã kiểm lại SHA-256 của 7 tệp kiến trúc, giao dịch và Use Case từ travel-agent cùng 6 tệp quy tắc, thiết kế, Electron và lưu trữ từ Smart Weighbridge. Cả 13 khớp [mốc đã kiểm kê](../process/evidence/architecture-review-q103-q108-trace-2026-12-17.json). Việc đối chiếu chỉ áp dụng cho các tệp được chọn.

**Phạm vi kiểm kê trước đó.** Đã kiểm kê toàn bộ cây OpenSpec của `E:\Smart Weighbridge & Business Management System` với 782 tệp, gồm 163 tệp trong archive. Đánh giá quy tắc từ 17 thư mục spec và 34 change ngoài archive. Đọc riêng AGENTS, config, schema, bản đồ kiến trúc, DEC-144..150, thay đổi standalone, luồng vận hành và mã liên quan. Không coi các thay đổi đang viết, kết quả thử trạm cân hoặc báo cáo cũ là bằng chứng ClinicFlow.

| Nguồn | Quyết định áp dụng |
|---|---|
| AGENTS mục 1–5, schema intent-driven, ARC/REQ/GOV/REL/OPS | Giữ 4 đặc tả nền chung. Chuyển ARC-06 thành nguyên tắc làm việc, thay phần ARC-07 chuyên trạm bằng quyền ghi của 3 module và thêm ARC-08 cho UI. Dùng hồ sơ quyết định hiện có. |
| AGENTS mục 6, P72, P75, UI nguồn và SAP | Rà ngữ cảnh thao tác thay đổi, quyền, bàn phím và lỗi. Bảng kiểm riêng trong [hướng dẫn UI](../architecture/07-desktop-ui-review.md). |
| AGENTS mục 7, DEC-144, DEC-147..150, DFN, W1, W4 và mã Electron | Một máy, một bộ dữ liệu, giao dịch có chủ, khôi phục ngoài ứng dụng và kiểm phiên bản. Giữ HTTPS loopback Express, PostgreSQL 18 Windows Service và lịch Task Scheduler của ClinicFlow. Không chuyển SQLite, COM, WSS pilot, logic cân hay quy tắc xóa backup. |
| `E:\travel-agent`, hai tài liệu kiến trúc, UnitOfWork và Use Case | Giữ chiều phụ thuộc, DTO/mapper và vòng đời giao dịch theo [bản đồ backend](../architecture/03-backend-lld.md). Không lấy repository toàn cục, cấu trúc MySQL, Redis hoặc AI. |

Đã sao chép bốn skill có nội dung còn thiếu, 55 tệp trùng SHA-256 với nguồn, gồm giấy phép và tài liệu SAP. Giữ nguyên 16 skill hiện hữu. Hai thư mục `excalidraw-diagram-skill` và `use-case-writer` trống tại nguồn. Không chép cache Python, dữ liệu khách hoặc bản cài.

**Kiểm chứng trước câu 60** — [Truy vết và kiểm tra nguồn](../process/evidence/precode-trace-2026-12-16.json), [nhật ký](../process/records.md#precode-review-20261216). Đã tra cứu UI UX Pro Max và kiểm 12 bộ dữ liệu, 23 bộ theo stack. Tỷ lệ tương phản tính trên các cặp màu đề xuất với nền trắng là 6,45–12,52. Đây là phép tính trên màu đặc, chưa xác minh giao diện hiển thị. Báo cáo trước khi cập nhật nằm tại `Docs/process/evidence/precode-review-2026-12-16.json`.
