# OC-07 · 4.37 · Xuất hồ sơ theo kỳ

26/12/2026 · Mốc trước thay đổi `30cb438` · [POS-26-S1 đến S3](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md#requirement-pos-26-xuất-hồ-sơ-theo-kỳ) · Dữ liệu giả.

## Căn cứ và giới hạn

- [Bản trích 5](../../requirements/oc07-2026-12-22/5.md), 41:15–43:00 đề cập hồ sơ tồn, 49:25–50:00 phân biệt mốc xuất và mốc rà bệnh, 56:10–59:00 cần danh sách đối chiếu, giữ giờ thực có căn cứ.
- Theo [W2, W3A và W9](../../requirements/oc07-web-review.md), phòng khám cấu hình kỳ, khởi tạo 7 ngày. Rà loại bệnh ngày 21 độc lập. Lưu tệp nội bộ không thay cho nhập liệu, tiếp nhận bên ngoài hoặc ra viện.
- Đối chiếu [Luật Khám bệnh, chữa bệnh hợp nhất](https://vanban.chinhphu.vn/?classid=2629&docid=220829&pageid=27160) và [hướng dẫn Điện châm, Quyết định 486/QĐ-BYT](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf#page=5) về hồ sơ và thông tin thực hiện. Kỳ 7 ngày là cấu hình của khách. Không tạo dịch vụ cho ngày vắng, tự đổi bệnh, chỉ định, giờ hoặc trạng thái chuyên môn để đủ kỳ.

## Kết quả tầng ứng dụng

[ClinicalRecordPeriods](../../../src/backend/application/use-cases/treatments/record-periods.ts) đọc theo người bệnh và đợt, tính ngày tại phòng khám, tách có mặt, dịch vụ thực và dữ liệu thiếu. [RecordExports](../../../src/backend/application/use-cases/reporting/record-exports.ts) lập danh sách kỳ đã đến hạn và kỳ cuối, kiểm quyền theo thao tác, phiên làm việc, phiên phục hồi và nội dung. Ghi tệp hoặc xác nhận cùng nhật ký trong giao dịch. [10 kiểm thử](../../../tests/unit/record-exports.test.ts) dùng kho tệp, nguồn dữ liệu, phân quyền và bằng chứng lưu giả lập.

| Tình huống | Mong đợi | Quan sát |
| --- | --- | --- |
| S1 · chạy bù, chạy lại, ngày 03 vắng | Không thêm dịch vụ, giữ cả hai buổi cùng ngày, tách phần thiếu | Đạt. Dữ liệu sau mốc xem được loại khỏi danh sách. Kỳ thiếu thông tin bắt buộc bị chặn khi tạo tệp |
| S1 · 7.000 ngày thực hiện | Không trùng hoặc thêm kỳ rỗng khi kết thúc đúng hạn | Đạt, 1.000 kỳ |
| S2 · đổi ngày thực hiện 07 thành 09 | Nhắc lại kỳ nguồn và đích, giữ nguyên kỳ cuối | Đạt. Số lần thực hiện của ba kỳ 01–07, 08–14, 15–17 đổi từ 7, 3, 2 thành 6, 4, 2 |
| S2 · tải và xác nhận bản cũ | Không mất nhắc, không sửa tệp gốc | Đạt. Tải lại giữ nguyên từng byte, từ chối xác nhận bản cũ. Xác nhận bản mới kỳ đầu chỉ xóa nhắc kỳ đầu |
| S3 · kết thúc ngày 17, ngắt khi tải | Kỳ cuối chỉ gồm 15–17, chưa ghi đã lưu khi thiếu xác nhận | Đạt. Lặp cùng lệnh trả đúng bản, không nhân tệp hoặc nhật ký xác nhận |
| S3 · sai người, đợt, phiên, thu hồi quyền, đổi dữ liệu khi tạo hoặc lỗi ghi nhật ký | Từ chối hoặc hoàn tác, không chốt nhầm | Đạt. Có kiểm cả tải lại, hủy yêu cầu và xác nhận |
| Liên quan S4–S5 · đổi cách tính, ngày chỉ khám | Giữ ranh giới đã xuất, hai buổi cùng ngày chỉ tính một ngày điều trị | Đạt trên dữ kiện giả. Phần lưu lịch và chính sách còn ở 4.43 |

## Kiểm giao diện hiện có

Vào **Hệ thống → Cấu hình nghiệp vụ → Kỳ xuất hồ sơ** bằng tài khoản Chủ thử. Chọn **Chỉnh kỳ xuất**. Kiểm thử quyền cấu hình tách khỏi quyền xuất hồ sơ. Ảnh chụp trang đang chạy trong Chrome, không phải bản thiết kế. Bảng ba kỳ trong báo cáo là đầu ra kiểm thử riêng của tầng ứng dụng.

| Ảnh | Thao tác và kết quả thực tế khớp mong đợi |
| --- | --- |
| settings, calendar | Xem cấu hình 7 ngày lịch, mở chỉnh. Ví dụ đến hạn ngày 07 với 7 buổi |
| invalid | Nhập 0, hiện lỗi và khóa lưu |
| treatment | Đổi thành 7 ngày điều trị thực. Ví dụ đến hạn ngày 08 với 8 buổi |
| confirm, saved | Mở xác nhận, lưu rồi đọc lại đúng cấu hình mới |

Chụp 6 trạng thái × 4 cỡ 1440×900, 1024×768, 390×844 và 320×680. Đối chiếu kích thước 24 ảnh. Tái hiện bằng Chrome có cửa sổ với `CLINICFLOW_BROWSER` trỏ đến Chrome, `CLINICFLOW_SHOTS` trỏ đến thư mục ảnh và `node --env-file=.env scripts/system-smoke.mjs --headed` trên CSDL thử cô lập. Không đưa tệp môi trường hoặc dữ liệu cá nhân vào Git.

## Hồi quy

- Node.js 24 · `npm run typecheck`, `npm run lint`, `npm run web:build` đạt. Vite còn cảnh báo chỉ thị `use client` của thư viện.
- `npm test` đạt 486/486 trong 73 tệp sau khi sửa lọc dữ liệu tương lai. `npm run test:pg` trên PostgreSQL 18 thử đạt 167/167 trong 57 tệp sau chạy lại. Lượt đầu có lỗi thời điểm hiệu lực chứng thư thử và ủy quyền trạm. Không nới kiểm tra xác thực.
- Chrome · `system-smoke` đạt SYS-01–35 sau khi cập nhật thao tác đổi vị trí và đăng xuất trên điện thoại qua menu tài khoản. Có kiểm SSE, xung đột khi sửa lịch, quyền và thu hồi.

**Giới hạn.** 4.37 là logic Application. Hồi quy PostgreSQL và Chrome kiểm chức năng đang có. Chưa nối kho tệp thật, bộ tạo tệp, xác nhận lưu thực, quyền cho tuyến HTTP hay màn danh sách mới. Tiếp theo kiểm 4.43 về phiên bản chính sách, 5.24 về giao dịch song song, 6.21 về quyền tải và 7.46 trên trình duyệt. Khi duyệt ảnh, cần phân biệt ngày lịch với ngày điều trị thực và việc lưu nội bộ với việc chuyển hồ sơ ra bên ngoài.
