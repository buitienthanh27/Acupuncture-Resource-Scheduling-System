# OC-07 · 4.43 · Lịch làm việc và phiên bản kỳ xuất

26/12/2026 · Mốc gốc `a5bc334` · [POS-26-S4 và S5](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md#requirement-pos-26-xuất-hồ-sơ-theo-kỳ) · Node 24, PostgreSQL 18, Chrome 159.0.8154.113 · Dữ liệu giả.

## Quy trình và căn cứ

- [Bản trích 5](../../requirements/oc07-2026-12-22/5.md) tại 28:15–30:00 tách ngày dự kiến khỏi ngày có mặt, 31:20–32:30 và 49:25–50:00 đính chính mốc xuất và mốc rà bệnh. Xem thêm [W2, W3A](../../requirements/oc07-web-review.md). Chủ phòng khám chọn cách tính kỳ. Ngày đóng cửa ảnh hưởng lịch dự kiến, vẫn giữ việc đã thực hiện. Mốc rà loại bệnh mặc định ngày 21 độc lập với lịch nghỉ.
- Đối chiếu [Luật Khám bệnh, chữa bệnh hợp nhất](https://vanban.chinhphu.vn/?classid=2629&docid=220829&pageid=27160) và [Quyết định 486/QĐ-BYT, Điện châm mục 5.6](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf#page=5) về hồ sơ, thông tin người bệnh và chỉ định. Bảy ngày là cấu hình của khách. Không dùng lịch nghỉ để tự sửa giờ thực, chỉ định, loại bệnh hay tạo dịch vụ.

## Điểm cần duyệt trên web

Đăng nhập **Chủ phòng khám** hoặc **Quản trị viên** có quyền quản lý tại quầy. Vào **Hệ thống → Cấu hình nghiệp vụ**. Cấu hình kỳ cần quyền `users:manage`, sửa lịch cần `operating-calendar:manage`. Quyền cấu hình không cấp quyền xác nhận chuyên môn.

| Nhóm ảnh | Cách kiểm | Mong đợi và kết quả trên Chrome |
| --- | --- | --- |
| 01–04 · Lịch làm việc và ngày nghỉ | Chọn Thêm ngày, nghỉ cả ngày 01/01/2031, ghi lý do, xem lại rồi lưu | Đạt. Hiển thị ca trước và sau khi chỉnh, thêm đúng ngày nghỉ và giữ lịch tuần |
| 05 · Hai cửa sổ | Mở cùng một ngày trước khi cửa sổ đầu lưu, thử lưu ở cửa sổ sau | Đạt. HTTP 409 STALE_REVISION, giữ nháp, báo dữ liệu đã đổi, khóa nút lưu |
| 06–07 · Mở bù | Đặt nghỉ 05/01/2031 rồi chỉnh mở riêng ca sáng | Đạt. Xác nhận chuyển từ nghỉ sang 07:30–11:30. Ngày 01/01 vẫn nghỉ |
| 08–10 · Kỳ xuất hồ sơ | Chỉnh kỳ 7 ngày, đổi giữa ngày lịch và ngày điều trị thực | Đạt. Ví dụ minh họa trên giao diện cho hạn 07 và 08. Ngày 02 có hai buổi. Ngày 03 vắng |
| 11–13 · Xác nhận | Thử 0 rồi sửa thành 7, chọn ngày điều trị thực, xác nhận | Đạt. Báo lỗi tại trường, khóa lưu khi sai, hiển thị thay đổi và lưu được cấu hình hợp lệ |
| 14 · Nhật ký | Mở sự kiện Đổi cấu hình nghiệp vụ, so sánh Cách tính | Đạt. Hiển thị trước và sau. Lần đầu khi giảm chuyển động ngăn chi tiết vẫn có tên hiệu ứng. Đã sửa CSS dùng chung và chạy lại giữ nguyên điều kiện kiểm |

Ảnh chụp web thật với dữ liệu thử. [Automation](../../../scripts/system-smoke.mjs) qua Chrome có cửa sổ, `node --env-file=.env scripts/system-smoke.mjs --headed`, đặt `CLINICFLOW_BROWSER` trỏ đến Chrome và `CLINICFLOW_SHOTS` trỏ đến thư mục lưu ảnh. Đã kiểm 56 PNG ở 1440×900, 1024×768, 390×844, 320×680. Kiểm tràn ngang và độ rõ ngăn đang mở, chế độ giảm chuyển động ở 320 px. Ảnh mobile chụp bằng viewport Chrome trên máy tính. Không đưa tệp môi trường, ảnh hay dữ liệu thật vào Git.

## Phiên bản và toàn vẹn dữ liệu

- [Migration 087](../../../src/backend/infrastructure/database/migrations/087_calendar_period_versions.sql) ghi hai lịch sử độc lập cùng giao dịch với cập nhật cấu hình. Khóa hàng trạng thái khi lưu. Đổi công tắc khác không tạo chính sách kỳ mới. Runtime chỉ đọc hai bảng lịch sử, trigger dùng đường dẫn schema cố định. Kiểm lại phiên và quyền cấu hình sau khi chờ khóa.
- [PgSettings](../../../src/backend/infrastructure/repositories/resources/web-settings.ts) trả bản có hiệu lực lúc mở và các thay đổi đến mốc xem. [ClinicalRecordPeriods](../../../src/backend/application/use-cases/treatments/record-periods.ts) chọn theo thời điểm mở đợt cho kỳ đầu và 00:00 giờ Việt Nam ngày kế tiếp sau khi hết mỗi kỳ. Hai lần đổi cùng ngày vẫn tách được. Kỳ đã xuất giữ ranh giới đã chốt. Không dùng giờ chạy bù thay giờ mở kỳ.
- [Kiểm thử Application](../../../tests/unit/record-exports.test.ts) và [PostgreSQL](../../../tests/integration/oc07-web-access.test.ts) đạt. Đợt mở trước hai lần đổi giữ phiên bản 1 trong kỳ đầu, dùng bản 3 trong kỳ tiếp theo. Kiểm ranh giới đúng nửa đêm, hai buổi một ngày, ngày chỉ khám, giờ mở bù, chặn mở ca ngày nghỉ, giữ lần thực hiện thật vào ngày đóng, rollback và từ chối sửa thẳng lịch sử. Dữ kiện dịch vụ trong phép thử liên kết với PostgreSQL được cấp qua cổng thử. [Kiểm lịch](../../../tests/integration/oc07-calendar.test.ts) xác minh quyền, gửi lặp và xung đột.
- Nâng cấp chỉ ghi giá trị đang biết. Nếu đã từng đổi trước 087 và thiếu lịch sử hiệu lực, không gán cấu hình mới nhất ngược cho đợt cũ. Kỳ chưa có căn cứ trả `INVALID_PERIOD_POLICY`. Cần đối chiếu dữ liệu nguồn trước khi triển khai cho khách. Đã kiểm mô phỏng nâng cấp cấu hình đang ở bản 4 và rollback trên schema thử. Chưa đo cửa sổ khóa khi nâng cấp máy thật, chưa phục hồi bản sao của cơ sở.
- Phạm vi 4.43 là lưu và tra phiên bản. Trang đang chạy quản lý cấu hình và xem ví dụ. Chưa tích hợp quy trình tải tệp theo kỳ đầu cuối, kiểm giao dịch đồng thời khi xuất, hoặc gửi dữ liệu ra bên ngoài.

## Hiệu năng và hồi quy

PostgreSQL 18 thử, bảng tạm 50.000 phiên bản giả cách nhau một giờ, lấy 10 phiên bản 49.990–49.999. Kiểm cùng kết quả và thứ tự, chạy ANALYZE và EXPLAIN (ANALYZE, BUFFERS) trên truy vấn thật. Hai lượt trong giao dịch thử, hoàn tác sau đo.

| Trường hợp | Khối local hit | Truy vấn | Tổng dung lượng gồm chỉ mục | Ghi 50.000 dòng |
| --- | ---: | ---: | ---: | ---: |
| Chỉ PK | 736 | 18,748 ms | 4.186.112 byte | 105 ms |
| Thêm (effective_at, version) | 6 | 0,061 ms | 5.775.360 byte | 149 ms |

Chỉ mục hỗ trợ tìm ngược bản đầu và quét khoảng kế tiếp. Số đo một lần trên bảng tạm để so sánh chi phí, không phải cam kết thời gian trên VPS.

- `npm run typecheck`, `npm run lint`, `npm run web:build` đạt. Còn cảnh báo Vite với chỉ thị use client của thư viện.
- `npm test` đạt 488/488 trong 73 tệp. `npm run test:pg` đạt 168/168 trong 57 tệp trên clinicflow_test cô lập.
- Chrome SYS-01–35 đạt, gồm quyền, đăng nhập, đổi vị trí, SSE, lịch, nhật ký và thu hồi phiên.
- Bước tiếp theo 4.44 phân biệt xác nhận đã nhập phần mềm cũ với ghi thay. Giữ các phần tính công và vật tư đang tạm hoãn.
