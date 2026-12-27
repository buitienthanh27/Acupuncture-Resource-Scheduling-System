# OC-07 · 8.17 · Báo cáo và thay đổi cấu hình trên hai trạm

27/12/2026 · Chạy tại máy phát triển, chỉ dữ liệu giả. Trên `main` sau `fc8bdacc9dd56815eafe736509ee6ecf35112a11`, có thay đổi chưa commit. SHA-256 của mã và bộ thử theo `scripts/oc07-verify-local.mjs` là `4178933edd03db0dd985f8e1fd92a0c97ba5fe5b5a7201dbd5c70f2240a7d4fb`. Mã này không bao gồm tài liệu hoặc tệp phát hành.

**Kết luận** · Đã kiểm POS-23-S4 và LAN-04-S5 tại máy phát triển, đối chiếu thêm POS-32 và phần số lượt thực hiện của POS-22-S3. **Giữ mở 8.17**. Theo [kịch bản POS-22-S3](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md#scenario-pos-22-s3-bảy-trang-tính), còn cần đối chiếu Dashboard giá trị và Excel 7 trang khi bật hai công tắc tiền. Phụ thuộc 5.21, 7.37 và phần phân bổ đã hoãn. Chưa kiểm ví dụ 80.000 + 70.000 đồng. [Kiểm riêng 4 tổ hợp công tắc](../../../tests/unit/workflow-switches.test.ts) chỉ xác nhận quyền hiển thị trong miền nghiệp vụ. Báo cáo ra viện là phép kiểm bổ sung, không thay được báo cáo giá trị.

## Cách kiểm lại

Dùng PostgreSQL 18 thử theo [README](../../../README.md) và `npm run test:report-stations -- --headed`. Bỏ `--headed` để chạy nền. Lệnh dựng web và mở dữ liệu tạm. Đặt `CLINICFLOW_SHOTS` tới thư mục bằng chứng riêng nếu cần giữ ảnh và Excel mẫu. Bộ này cũng chạy trong `npm run verify:local`, bước `report-stations`. Không dùng tài khoản hay dữ liệu cơ sở thật.

- Windows, Node 24.21.0, npm 11.19.0, PostgreSQL 18.7, Chrome 159.0.8154.113. Hai phiên trình duyệt độc lập trên cùng máy, thêm một phiên API cùng tài khoản B từ trước thay đổi, không nhận SSE. Chưa kiểm hai thiết bị vật lý.
- [Kiểm giao diện và dữ liệu mẫu](../../../scripts/oc07-overview-smoke.mjs), [đối soát SQL, API, Excel và quyền](../../../scripts/demo/report-stations.mjs), [thủ thuật thứ hai chỉ trong dữ liệu thử](../../../tests/integration/fixtures/oc07-report-step.sql). Truy vấn đối chiếu đọc trực tiếp các đoạn thực hiện từ PostgreSQL. Ca báo cáo dựng sẵn trạng thái cuối, không thay kiểm thử luồng điều trị thực tế.
- Kết quả cục bộ của lần chạy có cửa sổ ở `tmp/ws-423-817headed.log` và `tmp/ws-423-817headed/`. Có 20 PNG, 2 Excel mẫu. Ảnh ứng dụng thực ở 1440×900, 1024×768, 768×1024, 390×844, 320×680 cho ba trang Báo cáo, thêm 5 ảnh trạng thái A/B ở 1440 và 1024. Không lưu trong Git.

## Kịch bản để duyệt

| Mở và thao tác | Quyền và kết quả cần thấy | Đã quan sát |
|---|---|---|
| Báo cáo → Dashboard vận hành, chọn ngày và Cơ cấu | Tách tỷ lệ sử dụng trong kỳ và giường tại thời điểm xem. Giữ chỗ không tính là đang điều trị | Trình duyệt kiểm 10 lượt và thêm 2 chỗ giữ. [Ca số chuẩn](../../../tests/unit/operational-kpis.test.ts) kiểm 1.476/1.800 = 82%, đang làm 7/9, giữ 1, vệ sinh 1, sẵn sàng 0. Thiếu mẫu số thì chưa đủ dữ liệu. Các số chuẩn thuộc bộ thử riêng |
| Báo cáo ngày → chọn ngày thực hiện → xuất | A là Chủ phòng khám, B là Điều phối trưởng. Một dòng mỗi lần thực hiện, đủ người và khoảng giờ | 1 người bệnh, 2 dòng, 3 lượt nhân viên. Lần đầu có bàn giao. Bộ dữ liệu còn 1 việc đang làm, được báo riêng và không xuất. Mã lượt, đợt, buổi, lần thực hiện và giờ từng người khớp nguồn. Giờ trong Excel theo Việt Nam |
| Bệnh nhân ra viện → chọn đợt → xuất | Cùng quyền báo cáo. Hoàn thiện hồ sơ chưa có nghĩa đã ghi ra viện | 1 đợt đang chờ, 1 buổi đã tính, ngày ra viện trống, 2 lần thực hiện khớp Báo cáo ngày và trang chi tiết của Excel |
| B mở Mô phỏng, nhập 7 lượt. A tắt rồi bật lại | Chỉ người có quyền sửa cấu hình được đổi. Khi tắt, không chạy thêm. Giữ dữ liệu trên trang | B sửa cấu hình bị từ chối 403. B chưa nhận thông báo vẫn bị chặn 403 khi gửi lệnh chạy. Gửi lại cấu hình cũ bị chặn 409. Nút chạy và đường vào từ Dashboard ẩn, ô nhập khóa. Bật lại, giữ 7, chạy lại thành công |
| A bỏ vai trò tại quầy của B, chỉ cấp Tiếp nhận. Kiểm tài khoản KTV riêng | Không được xem dữ liệu, tải tệp hoặc tạo biên nhận khi thiếu quyền | Chặn danh sách, chi tiết, KPI và Excel ở phiên B cũ, đăng nhập lại ở Tiếp nhận và ở KTV. Tải lại trang B không còn tên hay mã người bệnh. Số biên nhận giữ nguyên. A vẫn đọc và xuất đúng |

| Phiên bản bảng / cấu hình trong lần chạy | Đối chiếu thực tế |
|---|---|
| 12 / 1 | A và B cùng kỳ, cùng dữ liệu. 4 tệp có biên nhận đúng người, mã xuất, số dòng, revision và SHA-256 |
| 13 / 2 | Mô phỏng tắt. 4 tệp mới khớp phiên bản hiện tại, nội dung báo cáo không đổi |
| 14 / 3 | Mở lại Mô phỏng, B chạy thành công. Sau khi đổi quyền B, kiểm lại 2 tệp của A theo phiên bản tại lúc xuất |

Số phiên bản trên là kết quả một lần chạy, không phải hằng số kiểm thử. Lần chạy sau đọc lại phiên bản từ nguồn. Khi phát hành tệp ra viện, nhật ký chỉ giữ số lần thực hiện hợp lệ, không ghi mảng dữ liệu từng người. Xem [lượt rà riêng 9.2](oc07-local-review-92.md).

## Căn cứ và giới hạn

[Bản trích 5](../../requirements/oc07-2026-12-22/5.md) 26:40–28:15, 56:10–57:30 về đối chiếu tại quầy, chuyển dữ liệu và ngày ra viện. [Bản trích 2](../../requirements/oc07-2026-12-22/2.md) 03:55–05:05 nêu nhu cầu tổng hợp giá, chưa chốt bảng giá. Áp dụng quyết định ưu tiên bản local và hoãn tính công. Đối chiếu [Luật 15/2023/QH15, Điều 69](https://datafiles.chinhphu.vn/cpp/files/vbpq/2023/01/15-qh.signed.pdf) và [Thông tư 32/2023/TT-BYT, Điều 52 khoản 2](https://soytequangninh.gov.vn/upload/1002610/20240105/Thong_tu_32_2023_TT-BYT_Quy_dinh_chi_tiet_mot_so_dieu_cua_Luat_Kham_benh_chua_benh_df434dafab.pdf#page=41) về bảo mật và tính chính xác khi ghi nhận. Cách gộp dòng và giao diện là lựa chọn nội bộ. Không thay đổi chỉ định, giờ thực hiện, người thực hiện, ngày ra viện hay kết luận về thanh toán.
