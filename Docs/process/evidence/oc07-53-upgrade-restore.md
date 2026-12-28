# OC-07 · 5.3 · Kiểm nâng cấp và phục hồi

Ngày 28/12/2026, sau mốc local `f1e4f71`. Phạm vi [LAN-05-S1 và S3](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md#scenario-lan-05-s1-nâng-cấp-từ-máy-đơn). Dữ liệu giả trên PostgreSQL 18.7. Chỉ diễn tập cục bộ, còn chờ duyệt G3. Không đổi quy tắc chuyên môn, API hay dữ liệu thật.

## Bộ cài cần duyệt

- [Danh sách và dấu kiểm](../../../scripts/web-migrations.mjs) giữ nguyên 39 migration SQL. Cài mới kiểm phiên bản 18, `btree_gist` và `pg_trgm` của 001. Khởi tạo 010 bằng `initializeCatalog`, tiếp tục 020, 030, 031, 040. Đường nâng cấp bắt đầu từ 040, chỉ chạy 33 bước 060–092. Cả hai đường dùng cùng nội dung SQL đã kiểm, bỏ qua seed ngoài manifest.
- [Đối chiếu](../../../scripts/demo/schema-manifest.mjs) gồm bảng vật lý, cột, mặc định, khóa và ràng buộc, chỉ mục, định nghĩa sequence, hàm, trigger, quyền trực tiếp của vai trò chạy ứng dụng và PUBLIC. Kiểm riêng vai trò thử, định danh cơ sở và kỳ phục hồi. Quyền riêng của tác vụ sao lưu được kiểm trong diễn tập sao lưu. Phạm vi này không kiểm kê mọi tài khoản quản trị PostgreSQL.
- [Kiểm nâng cấp](../../../scripts/oc07-schema-check.mjs) băm từng dòng từ các cột gốc rồi đối chiếu số lượng và nội dung theo bảng. So sánh cả thời điểm đã thu hồi trước đó. Chỉ cho phép thay đổi `revoked_at` ở đúng các phiên còn mở. Bản dữ liệu thử này không có cặp giữ chỗ ngược cần sửa theo 069. Nếu gặp trường hợp đó phải xử lý riêng và đối chiếu nhật ký [069](../../../tests/integration/oc07-reservation-identity.test.ts), không bỏ qua chênh lệch.

| Dấu kiểm SHA-256 | Giá trị |
|---|---|
| Danh sách và nội dung SQL | `0c3106a9f2b2e222bb38231909820f6dfd18e7699d8f5dd9abb96610b49f2832` |
| Nguồn 040, 26 bảng | `a044084f6fa4afb2adb317c188287a1fe2e0d58cb81f182043aa18735803746b` |
| Đích 092, 54 bảng | `0c4e7b67b57d9b4d7e2706fd6675863c050e557f4175bb18bb3530e1d46fd087` |

Dấu kiểm cấu trúc đã bao gồm thêm quyền, hàm và siêu dữ liệu. Không so trực tiếp với dấu kiểm rút gọn của lần đo cũ. Không tự thay giá trị kỳ vọng khi gặp sai khác.

## Kịch bản và kết quả trên máy thử

| Phép thử | Điều kiện đạt và kết quả |
|---|---|
| Cài mới và nâng cấp | Hai đường cùng 54 bảng và dấu kiểm đích. Đọc lại bằng kết nối thứ hai sau commit. Cài mới không sinh hồ sơ. Mã số đầu là 1, sau mã cũ BN-008723 là 8724. |
| Dữ liệu trước và sau | Khớp cả 26 bảng gốc gồm 6 người bệnh, 5 lượt, 4 chỉ định, 1 công đoạn đã ghi và 19 dòng nhật ký. Thu hồi 3 phiên, giữ nguyên 2 phiên đã thu hồi. Không tự cấp vị trí hay trạm. |
| Sai nguồn hoặc thiếu điều kiện | Từ chối sai cơ sở, sai kỳ, vai trò được phép đăng nhập trực tiếp, mất quyền đọc, mất giá trị mặc định, nguồn dở 27 bảng, sửa tên sau đối chiếu, không còn Owner hoạt động và có giao dịch đang ghi. |
| Lỗi gần commit và chạy lại | Phát hiện mất quyền dùng sequence dù đủ 54 bảng. Cố tình tạo trùng bảng cuối giao dịch, kiểm ROLLBACK toàn phần và thử riêng ROLLBACK TO SAVEPOINT. Cả hai khớp 26 bảng và phiên ban đầu. Từ chối chạy lại từ 54 bảng đã nâng cấp. |
| Sai bộ SQL | Trên thư mục thử riêng, sửa nội dung 092 hoặc thêm 093 đều bị chặn trước khi thực thi SQL. Không sửa tệp nguồn. |
| Bản trước nâng cấp | Sao lưu vật lý, cô lập nguồn, làm hỏng một byte trên bản phụ. `pg_verifybackup` từ chối. Đối chiếu bản nguyên vẹn, khởi động bản sao ở chế độ mặc định chỉ đọc, thử ghi bị từ chối. Nâng cấp lại bằng một giao dịch bảo trì riêng, dữ liệu cũ khớp, không mở máy nguồn song song. |
| Bản sau nâng cấp | Tạo ba thế hệ, giữ hai. Giải mã và kiểm tra từng bản, khởi động từng cụm riêng. Khớp toàn bộ 54 bảng, định danh, phiên bản và bộ đếm mã bệnh nhân với mốc tương ứng. Mỗi bản có 10 người bệnh, 10 lượt, 7 chỉ định. Bản cũ thiếu biên nhận và thay đổi bảng điều phối nên bị loại. |
| Sau phục hồi | Hai trạm cũ đều bị từ chối. Chỉ một lần duyệt của Chủ phòng khám, thay kỳ, không còn phiên mở, trạm mới phải được xác minh. Tiếp nhận và Auto vẫn tạm dừng. |
| Phát sinh sau bản mới nhất | Tải giả trên 20 phiên HTTPS và SSE, đủ 6 vị trí. Trong lúc sao lưu, 400 yêu cầu qua máy trạm và 540 yêu cầu trên cổng web hoàn tất với 0 lỗi. Thu hồi một trạm, 19 trạm còn lại tiếp tục. Khi dữ liệu nguồn đã thay đổi, cả hai bản đều bị loại. |

## Hồi quy

- Đạt `npm run test:web-upgrade`. Hai lần khôi phục bản web và đối chiếu lần lượt khoảng 10,2 và 10,7 giây trên máy phát triển. Khoảng này không tính toàn bộ thời gian cô lập nguồn, xử lý chênh lệch và duyệt mở lại. Lần có tải dùng `node scripts/oc07-restore-drill.mjs --load` sau khi dựng web.
- Lint, kiểm kiểu, build đạt. Vitest qua 578/578 ca unit, HTTP và frontend cùng 179/179 ca tích hợp PostgreSQL. OpenSpec strict 12/12, schema intent-driven hợp lệ, doctor đạt và kiểm quy trình 9/9.
- Hồi quy Chromium trên CSDL thử riêng qua `node --env-file=.env scripts/web-access-smoke.mjs`. Đạt kiểm đổi vị trí, làm mới phiên, thu hồi JWT và SSE, giới hạn theo lượt, trùng hồ sơ và mất phản hồi. Bài thử trình duyệt dùng schema dựng mới, tách riêng với bài kiểm quyền phục hồi qua API.

## Chạy lại

Dùng cấu hình PostgreSQL thử của [README](../../../README.md), bộ công cụ 18 trong `tmp/pgsql/bin` hoặc `CLINICFLOW_DRILL_BIN`. Không kết nối bản thật. `npm run test:web-upgrade` dựng web, chạy kiểm schema rồi [diễn tập khôi phục](../../../scripts/oc07-restore-drill.mjs) bằng cụm tạm. `tmp/oc07-web-manifest.json` chỉ là kết quả phần schema. Cần kiểm cả mã thoát cuối của diễn tập. `npm run test:station-load` kiểm thêm khi có giao dịch sau mốc sao lưu.

Kiểm theo [tài liệu PostgreSQL 18 về pg_verifybackup](https://www.postgresql.org/docs/18/app-pgverifybackup.html) và [savepoint](https://www.postgresql.org/docs/18/sql-savepoint.html). Kiểm tệp đi kèm chạy lại PostgreSQL, đọc dữ liệu và thử quyền thực tế.

## Giới hạn và bước kế tiếp

Chờ chủ dự án duyệt manifest 5.3 tại G3. Giữ mở 8.3 và 8.4 trên máy đích. Cần kiểm riêng dữ liệu cũ thực tế, dung lượng, tải, thời gian dừng ghi và kế hoạch phục hồi trước cắt chuyển. Khi có ghi sau mốc sao lưu, phải cô lập nguồn và đối chiếu các thay đổi. Không dùng bản 26 bảng để ghi đè bản web. Không công nhận RPO/RTO hoặc cho phép phát hành từ phép thử này.
