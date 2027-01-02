# OC-07 · Kiểm lại phát hiện sau mốc 4af491d

Đợt tiếp theo đã [kiểm và cải tiến FIND-003, 006 và 019](oc07-4af491d-ktv-w9-priority.md). Nhận xét bên dưới giữ nguyên theo thời điểm kiểm lần đầu.

**02/01/2027 · Bản làm việc local, dữ liệu giả.** Đọc cùng [sổ 22 phát hiện gốc](../../audit/full-project-review-2027-01-02/12-FINDINGS-AND-BUG-BACKLOG.md) và [bằng chứng phiên quản lý, điều phối](oc07-4af491d-management-dispatch.md). Kết quả này không thay thế bộ ảnh, số liệu hay đánh giá ở lần đo ban đầu. Giữ 218/260 mục OpenSpec. Chưa nghiệm thu hiện trường.

## Ca để chủ dự án kiểm lại

| Màn hình và quyền | Cách kiểm | Kết quả thực tế khớp mong đợi |
| --- | --- | --- |
| Bàn khám · FIND-007 | Trong đơn CF7-01 chọn nhóm chính đã cấu hình, gói có cặp Điện châm và Cứu, thêm Xoa bóp sau cặp rồi xem trước khi ký | Tên hai thủ thuật kết hợp và thứ tự cả ba hiện trong hộp ký. Chỉ cặp có hướng, liền nhau, khớp phiên bản và được bác sĩ chọn mới có hiệu lực. Chặn đảo chiều, đổi nhóm hoặc đặt Xoa bóp xen giữa. |
| Điều phối · POS-29-S11/S12 | Mở đề xuất cùng bệnh nhân, cùng giường khi còn 55 phút. So với thời lượng tuần tự tính từ dữ liệu mẫu | 48 phút thực hiện và 2 phút vệ sinh, tổng 50 phút so với 66 phút tuần tự. Giữ tải giám sát, đệm và thời gian di chuyển máy. Một KTV đủ năng lực được ưu tiên khi kết quả phục vụ ngang nhau. Vẫn xét người thứ hai hoặc lịch tuần tự khi cần. |
| KTV · POS-29-S2/S13 | Chạy lần lượt thiết lập, máy, Cứu, thu máy và Xoa bóp. Thử bắt đầu trước đệm và thu hồi quy tắc sau khi phân | Chỉ chấp nhận Cứu trong cửa sổ hợp lệ. Không kết thúc máy khi Cứu còn chạy. Đợi hết đệm của công đoạn kết thúc thực tế sau cùng trước Xoa bóp. Kết thúc đủ 5 công đoạn mới chờ vệ sinh. Từ chối bắt đầu theo quy tắc đã bị rút. |
| Bàn khám → Hồ sơ · FIND-004, W5A/W9 | Chọn bác sĩ kiêm nhiệm được giao POS15-SEPARATE, chuyển từ Bàn khám sang Hồ sơ khi tắt phòng riêng | Ở Bàn khám được kiểm và hoàn thiện theo quyền. Chuyển sang Hồ sơ mới có tác vụ giao nhận khi có quyền tương ứng. Không trả ghi chú chuyên môn, quyết định hoặc tóm tắt lâm sàng qua nhánh giao nhận. Quyền xác nhận đơn lẻ không mở danh sách. |
| Hồ sơ · POS-18-S4/S5, POS-26 và POS-30 | Mở Sao chép dữ liệu rồi Đối chiếu kỳ. Thử ca chưa có dữ liệu, rút quyền và bàn giao cho tài khoản khác | Trong ca Chrome, Thủ thuật chỉ đọc, Thời gian được xem và xác nhận, Mã nhân viên ẩn. Có quyền xem kỳ, không có quyền xuất. Không có thủ thuật hoàn tất thì báo trống cho người được phép. Truy cập chi tiết bằng phiên cũ bị từ chối sau bàn giao. Chưa có đích thật xác nhận đã lưu. |

Mỗi đơn vẫn chỉ lưu một cặp ký. Không tự đổi thứ tự chỉ định, bỏ qua chống chỉ định hoặc tự kết thúc theo đồng hồ. Thử đơn có phần đứng trước và sau cặp, có khám và di chuyển máy bằng kiểm thử miền. Ca 10 nhân viên với ngân sách thử nhỏ đã tái hiện tình trạng chọn hai người do duyệt hết các phương án chuyển người ngay khi máy chạy. Thử mốc hết đệm của người thiết lập trước đã khắc phục ca này, vẫn giữ mốc bắt đầu máy cho phương án khác.

## Kết quả kiểm

- `npm test` đạt **698/698** trong 94 tệp. TypeScript, ESLint, ranh giới kiến trúc, Prettier trên TS/CSS thay đổi và bản dựng web đạt. Vitest gọi trực tiếp bỏ qua bản sao trong `tmp/**` (FIND-022).
- **66/66 ca riêng biệt** trong 5 bộ PostgreSQL 18, kiểm theo nhóm. Nhóm 13 có cả bốn biến thể POS-29-S2. Lượt bổ sung 62 loại bốn ca đó, trùng chín ca đã chạy. Kiểm lại riêng năm ca W9/4.41 sau khi phân biệt chưa có dữ liệu và thiếu quyền. Các bộ gồm `oc07-web-access`, `scheduling-contention`, `execution-midnight`, `discharges` và `daily-executions`. Kịch bản thu hồi quy tắc hoàn nguyên dữ liệu thử sau ca để không ảnh hưởng ca kế.
- 21 biến thể điều phối, gồm S09A và S09B. Không phát hiện vi phạm ràng buộc trong phép đo. S01–05 đạt 36/36 mỗi biến thể, S10 đạt 60/60. S16, S18, S19, S20 còn lượt chưa xếp. OPT-2 đạt 50 phút, OPT-4 vẫn có đánh đổi tổng chờ 6 phút so với 2 phút nếu lùi lượt ưu tiên. Không tự đổi ưu tiên và không tuyên bố tối ưu toàn cục.
- Chrome 159 chạy hai luồng trên 1440×900, 1024×768, 390×844 và 320×680, tạo 24 ảnh thao tác. Mẫu 12 màn hình × 7 cỡ bổ sung 768×1024, 1366×768 và 1920×1080. Kiểm đúng vị trí Bác sĩ sau khi chọn Bàn khám. Đã kiểm CSRF, phiên sau đăng xuất và đổi người giữa các tab, ACL của nhật ký và bảng ảnh, 62 bảng và 6 ràng buộc loại trừ.
- **FIND-020.** Khi dùng chuột, trong 48 khung rộng đến 1024 px, số lần đo điều khiển dưới 44×44 px giảm từ 104 trên 24 khung xuống 0. Ở 36 khung desktop rộng hơn vẫn có 210 lần đo dưới 44 px trên 30 khung, giữ mật độ cho chuột. Mô phỏng con trỏ cảm ứng không phát hiện điều khiển dưới 44 px trong 84 khung. Cả hai bộ đều không tràn ngang cấp trang. Phép đo xét các nút, liên kết, input, select và tab hiển thị trong những trạng thái đã mở, không thay kiểm chạm trên thiết bị thật.
- Chín tệp CSV của đợt audit đã kiểm đủ cột từng dòng. Khớp lại REQ-04, REQ-16 và tổng số trong tài liệu truy vết. Giữ phân loại lịch sử riêng. Kết quả mới được ghi dưới `tmp/oc07-audit/`, không ghi đè bản gốc.
- `openspec validate --all --strict --json --no-interactive` đạt 12/12. Schema `intent-driven` và `openspec doctor` đạt.

## Chạy lại

Dùng Node 24, PostgreSQL 18 trong `tmp/pgsql/bin` hoặc `CLINICFLOW_DRILL_BIN`, Chrome và dữ liệu giả. Chạy từ gốc dự án. Hai lệnh smoke dùng cấu hình DB thử riêng theo README. Không dùng DB thật.

```powershell
npm.cmd run web:build
$folder = 'Docs/audit/full-project-review-2027-01-02/evidence'
node "$folder/scheduling-audit-benchmark.mjs"
node "$folder/run-live-audit.mjs" --ui-only --headed
node "$folder/run-live-audit.mjs" --ui-only --headed --touch
node "$folder/run-pg18-suites.mjs"
$env:CLINICFLOW_SHOTS = 'tmp/oc07-4af491d-review'
node scripts/oc07-clinical-smoke.mjs --multi-order --headed
node scripts/oc07-clinical-smoke.mjs --record-recheck --midnight --delivery-grants --dual-delivery --headed
```

## Căn cứ và việc chờ

- [Bản trích tệp 5 ngày 22/12](../../requirements/oc07-2026-12-22/5.md), 26:40–28:15, 37:30–40:00 và 50:00–52:35 nêu đối chiếu, chỉ định và giảm nhập lại. [OC-07](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) quy định W5A, W7A, W9, POS-18, POS-26, POS-29, POS-30. Cặp minh họa và thời lượng là dữ liệu thử của dự án.
- Đã sửa dẫn chiếu [văn bản hợp nhất Luật Khám bệnh, chữa bệnh](https://vanban.chinhphu.vn/?docid=220829&pageid=27160) và lưu ý [Quyết định 2149/QĐ-BYT](https://ttytpleiku.gialai.gov.vn/Document/Details.aspx?id=MzY%3D) khi đọc 486/QĐ-BYT. Phạm vi hành nghề, quy trình và điều kiện giám sát phải do cơ sở xác nhận. Không suy ra cho phép chồng kỹ thuật từ tên bệnh hay vai trò phần mềm.
- FIND-001A, 002, 010, 016 đã có kiểm local ở đợt trước. Với 003, 005, 006, 008, 009, 011–015, 017–019, 021, giữ các lựa chọn đang áp dụng. Cần mẫu đích W9, kiểm thao tác KTV, thiết bị và quyết định về quyền, quy trình, ưu tiên hoặc kiến trúc trước khi thay đổi phần liên quan. Không tự mở quyền quản lý kiêm chuyên môn, bỏ xác nhận từng trường, nới yêu cầu chứng thư hay thu thập thêm dữ liệu.
