# OC-07 · 7.24 · Dừng lượt, rời máy và đính chính giấy

Ngày 25–26/12/2026. Kiểm trên thay đổi sau commit `b6c89c4`. Chrome có cửa sổ kết nối web local tới schema PostgreSQL thử cô lập. Tất cả hồ sơ là dữ liệu giả.

## Căn cứ và phạm vi

- [Bản trích 2, 00:00–02:30](../../requirements/oc07-2026-12-22/2.md) nêu luồng đến Hồ sơ và người hoàn thiện. [Bản trích 5, 22:45–24:05 và 56:10–57:30](../../requirements/oc07-2026-12-22/5.md) nêu công cụ hỗ trợ hệ thống đích, đánh dấu hoàn tất và xem ngày ra viện. [Bản trích 9, 05:55–11:35](../../requirements/oc07-2026-12-22/9.md) nêu đệm có cấu hình, thời gian máy, trực tiếp và chỉ định kết hợp. Lần này đối chiếu bản trích, chưa nghe lại âm thanh gốc.
- [Quyết định Q26–27, Q44, Q56–57](../../requirements/oc07-decisions.md) và [D07](../../requirements/oc07-brd-review.md) chốt chi tiết máy chung, bảo lưu, quyền sửa giấy và trách nhiệm của người được giao. Các bài mất phản hồi kiểm cách hệ thống thực hiện quyết định đó.
- [Đối chiếu YHCT Việt Nam](../yhct-vietnam.md) ghi các nguồn và giới hạn. Quyết định tính buổi là quy tắc vận hành nội bộ. Bài thử không chứng nhận phạm vi hành nghề, thay thế giấy cam kết từ chối, bệnh án hay xác thực thanh toán.

## Hướng dẫn duyệt theo màn hình

Ảnh 01–18 trong báo cáo gửi kèm được đánh số theo cùng thứ tự. Mỗi tình huống có ảnh 1440×900 và 390×844. Kết quả dưới đây là kết quả mong đợi đã quan sát trên Chrome với dữ liệu giả.

| Ảnh | Vị trí và đường vào | Thao tác | Kết quả và ràng buộc |
| --- | --- | --- | --- |
| 01–02 | Điều phối → Chi tiết giường đang điều trị | Dừng cả lượt → Bảo lưu → nhập lý do → xem lại và xác nhận | Cần quyền dừng riêng. Thiếu lý do thì khóa nút. Escape giữ nội dung. Mất phản hồi thì đối chiếu lại đúng lượt. Giữ công đoạn hoàn tất, dừng phần đang làm, hủy phần chưa làm, không tăng tiến độ, tính một suất ngày. |
| 03–04 | Thực hiện thủ thuật → Lượt chờ trả giường | Khi người bệnh đã rời giường, chờ hết đệm rồi chọn bắt đầu vệ sinh. Đủ thời gian mới xác nhận sạch. | Giữ giường trong suốt thời gian chờ. Sau xác nhận, giường sẵn sàng, đúng một nhật ký dừng, đợt thử còn 0 buổi đã tính. |
| 05–06 | Thực hiện thủ thuật → Xác nhận và đăng xuất | Kiểm giường, bệnh nhân, công đoạn và lý do nếu hoàn tất sớm. Thử thay đổi từ máy khác. | Khi phiên bản đổi, xác nhận cũ bị khóa. Đăng xuất riêng giữ công đoạn đang làm. |
| 07–09 | Màn rời máy → đăng nhập lại bằng tài khoản ban đầu | Đối chiếu biên nhận. Chỉ gửi lại nếu chưa ghi và việc thực tế đã xong. | Che nội dung, từ chối người sau đọc hoặc gửi hộ. Khi đã ghi, chỉ cho xem kết quả. Lỗi thu hồi phiên giả lập trả 503 và hoàn tác cả công đoạn, nhật ký, biên nhận trong giao dịch. |
| 10–12 | Điều phối → Giấy kết thúc đợt → Hồ sơ được giao | Tra mã, chọn đợt, ghi theo giấy, chọn người nhận. Người nhận mở hồ sơ và chọn Chỉ hoàn thiện. | Tách người ký và người nhập. Đợt kết thúc sớm giữ 6/15 buổi. Hoàn thiện riêng chưa tạo mốc ra viện. |
| 13–14 | Hồ sơ → Yêu cầu sửa | Ghi sai lệch và lý do. Điều phối đối chiếu bản gốc rồi gửi sửa. Hồ sơ so sánh và xác nhận. | Chặn ghi ra viện khi chờ sửa hoặc chờ kiểm. Bản cũ vẫn đọc được. Từ chối người không được giao. |
| 15–16 | Điều phối → Giấy kết thúc đợt | Khi mất phản hồi, bấm Kiểm tra bản đã lưu ở thanh thao tác. | Nếu chưa ghi, giữ bản nhập. Nếu đã ghi, hiển thị chờ kiểm và không gửi lần hai. |
| 17–18 | Hồ sơ → Đợt đã ra viện → Lịch sử hồ sơ | Đối chiếu các trường thay đổi, xem bản đã kiểm và kiểm bản mới. | Không ghi ra viện lần hai. Kiểm trong CSDL còn ba phiên bản, hai bản đầu nguyên vẹn, giữ người và thời điểm hoàn thiện, ra viện cùng số buổi. |

Điểm cần chủ dự án duyệt là cách gọi “bảo lưu”, cách nhận biết lần gửi chưa rõ kết quả và việc tách “hoàn thiện” khỏi “ghi ra viện”. Trước khi dùng thật cần người phụ trách chuyên môn đối chiếu quy trình kết thúc thủ thuật an toàn, chứng từ đi kèm và phạm vi người trực tiếp thực hiện.

## Liên kết với OpenSpec

| Kịch bản | Thao tác và kết quả cần đạt |
| --- | --- |
| POS-13-S3 | Điều phối có quyền mở chi tiết giường và chọn dừng bảo lưu, nhập lý do, xem lại hệ quả. Escape đóng xác nhận và giữ lý do. Nếu yêu cầu chưa tới máy chủ, đọc lại lượt rồi mới gửi tiếp. Nếu mất phản hồi sau khi đã ghi, chi tiết giường phản ánh trạng thái bảo lưu từ máy chủ. KTV chờ hết thời gian đệm rồi ghi rời giường, chờ đủ giờ vệ sinh rồi xác nhận sạch. |
| POS-14-S1 và LAN-03-S4 | Đăng xuất riêng giữ công đoạn đang làm. Thay đổi phiên bản từ máy khác khóa bản xác nhận đã mở. Khi mất phản hồi, giao diện che dữ liệu và hướng dẫn tài khoản ban đầu đăng nhập lại để đối chiếu. Người kế tiếp không thấy thông tin hay gửi lại lệnh. Thử ngắt trước ghi, mất phản hồi sau ghi và lỗi thu hồi phiên. |
| POS-15-S5 | Gửi đính chính có lý do và đã đối chiếu giấy gốc. Khi mất phản hồi, thanh thao tác hiện nút Đọc lại bản đang lưu. Nếu chưa ghi, bản nháp và lý do còn để người dùng đối chiếu. Nếu đã ghi, hiển thị bản hiện hành chờ Hồ sơ kiểm lại. Trước ra viện phải kiểm phần sửa. Sau ra viện, kiểm bản mới và giữ nguyên người, mốc ra viện và các phiên bản trước. |

## Đối chiếu dữ liệu liên quan

| Nghiệp vụ | Ràng buộc khi lưu | Điểm đã đối chiếu |
| --- | --- | --- |
| Dừng | [040](../../../src/backend/infrastructure/database/migrations/040_treatment_execution.sql) buộc cặp lượt và chỉ định của buổi cùng thuộc một lượt. Công đoạn thuộc buổi. [Đường đọc Điều phối](../../../src/backend/infrastructure/repositories/clinical/flow.ts) khớp cả mã đợt và mã bệnh nhân. | Trước và sau mất phản hồi, kiểm phiên bản, công đoạn đã xong, trạng thái giường, suất ngày, số buổi của đợt và số bản ghi WEB_INTERRUPT. |
| Rời máy | [079](../../../src/backend/infrastructure/database/migrations/079_completion_exit.sql) liên kết biên nhận với tài khoản và nhân viên, tách lệnh chờ khỏi thời điểm đã ghi. Phạm vi phiên và người tra biên nhận được kiểm tại dịch vụ. | Tài khoản khác bị từ chối, phiên khác của cùng tài khoản còn hiệu lực. Khi đã ghi, lệnh chờ được xóa và có một nhật ký WEB_COMPLETE_STEP. |
| Giấy kết thúc | [080](../../../src/backend/infrastructure/database/migrations/080_course_closure_documents.sql) dùng khóa đợt và số phiên bản, khóa ngoại ghép lượt và đợt. Tách người ký, người ghi và người kiểm. Bản đính chính cần lý do, mốc kiểm không trước mốc ghi. | Kiểm lỗi ngày ký tương lai, trả giấy, lặp cùng khóa, dùng lại bản cũ, trước và sau ra viện. Phân biệt xác nhận đã kiểm với quyền ra viện. |

## Cách triển khai

- Dùng cùng chi tiết giường cho các thao tác theo lượt. Nút dừng dùng quyền hiện có và không phụ thuộc việc KTV đã tạo báo cáo. Màn Điều phối đọc kết quả dừng từ máy chủ. KTV thấy thời điểm còn vướng đệm dựa trên khoảng giữ nhân viên của công đoạn thực tế. Quyết định cuối về vệ sinh vẫn được kiểm trên máy chủ.
- Đối chiếu giấy kết thúc đọc lại đúng đợt bằng API hiện có. Yêu cầu đọc bị hủy khi đổi đợt hoặc rời trang. Bản cũ mất hiệu lực khi phiên bản đổi. Trạng thái mất phạm vi quyền gỡ nội dung đợt.
- Giữ các thành phần và cấu trúc hiện hành theo ShopeeClone. Component dừng đặt trong `components` với `index.ts`, trạng thái đọc giấy đặt trong `hooks`, dùng API và client chung. Dùng các nút, xác nhận và ngăn chi tiết đã có. Không thêm endpoint ghi.

## Chạy lại

Kết quả dưới đây là mốc ban đầu. Xem [kiểm thử sau khi chuẩn hóa nhập nhanh và thông báo](oc07-quick-fields.md) cho bản hiện tại.

Typecheck, lint, kiểm kiến trúc và build web đạt. Build còn cảnh báo chỉ thị `use client` từ thư viện. Đạt 447 kiểm thử unit, HTTP, frontend và 165 kiểm thử tích hợp PostgreSQL. Đã chạy lại các bài bàn giao, rà lại phần điều trị sau ra viện, hoàn thiện và ra viện trong cùng giao dịch, cùng các bài UX 7.20–7.22.

Trong một lần chạy đồng thời với Chrome, một lệnh tranh chấp giường của bài nâng cấp 040 không trả mã xung đột như mong đợi. Chạy riêng bài này đạt, chạy lại cả 57 tệp PostgreSQL đạt 165/165. Không thay điều kiện kiểm tra 49 lệnh thua và đúng một lượt giữ giường. Chưa kết luận nguyên nhân của lần lỗi đó.

Dùng cấu hình `clinicflow_test` theo [README](../../../README.md), cổng thử lần này là 55441. Đặt `CLINICFLOW_SHOTS` tới thư mục riêng để lưu ảnh.

```powershell
npm run web:build
node --env-file=.env scripts/oc07-clinical-smoke.mjs --interrupt-workspace --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --shared-exit --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --paper-closure --headed
```

Đạt cả ba kịch bản Chrome có cửa sổ. Kiểm thêm POS-13-S3 ở Chrome nền sau khi đồng bộ bài thử với phản hồi hoàn tất pha và dữ liệu mới trên trạm Điều phối. Truy vấn kiểm nhật ký so sánh đúng kiểu mã dạng chữ với mã lượt chuyển sang chữ. Kết quả đúng một WEB_INTERRUPT.

Bài thử rà bố cục ở 1440×900, 1024×768, 390×844 và 320×680 tùy màn. Báo cáo kèm theo có 18 tình huống, 36 ảnh đã kiểm mở được trong Chrome. Cảm ứng được mô phỏng bằng Chrome. Phần xác nhận tại cơ sở và điện thoại thật nằm ngoài lượt kiểm này.
