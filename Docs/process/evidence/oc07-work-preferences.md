# OC-07 · 7.28 · Điều phối nhận việc và căn cứ đề xuất

26/12/2026 · Web · [POS-07-S3 và POS-19-S2](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Dữ liệu giả trên PostgreSQL 18 cô lập. Ảnh chụp từ bản web chạy trong Chrome.

## Căn cứ và ranh giới

- [Luật Khám bệnh, chữa bệnh 15/2023/QH15](https://vanban.chinhphu.vn/?docid=207396&pageid=27160) và [Quyết định 486/QĐ-BYT, quy trình Điện châm](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf) mục 5.1, 5.9, 6–7 là căn cứ rà người thực hiện, hỗ trợ và theo dõi. Bật nhận việc chỉ là lựa chọn điều phối nội bộ. Cơ sở phải đối chiếu phạm vi hành nghề, người thực hiện và nhân lực hỗ trợ cho từng kỹ thuật trước khi áp dụng. Tên vị trí KTV hay việc một người phụ trách các pha trên lịch không chứng minh đủ điều kiện hành nghề độc lập.
- Bản trích ngày 22/12, [tệp 5](../../requirements/oc07-2026-12-22/5.md) 37:30–39:35 và 43:00–44:15 về việc thực tế, phòng và nhân viên, [tệp 7](../../requirements/oc07-2026-12-22/7.md) 09:15–11:40 về phân biệt hướng dẫn với thực hiện. [Q04A, Q05A, Q83B, Q84, Q85B, Q86B, Q87A, Q88A](../../requirements/oc07-decisions.md) quyết định quyền chọn, giữ qua ngày và thứ tự ưu tiên.
- Lịch trống, năng lực, liên kết, tải, điều kiện lượt và nguồn lực được kiểm trước. Khi số lượt kịp ca và thời gian chờ ngang nhau, ưu tiên trọn lượt rồi ít đổi giữa các thủ thuật, sau đó theo chính sách người quen hoặc cân bằng tải. Giao diện dùng phương án máy chủ, không tự tính lại hay suy đoán tại sao một người cụ thể bị loại. Không thay cơ chế ký, đo, chỉ định hoặc thuật toán.

## Hướng dẫn duyệt từng màn hình

Mở web ở `/worklist` với vị trí tương ứng. Thứ tự dưới đây trùng báo cáo ảnh. Năm tình huống đầu có các cỡ 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680. Nhật ký có 1440 × 900 và 390 × 844.

| Vị trí và thao tác | Kết quả cần có và quan sát được |
| --- | --- |
| 1. Điều phối → Nhận việc. Gõ tên không dấu hoặc mã. Bấm từng công tắc, Space hoặc chạm. | CF7-T1 tắt khám, điều trị vẫn bật. Mục ngoài năng lực hiện dấu gạch. Có nhắc nếu thiếu liên kết tài khoản. Tìm sai có trạng thái rỗng. Escape trả focus về nút mở. |
| 2. Chọn lượt CF7-01 có đề xuất → Xem chi tiết → Vì sao đề xuất như vậy? | CF7-T2 được xếp từ thiết lập đến giám sát và thu máy. Khớp ID từng pha trên máy chủ. Enter mở phần giải thích. Khi phải chia, phân biệt đổi trong một thủ thuật và đổi giữa các thủ thuật. |
| 3. Tắt tiếp điều trị cho CF7-T1, đối chiếu sau khi mở ca ngày kế. | Cả hai vẫn tắt, nhân viên vẫn Đi làm và ra khỏi danh sách điều trị mới. CF7-04 giữ nguyên mã buổi, giường G01, giờ bắt đầu và trạng thái đang thực hiện. |
| 4. Tìm CF7-NEW ở ca mới. | Nhân viên mới có cả hai năng lực vẫn Nghỉ, cả hai lựa chọn tắt. Đổi lựa chọn của nhân viên đang nghỉ không tự đưa họ vào ca. |
| 5. Kỹ thuật viên → Giờ của tôi. | Xem hai mục đã tắt. Không có nút sửa nhận việc của Điều phối. |
| 6. Hệ thống → Nhật ký → Đổi nhiệm vụ khám và điều trị. | Tài khoản có quyền xem thấy người thao tác, vai trò, thời điểm, CF7-T1, phiên bản trước/sau, khám vẫn tắt và điều trị đổi từ bật sang tắt. |

## Kiểm tra tại máy chủ

- Dùng lệnh `WORK_PREFERENCES` trên `POST /api/v1/shift/current` trong ca còn hiệu lực. Cấu hình quyền theo vị trí Điều phối. Mẫu tùy chỉnh chưa có quyền không được dùng. Tiếp nhận không nhận danh sách lựa chọn và bị từ chối khi gửi lệnh. Không tự thêm quyền vào mẫu đã lưu.
- Khóa và kiểm lại trong giao dịch, dùng đúng phiên bản nhân viên, ca, cấu hình và mốc khôi phục. Chỉ cập nhật hai cột hiện có. Kiểm giá trị cũ và mới trên PostgreSQL 18, ghi nhật ký và làm mới phương án. Không cần migration. Gửi lặp cùng khóa và nội dung trả lại kết quả, đổi nhân viên trên cùng khóa bị từ chối. Từ chối sai năng lực, phiên bản cũ, ca cũ và trường thay đổi Đi làm ngoài hợp đồng.
- Gửi nhanh hai lần chỉ phát một lệnh. Nếu chưa rõ kết quả, giữ giá trị từ máy chủ và nhắc đối chiếu. Khi không còn cặp bàn và bác sĩ, giữ lượt chờ khám. Quầy vẫn phải xác nhận đo, bác sĩ xử lý khi cần, Điều phối không phân vượt điều kiện.

## Kiểm thử lại

- `npm run lint`, `npm run typecheck`, `npm run web:build` đạt. Build còn cảnh báo từ thư viện và kích thước gói. `npm test` đạt 462/462 trên 69 tệp. `npm run test:pg` đạt 166/166 trên 57 tệp. Rà thêm các ca trong `oc07-staff-priority.test.ts`, `work-preferences.test.tsx` và `oc07-web-access.test.ts`.
- Chrome có cửa sổ, chạy `node --env-file=.env scripts/oc07-clinical-smoke.mjs --workspace-readiness --headed` và lặp với `--touch-dispatch`. Hai lượt cuối đạt. Bài thử đợi lựa chọn bác sĩ hợp lệ xuất hiện sau khi tải lại, kiểm HTTP 200 khi giao khám. Cố định lịch đối chứng bằng cách tắt rồi bật nhận điều trị của T2 qua giao diện để tránh hòa theo ID ngẫu nhiên. Không sửa thuật toán để qua test.
- Chạy lại `system-smoke.mjs`, `oc07-board-layout.mjs`, `oc07-shared-calendar.mjs`, `oc07-team-smoke.mjs --room` trong `scripts/` đều đạt. Gồm lịch chung, tranh chấp, 9 giường, trạng thái giường, phòng đầy, phân quyền và nhật ký.
- Biến `CLINICFLOW_DB_PORT` trỏ tới cụm thử riêng, `CLINICFLOW_SHOTS` trỏ thư mục ảnh ngoài Git. Báo cáo cục bộ chứa 22 ảnh, kiểm giải mã cả 22, chuyển 6 tình huống, kích thước ảnh 390 × 844 khi xem gốc và không tràn ngang tại 390 px. Kiểm giảm chuyển động ở 320 px.
- Ca trước được giả lập đã hết hạn, mở ca sau bằng API thật và đối chiếu trên web cùng CSDL. Hồ sơ mẫu CF7-T1 được cấp năng lực thứ hai trong dữ liệu thử để kiểm tách hai lựa chọn. Chưa thử điện thoại vật lý, chuyển ngày theo đồng hồ thật hoặc dữ liệu phòng khám. Cần chủ dự án duyệt cách trình bày và nội dung giải thích.
