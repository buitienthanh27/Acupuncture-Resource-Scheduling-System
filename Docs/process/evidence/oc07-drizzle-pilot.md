# OC-07 · 0.10 · POS-25-S9 · So sánh Drizzle và SQL

24/12/2026 · Windows, Node.js 24.21.0, PostgreSQL 18 cục bộ, pg 8.23.1, drizzle-orm 0.45.4. Mốc SQL là `00d9c70` trên main. Lần thử dùng cây làm việc có cả các thay đổi Tiếp nhận trước đó. [Quyết định](../../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0006-catalog-drizzle.md) · [Kho truy vấn](../../../src/backend/infrastructure/repositories/resources/pg-conditions.ts) · [Ánh xạ](../../../src/backend/infrastructure/repositories/resources/condition-tables.ts).

## Kết quả và khuyến nghị

Giữ thử nghiệm ở ba danh mục. Kiểu cột và kết quả được suy luận giúp phát hiện lỗi đổi tên, kiểu và trường bắt buộc ở bước biên dịch. Bộ thử trả cùng dữ liệu và số câu lệnh. Drizzle tốn thêm khoảng 0,92 ms cho một lượt đọc ba danh sách và 1,74 ms cho cả chuỗi chín lệnh ghi ở p50. Chưa có căn cứ hiệu năng để chuyển thêm điều phối, khóa, báo cáo hoặc truy vấn phức tạp.

| Lượt đo | Câu lệnh mỗi lượt | SQL p50 / p95 (ms) | Drizzle p50 / p95 (ms) |
| --- | ---: | ---: | ---: |
| Đọc 3 danh sách | 3 | 4,670 / 5,974 | 5,591 / 7,224 |
| Thêm, sửa và xóa 3 loại | 9 | 8,193 / 10,148 | 9,934 / 12,637 |

Các con số là trung vị của ba giá trị p50 hoặc p95 riêng từng lần chạy. Mỗi cặp dưới đây là p50 / p95 theo ms.

| Lần | Đọc SQL | Đọc Drizzle | Ghi SQL | Ghi Drizzle |
| --- | --- | --- | --- | --- |
| 1 | 4,567 / 5,974 | 5,618 / 7,334 | 8,014 / 10,148 | 9,844 / 12,608 |
| 2 | 4,670 / 6,076 | 5,287 / 6,987 | 8,408 / 11,126 | 10,187 / 12,657 |
| 3 | 4,767 / 5,841 | 5,591 / 7,224 | 8,193 / 10,123 | 9,934 / 12,637 |

## Cách tái hiện

Sau khi cài phụ thuộc từ lockfile, chuẩn bị môi trường thử bằng `npm run db:init` và `npm run db:up`. Chạy `npm run bench:catalog`. Hai lần tiếp theo có thể gọi `node --env-file=.env scripts/catalog-benchmark.mjs` với cùng bản build. [Script đo](../../../scripts/catalog-benchmark.mjs) sử dụng sandbox của dự án và tự dọn schema thử. Chỉ dùng trên clinicflow_test cục bộ.

- Mỗi lần tạo 100 nhóm, 500 bệnh chi tiết và 31 phòng gồm phòng trống và phòng có trạm. Baseline dùng lại các câu SQL tham số hóa từ PgConditions ở mốc trên, chỉ trong script. Hai cách dùng cùng vai trò PostgreSQL, một kết nối, mỗi lượt có giao dịch riêng. Đảo thứ tự chạy theo từng cặp. Mỗi cách chạy nóng 10 lượt rồi đo 100 lượt cho mỗi kịch bản.
- So sánh sâu mảng kết quả từng cặp, cả kiểu, thứ tự, trường nhóm cha, ghi chú có dấu nháy, mặc định, phiên bản và số trạm. Đếm lệnh tại pg.Client. Chuỗi ghi có ba INSERT, ba UPDATE và ba DELETE theo thứ tự gỡ liên kết. Chạy riêng các ca xóa bản cũ, thiếu ID và còn liên kết.
- Đo từ lúc gọi truy vấn đến khi có kết quả trong giao dịch, loại thời gian lấy kết nối, BEGIN, COMMIT và đối chiếu kết quả. Đo tuần tự trên máy hiện tại. Chưa đo tải nhiều người, VPS, bộ nhớ hay thời gian HTTP toàn luồng. Không dùng các mốc này làm SLA.

## Kiểm tra và giới hạn

- `npm run typecheck`, `npm run lint` và `node --check scripts/catalog-benchmark.mjs` đạt. Kiểm kiến trúc 206 tệp, chặn import Drizzle ngoài hai tệp được phép, có kiểm qua bí danh. Phép kiểm kiểu đầu tiên gặp giao kiểu của Bệnh chi tiết. Đã đối chiếu theo toàn bộ trường sau khi trải kiểu, giữ nguyên kiểu miền và chế độ strict.

- [Tích hợp PostgreSQL](../../../tests/integration/oc07-condition-persistence.test.ts) kiểm kiểu suy luận với cổng, đọc chéo SQL và Drizzle, kết nối khác chưa thấy dữ liệu, rollback cùng nhau khi trùng mã, từ chối context đã đóng, hai người ghi cùng phiên bản chỉ một thành công, đổi nhóm, sửa phòng và chặn DELETE ngoài demo. Drizzle bọc lỗi của pg. Adapter mở lỗi gốc trước khi đổi mã trùng và lỗi liên kết, giữ nguyên lỗi quyền và FK khi thêm sai nhóm.
- `npm run test:catalog` đạt trên Chromium, gồm CRUD, tìm kiếm, phiên bản, xung đột, gửi lặp, RBAC, xóa có liên kết, trạm, mẫu, quyền chồng pha và bốn kích thước. Có cảnh báo đóng gói chỉ thị use client của Radix. Không thay giao diện.
- `npm test` đạt 426/426. `npm run test:pg` lần đầu đạt 155/156 khi chạy cùng bộ unit, RPT-01 quá 5 giây. Kiểm lại hai tệp KPI và danh mục đạt 10/10. Chạy lại toàn bộ PostgreSQL đạt 156/156 trong 57 tệp, giữ nguyên timeout. Chưa xác định nguyên nhân duy nhất của lần quá giờ.
- Phần mã kho và ánh xạ tăng từ 109 lên 159 dòng, gồm xử lý lỗi và định nghĩa cột. Đánh đổi này cần tính đến khi bảo trì. Kiểu TypeScript chỉ đối chiếu với ánh xạ đã khai báo. Nếu migration thay đổi, vẫn phải chạy kiểm thử PostgreSQL. Giữ migration SQL 010, 065 và 066, không có migration cho thử nghiệm này.
- Giới hạn kích hoạt API danh mục theo cấu hình `loopbackDemo` hiện hữu của [bootstrap](../../../src/backend/bootstrap/resources.ts) vẫn giữ nguyên. Không triển khai lên máy chủ hoặc dùng dữ liệu thật.

## Đối chiếu OpenSpec

Sau khi rút gọn yêu cầu FND-06 vượt giới hạn độ dài, `openspec validate --all --strict --json --no-interactive` đạt 12/12 (7 change, 5 spec). `openspec schema validate intent-driven --json` và `openspec doctor --json` đạt. `node scripts/check-process.mjs` đạt 9/9. `git diff --check` không phát hiện lỗi khoảng trắng. OC-07 hoàn thành 111/253 việc tại thời điểm kiểm, gồm 0.10.
