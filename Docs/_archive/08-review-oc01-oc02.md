# ClinicFlow · Review nền tảng, nguồn lực và quyền

> [Cập nhật phân quyền ngày 18/12](../process/records.md#desk-roles-20261218) thay thế các lựa chọn phân quyền trước đây trong bản review này, kể cả 104A và 105A. Dùng [ma trận hiện hành](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) khi triển khai và kiểm thử.

**17/12/2026 · trạng thái khi review trước phê duyệt.** Phạm vi là tài liệu cục bộ trên main tại HEAD `ed206f1`, gồm cả đầu vào chưa commit. [Quyết định 60–66](../process/records.md#arch-review-q60-q66-20261216) đã được cập nhật. Chủ dự án đã chọn [67A–74A](../process/records.md#arch-review-q67-q74-20261216). [Kết quả OC-03](09-review-oc03.md). Chưa thực hiện migration, kiểm thử ứng dụng, thiết kế màn hình hay cài đặt dịch vụ. Cập nhật 17/12 về [cấu hình không phụ thuộc bộ mẫu](../requirements/configurable-dispatch.md), CAT-09.

Cập nhật sau review theo [ARCH-APPROVAL-OC01-20261217](../process/records.md#arch-approval-oc01-20261217). Kiến trúc đã duyệt, chỉ OC-01 được giao triển khai.

## 1. OC-01 và điều kiện triển khai

**Kết luận.** Đã phân công cụ thể các phần thiếu ở R01. Có thể xem xét kiến trúc OC-01 riêng. Kiểm tra tài liệu không chứng minh bộ cài vận hành được. Không cần chờ toàn bộ quyết định danh mục để review phần nền tảng độc lập.

| Thứ tự | Phạm vi | Bằng chứng cần có khi được phép triển khai |
|---|---|---|
| 1 | [OC-01](../../openspec/changes/establish-clinicflow-local-foundation/tasks.md) 1.1–2.3 | Đúng revision, pin toolchain, cấu hình không lộ bí mật. Domain và application thuần TypeScript. Chặn import sai tầng. |
| 2 | OC-01 3.1–3.8, 4.1–4.6 | PG18 thử cô lập chỉ có 001_extensions. Hai cổng dùng cùng giao dịch. Chứng minh rollback, cách ly, trả kết nối, health và thời hạn thử lại. |
| 3 | OC-01 5.1–5.6, 6.1–6.3 | Kiểm chứng Electron tối thiểu với một backend và HTTPS nội bộ. Mọi UI hiển thị vẫn đi theo quy trình thiết kế khi đến đúng đầu việc. Không giả lập tài khoản hay dữ liệu bệnh nhân để đóng gói. |
| 4 | [OC-02](../../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md) 010 và [OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) 020 | Tạo 12 bảng catalog với dataset_id và PAUSED, cờ chờ xác nhận Auto và ngưỡng ổ cho OPS-10, sau đó 5 bảng IAM/audit. Thêm FK người duyệt sau khi có users. Không tạo người duyệt giả. Hoàn thiện các luồng có quyền sau 020. |
| 5 | 030/031 → 040 → 050 theo [manifest](../architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc) | Kiểm dữ liệu khám trước và sau nâng cấp. Bàn giao ca, lịch sử và phân bổ dùng cổng thật khi có module tương ứng. Phục hồi, backup và bộ cài có bài kiểm riêng. |

### Kiểm tra sẵn sàng G4

- **Quyền và phiên bản.** [Handbook](../process/handbook.md#quality-gates-g1g7) yêu cầu xác định đúng thiết kế đã duyệt, phụ thuộc, môi trường và kiểm chứng. Bản hiện hành có thay đổi chưa commit, gồm cả ADR mới. Quyền commit của checkpoint 02/12 đã dùng. Không coi xác nhận 60–66 là duyệt Apply.
- **Môi trường.** Kiểm tra chỉ đọc ghi nhận Node v24.21.0. npm trả 11.19.0 trong môi trường giới hạn và 12.2.2 trong phiên Windows đầy đủ. Docker CLI 29.8.0 và Compose v5.5.1 có trong phiên Windows, nhưng Docker Engine Linux tại máy chưa kết nối được. Không tìm thấy psql trên PATH, không suy ra máy chưa có PostgreSQL. Không khởi chạy engine, container hay dịch vụ khi review.
- **Khuyến nghị.** Khi được giao chuẩn bị môi trường, chọn một phiên bản npm dùng tạo lockfile và kiểm lại npm ci từ môi trường sạch. Kiểm engine Linux trước FND-10. Chỉ chạy với CSDL thử được chỉ định, không trỏ vào cụm phòng khám. Chưa thể ghi đạt kiểm tra PG18 hoặc Electron.
- **Phục hồi khi lỗi.** OC-01 chỉ thử trên dữ liệu cô lập. Không sửa PATH hoặc kho chứng thư toàn máy. Bản thất bại không được tự đổi đích CSDL. Khi có dữ liệu thực, xử lý theo quy trình nâng cấp và OPS-05.

## 2. PostgreSQL và ORM

[Config](../../openspec/config.yaml) và [Backend LLD](../architecture/03-backend-lld.md#21-module-scoped-unitofwork) dùng node-postgres (pg), migration SQL và mapper trong Infrastructure. Câu 64A chốt thời điểm hiện thực PgUnitOfWork. 73A chốt pg với SQL tham số hóa và PgUnitOfWork, không dùng ORM trong MVP.

| Lựa chọn | Lợi ích | Chi phí và nhận định |
|---|---|---|
| Giữ pg và SQL tham số hóa | Chủ động khóa, khoảng thời gian, GiST, transaction và migration | Viết mapper và kiểm kiểu kết quả rõ ràng. Đã chốt 73A cho MVP. |
| Bổ sung trình dựng truy vấn có kiểu | Giảm một phần lỗi tên cột và mã CRUD | Thêm cách mô tả schema và quản lý kiểu. Xem xét khi có ví dụ cụ thể về chi phí bảo trì. |
| Đưa ORM vào ngay | Có thể giảm mã lặp ở danh mục | Cần kiểm cơ chế migration, quyền sở hữu bảng và việc phối hợp SQL đặc thù trong cùng giao dịch. Hiện chưa có bằng chứng đủ để đổi nền. |

Một Use Case gọi các cổng công khai. Tầng Infrastructure ánh xạ cùng TransactionContext tới cùng client cho mọi ghi và audit. Không để ORM hay driver xuất hiện trong Domain/Application. Kiểm SQL tham số hóa theo [node-postgres Queries](https://node-postgres.com/features/queries) và cùng kết nối theo [Transactions](https://node-postgres.com/features/transactions).

## 3. OC-02 và phần quyền của OC-06

Đã so [CAT-01..09](../../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md), [thiết kế OC-02](../../openspec/changes/define-core-clinical-resources-and-catalog/design.md), [ma trận quyền](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong), [DDL](../architecture/02-database-lld.md), [INT-03/06](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) và [SEC-02/03](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md). Giữ quyết định đã chốt về Đi làm/Nghỉ, trần giám sát riêng, tính lịch trống trước khi ưu tiên người cũ, phê duyệt chuyên môn và ngưỡng có phiên bản khởi tạo 21/7/42.

| Phạm vi | Kết quả sau 67A–74A | Kiểm chứng cần bổ sung khi triển khai |
|---|---|---|
| CAT-01/02 · Trạm, máy | Hai ràng buộc chống trùng gắn máy đã có. Khoảng gắn mặc định khác khoảng máy đang phục vụ. Chỉ đóng quan hệ gắn máy không đủ để giải phóng máy đang dùng. | Đổi máy tại ranh giới hai khoảng và khi có phiên thực tế. Giữ lịch sử, không nhả máy đang bận. |
| CAT-03/06 · Chứng chỉ | 68A–69A thêm valid_from vào khóa, chặn kỳ chồng và tách bốn kỹ năng trong 010. | Kiểm hai thời kỳ rời nhau, khoảng trống, hết hạn giữa bước, gia hạn và nhân viên chỉ đủ một số kỹ năng. Không tự dừng việc đang làm. |
| CAT-04/07 · Phiên bản | 70A dùng mã logic cố định và ID riêng cho mỗi phiên bản, mỗi mã có tối đa một ACTIVE. | V1 đã dùng, soạn V2 rồi hủy hoặc duyệt. Lượt cũ vẫn đọc đúng dữ liệu cũ, đếm theo định danh thủ thuật ổn định. Không reset giới hạn bằng đổi tên. |
| CAT-05 · Chính sách | Chỉ mục unique có điều kiện ngăn hai policy cùng active, vẫn cho phép không có policy nào trước khi duyệt. Đây là tình huống hợp lệ khi seed. | Khi chưa có chính sách đã duyệt, cho phép thiết lập, không lập kế hoạch tự động bằng giá trị giả. Khi thay phiên bản, kiểm rollback và hai lệnh duyệt đồng thời. |
| CAT-08 · Bộ dữ liệu | Thêm dataset_id trong 010. Tránh vòng phụ thuộc bằng việc tạo trạng thái PAUSED trước 020, khởi tạo Owner sau 020. | Kiểm máy D1 trỏ D2, dữ liệu thiếu dấu và cài lại sau gián đoạn. Không tự gán định danh mới để vượt kiểm tra. |
| R04 · Xác nhận | Đã có quyền và một số trường lưu trữ. Thiếu hợp đồng ghi rõ cho y lệnh ngoài, duyệt Scenario B từng ca và rà soát xong dù giữ nguyên mã. | Tách người nhập khỏi người duyệt. Kiểm đúng quyền từng lệnh, lý do, nguồn, thời điểm, phiên bản và hiệu lực khi chỉ định thay đổi. |
| R06 · Cặp ID | 74A kiểm cặp ở Application và dùng FK ghép khi thêm treatment_session_steps. | Thử FK ghép (procedure_id, procedure_version_id) tới procedure_versions(procedure_id, id) đã có UNIQUE. Thử cặp lệch trong 040. Kiểm riêng các mục JSON khi ghi chỉ định ở 030. |

**Điểm cần giữ ở R06.** Kiểm cặp tại CSDL tránh phụ thuộc vào mọi đường ghi trong tương lai. Cách làm này không tăng số bảng. Dữ liệu JSON và snapshot vẫn cần kiểm tại Use Case. Tham khảo [PostgreSQL 18 về khóa ngoại nhiều cột](https://www.postgresql.org/docs/18/ddl-constraints.html#DDL-CONSTRAINTS-FK). Đã sửa [thiết kế DDL](../architecture/02-database-lld.md) theo 74A, chưa chạy migration thực.

## 4. Quyết định 67A–74A

| Câu | A | B | Đã chọn và lý do |
|---|---|---|---|
| 67 · Xác nhận tiếp tục Auto sau sự cố | Owner, Admin, Leader dùng quyền chọn chế độ hiện có | Thêm quyền xác nhận riêng có thể giao cho Điều phối viên | **A** để người chịu trách nhiệm điều phối xác nhận. B giảm thời gian chờ khi chỉ có Điều phối viên nhưng mở rộng quyền. |
| 68 · Gia hạn chứng chỉ | Lưu từng khoảng hiệu lực, không chồng nhau trên cùng cặp nhân viên và thủ thuật | Giữ một dòng hiện tại, dựng lại quá khứ từ audit | **A** dễ kiểm tra tại ngày thực hiện và không cần thêm bảng. Cần thay khóa và kiểm khoảng. |
| 69 · Kỹ năng thực hiện | Ghi riêng năng lực trực tiếp, thiết lập, giám sát và kết thúc theo bước áp dụng | Một quyền chung cho cả thủ thuật khi phòng khám luôn cấp trọn bộ | **A** tránh suy quyền giám sát từ quyền làm bước khác. Có thể cho chọn nhanh cả bộ. Trần cá nhân vẫn kiểm riêng. |
| 70 · Sửa gói hoặc tên mã bệnh | Lưu từng phiên bản danh mục để bản nháp và bản hiện hành cùng tồn tại | Giữ bản hiện hành, lưu trước/sau trong audit và giữ snapshot bất biến trên lượt | **A** nếu cần xem lại và duyệt từng phiên bản. B ít thay đổi schema hơn nhưng khó xem bản nháp song song. Giữ một định danh ổn định xuyên phiên bản. |
| 71 · Ngừng thủ thuật khi có chỉ định chưa bắt đầu | Tạm giữ phần chưa bắt đầu để chuyên môn kiểm tra lại | Cho hoàn tất chỉ định cũ theo phiên bản đã duyệt khi chỉ ngừng dùng vì hành chính | **A** đơn giản và ít nhầm hơn. B giảm thao tác nhưng phải phân biệt lý do ngừng và giới hạn áp dụng. Không tự ngắt việc đang thực hiện. |
| 72 · Khi sửa nội dung chuyên môn đã duyệt | Duyệt lại đúng phần phụ thuộc đã thay đổi | Duyệt lại toàn bộ chỉ định | **A** giảm việc lặp nếu xác định rõ phần bị ảnh hưởng. Khi không xác định được, yêu cầu rà lại toàn bộ. B dễ kiểm tra hơn nhưng làm tăng thời gian chờ. |
| 73 · Truy cập PostgreSQL | pg, SQL tham số hóa và PgUnitOfWork | Dùng ORM | **A** kiểm soát giao dịch, khóa và SQL theo PostgreSQL. Chi phí là mapper tường minh. |
| 74 · Ghép thủ thuật với phiên bản | Cổng catalog ở Application và FK ghép tại bước | Chỉ đối chiếu ở Application | **A** bảo vệ cả ghi trực tiếp, vẫn cần kiểm phần JSON và hiệu lực. |

Xem [nhật ký phê duyệt](../process/records.md#arch-review-q67-q74-20261216). Các quyết định trên đã cập nhật trong thiết kế và đặc tả. [Review OC-03](09-review-oc03.md) tiếp tục R02–R05. R07–R08 giữ cho phần vận hành và diễn tập như [báo cáo tổng thể](06-precode-review.md).
