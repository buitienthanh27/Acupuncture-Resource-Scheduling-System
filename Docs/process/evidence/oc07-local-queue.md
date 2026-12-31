# OC-07 · 73 mục còn mở trước khi xét phát hành

Cập nhật ngày 31/12/2026. [Rà đủ 73 mã tại 60a7d85, kiểm thêm 8.8, 8.10 và 8.24](oc07-60a7d85-local.md). Chuyển [8.8](oc07-onedrive.md) từ phần hoãn sang nhóm hạ tầng chờ kiểm OneDrive của tổ chức. Tổng số mục đang mở giữ nguyên.

[Phạm vi đợt đầu](../oc07-first-release.md) · `npm run review:scope` đối chiếu các mã còn mở với [sổ hiện trường](oc07-onsite-remaining.md) và [17 mã hỗn hợp](oc07-mixed-audit.md). [Bằng chứng db628c4](oc07-db628c4-local.md).

Đối chiếu [tasks.md](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) sau mốc [0145509](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/014550933262db3f0dfa70bbba9358674321f005) ngày 30/12/2026. Có 187/260 mục đã đánh dấu, gồm [7.55](oc07-paper-preflight.md), [7.56–7.59 kiểm ngày 30/12](oc07-p1-web.md) và [7.60 giữ chỗ chuyển giường](oc07-transfer-hold.md). [14 quyết định A](../oc07-gates-local.md) đã được chốt. Hoàn thành rà chuyển tiếp 1.7–1.10 và duyệt 1.12 theo nhóm local. [Bằng chứng](oc07-gates-checks.md) và [phiếu diễn tại cơ sở](oc07-gates-trial.md). Mỗi mã còn mở xuất hiện một lần theo điều kiện chính cần bổ sung. Xem [hồ sơ kỹ thuật 9.4](oc07-94-local.md) và [phạm vi đợt đầu](../current.md#oc07-local-first).

[Tách riêng các mục cần hiện trường](oc07-onsite-remaining.md) · **34 mục** chờ bằng chứng, hạ tầng hoặc kiểm thực tế. **3 mục** thuộc các cổng phát hành. **19 mục** hoãn toàn phần. **17 mục** có cả phần đang áp dụng và phần hoãn. Đếm theo đầu việc, không dùng làm tỷ lệ sẵn sàng phát hành.

| Nhóm | Mã | Việc cần làm để nghiệm thu |
| --- | --- | --- |
| Đã kiểm local | 5.3 | Đã chốt bản local. Còn duyệt G3 cho manifest và bộ nâng cấp đích. [Đã thử hai đường cài, hoàn tác, khôi phục trước nâng cấp và hai bản sao web](oc07-53-upgrade-restore.md). |
| Cần bằng chứng | 1.2, 1.6 | Đã chọn giả định 20 phiên và 120 lượt/ngày. Chờ số máy, ngân sách, người trực, đo thăm dò trên mạng đích và duyệt ngưỡng trước lượt nghiệm thu riêng. |
| Cần bằng chứng | 1.3, 1.4, 1.5, 1.13, 1.19 | Diễn lại quy trình kiêm nhiệm, dùng sổ, sai lệch từng buổi, dữ liệu thiếu, mốc khám và lịch nghỉ với đúng người làm. |
| Cần bằng chứng | 1.11 | Đã chốt trạng thái từng ADR. Chờ thử chứng thư trên hai thiết bị, hai mạng, đối chiếu migration và cấu hình đích trước khi đồng bộ bản chuẩn. |
| Cần bằng chứng | 1.16 | Đã có nguyên tắc tệp và bằng chứng Excel local. Kiểm mẫu ẩn danh, hai trạm, thời điểm nhận tệp, thu hồi và nhắc xuất lại. |
| Ghép phần hoãn | 1.14, 8.15 | [Sao chép và đối chiếu thủ công](oc07-legacy-clipboard.md) theo W9 vẫn cần kiểm ở đầu nhận thực tế. Chỉ thử bằng dữ liệu giả. Hoãn đầu đọc và chính sách ảnh. |
| Ghép phần hoãn | 5.14, 6.15 | [Migration 071](../../../src/backend/infrastructure/database/migrations/071_patient_identity.sql), [kiểm quyền nhận diện](../../../tests/integration/oc07-web-access.test.ts), [quyền theo dõi đợt](oc07-course-tracking.md) và [giao tệp](oc07-workbook-access.md) có thể kiểm riêng. Phần ảnh chưa mở. |
| Ghép phần hoãn | 1.17 | [Kiểm POS-19-S3](../../../tests/unit/oc07-staff-priority.test.ts) về số lần đổi nhân viên vẫn áp dụng. ADR-0005 và POS-21-S6 về phân bổ tiền giữ hoãn. |
| Đã hoãn | 4.27, 7.36 | Hoãn QR và ảnh căn cước đến khi có mẫu giả, máy quét, quyền và thời hạn giữ. Phần nhập tay và quyền xem đợt không phụ thuộc ảnh. |
| Đã hoãn | 1.15, 2.19, 2.20, 2.21, 3.7, 3.8, 4.30, 4.31, 4.32, 4.33, 5.19, 5.20, 5.21, 6.17, 7.27, 7.37, 7.38 | Đợt sau mới chốt giá, công, phân bổ, sửa giá, đối soát tiền và tệp giá trị. Không cộng tiền vào báo cáo vận hành. |
| Ghép phần hoãn | 4.42 | [Thủ thuật theo nhân viên, tải hướng dẫn và đếm đúng khi bàn giao](oc07-442-reporting.md). Giá máy và trường hợp thiếu giá thuộc đợt sau. |
| Ghép phần hoãn | 1.20, 4.35, 5.24, 6.18, 6.21, 7.40, 7.42, 7.46, 8.18, 8.20 | Giữ bằng chứng riêng cho chồng pha, công tắc, kỳ, thu hồi quyền, khôi phục và báo cáo hoạt động. Còn phần giá, phân bổ hoặc ảnh. 1.20 và 8.20 cần mẫu đối chiếu từ cơ sở. |
| VPS và phục hồi | 8.8 | [OneDrive Microsoft 365 tổ chức](oc07-onedrive.md). Cần kho thử riêng và đối chiếu trên đầu nhận thật. |
| VPS và phục hồi | 1.18, 8.1, 8.2, 8.3, 8.4, 8.6, 8.7, 8.21 | Đã [kiểm mTLS từ một PC qua Internet](oc07-94-vps.md#kiểm-vps-thử-qua-internet--29122026) trên máy dùng chung. Chờ máy và hai mạng đích để kiểm cài, nâng cấp, quay lui, khởi động lại, HTTPS, gia hạn, API và SSE. Không restart host có Transport. |
| VPS và phục hồi | 8.9, 8.10, 8.22, 8.23, 8.24 | Đã [thử trên NVMe PC](oc07-write-load.md). Hoãn SSD riêng theo yêu cầu của chủ dự án. Còn diễn tập với chủ giữ khóa và máy phục hồi riêng. Đo cron qua nửa đêm, chạy bù, WAL, hai bản tốt, dung lượng, RPO và RTO đến lúc đối chiếu xong. |
| Ghép phần hoãn | 8.17 | [Đã kiểm hai phiên](oc07-report-stations.md) trên báo cáo vận hành, ngày và ra viện. Chờ POS-22-S3 về báo cáo giá trị bảy trang, cùng 5.21 và 7.37. |
| Thiết bị và UAT | 6.11, 7.41, 8.13, 8.16, 8.19, 8.25 | [Đã kiểm thu hồi quyền, lệnh đang chờ và máy chung trên PC](oc07-station-rights.md). Cần hai thiết bị đích và trạm dùng chung với dữ liệu giả. Kiểm thu hồi, mất Internet trước và sau ghi, tranh chấp và trạng thái sau tải lại. |
| Thiết bị và UAT | 8.11, 8.12 | [Đã thử 20 phiên](oc07-gates-checks.md), [ghi đồng thời trên VPS](oc07-write-load.md) và [đo riêng SSE, che dữ liệu](oc07-station-rights.md). Đo lại độ trễ và tài nguyên theo hồ sơ tải được chốt sau thăm dò 1.2 và 1.6. |
| Thiết bị và UAT | 8.14, 9.3 | Đại diện sáu vị trí diễn lại ca khám và ngoại lệ trên bản được chọn. Người phụ trách ký kết quả của chính họ. [Bốn ca 9.3 và phiếu ghi kết quả](oc07-93-uat.md). |
| Phát hành | 9.4, 9.5, 9.6 | Rà G5 đúng phiên bản đích trước khi G6 quyết định phát hành theo bằng chứng. Khi có quyền triển khai riêng mới chuyển dữ liệu và thử từng vai trò sau phát hành theo G7. |

## Phần đã bổ sung sau rà soát

[Kiểm bổ sung 8.16, 8.17 và 8.25 trên máy thử](oc07-816-817-825-local.md) · 30/12/2026. Đối chiếu tab cũ, Excel KPI theo phiên bản và nhóm điều phối sau khi một quầy đã giữ giường. Giữ nguyên các điều kiện còn thiếu trong bảng trên.

- [1d81fdb · G5 sạch 28 bước và gói GitHub](oc07-1d81fdb-local.md). Sau mốc đó, bổ sung kiểm giao ngày khi cron và chạy bù cùng hoạt động. Cần kiểm lại trên môi trường đích.

[28 bước G5 và kiểm phục hồi riêng](oc07-e5d1e4e-regression.md) · Bổ sung kiểm sổ, đầu ca, chuyển ngày, hồ sơ, ba kỳ và W9 trên máy thử. Cần đúng phiên bản và đủ bằng chứng hiện trường trước 9.4.

[8eaeef3 · Gói GitHub, sao lưu và đổi quyền Điều phối](oc07-8eaeef3-local.md) · 18 bước trên bản sạch, đối chiếu đúng gói và 73 mã. Bổ sung kịch bản tự động trên máy thử. Giữ phân nhóm và các điều kiện nghiệm thu bên dưới.

[Đối chiếu gói G5 và phục hồi trên máy thử](oc07-899cc62-local.md) · bản sạch 899cc62, bản dựng độc lập, kiểm tệp trước công bố và hai lần phục hồi bằng WAL. Chưa thay thế diễn tập thực địa.

[Kiểm lại G5 trên 003ab7c và chuẩn bị 9.4](oc07-003ab7c-local.md) · 17 bước, dựng đối chứng, kiểm mã công việc, 8.25 qua Danh mục và 8.15 trên phần sao chép thủ công.

Ngày 29/12, chuyển 1.14, 1.17, 5.14, 6.15 và 8.15 sang nhóm ghép phần hoãn theo từng mã kịch bản. Giữ nguyên phạm vi chức năng và 73 ô chờ. Chưa dùng bằng chứng hai phiên Chrome trên cùng máy để xác nhận các ca tại cơ sở.

[Diễn tập trên PostgreSQL 18](oc07-web-pitr.md) bao gồm quay lui 8.4 trước ghi mới và đối chiếu các thay đổi ở 8.5, 8.10, 8.23 và 8.24. Hai bản nền phải độc lập khôi phục được bằng WAL. Không lấy riêng kết quả trên máy phát triển để ký nghiệm thu máy đích. Giữ 8.4 cho phiên bản đích và kiểm chặn mọi máy ghi, 8.10 cho OPS-05 đến khi an toàn, 8.23–8.24 cho cron, lưu độc lập và phục hồi trên máy thứ hai. Các mã trong bảng không trùng nhau.

[Kiểm 8.3, 8.16, 8.25 và chuẩn bị 9.4](oc07-stations-g6.md) bổ sung bằng chứng hai phiên trên cùng máy và đối chiếu gói G5. Vẫn cần đối chiếu trực tiếp hai thiết bị, máy chủ ngoài, người dùng và quyền triển khai theo từng cổng.

## Phân loại 73 mục theo điều kiện còn thiếu

**187/260 đã hoàn tất.** [Danh sách riêng cho hiện trường và các phần còn làm được trên máy](oc07-onsite-remaining.md). Đã chuyển 4.42 sang nhóm ghép vì POS-31 còn phần thống kê vận hành độc lập với số tiền. Giữ nguyên trạng thái mở cho đến khi đủ điều kiện từng mã.

- **36 mục liên quan đến phần hoãn** gồm 19 hoãn toàn bộ và 17 ghép phần đã kiểm với yêu cầu còn hoãn. Chỉ kiểm phần đang mở khi có thay đổi liên quan.
- **34 mục cần điều kiện thực tế** gồm 10 mục chờ bằng chứng hoặc duyệt bản đích (kể cả 5.3), 14 mục máy chủ và phục hồi, 10 mục thiết bị, tải hoặc nghiệm thu của người dùng.
- **3 mục phát hành** gồm 9.4–9.6. G5 đạt là một phần của 9.4. Không tự quyết định G6, chuyển dữ liệu hoặc ký nghiệm thu.

Khi sửa một lỗi, chạy ca tái hiện và hồi quy liên quan. Gom kiểm G5 đủ 28 bước theo commit ứng viên sạch hoặc yêu cầu cụ thể. Dùng lại biên bản khi cùng mã, môi trường và phạm vi kiểm. Chỉ tạo báo cáo ảnh mới khi đổi giao diện hoặc cần đối chiếu hình ảnh. Ghi kết quả mới và điều kiện còn thiếu, tránh lặp lại kiểm thực địa bằng mô phỏng.

## Thứ tự tiếp theo

**29/12/2026 · Chủ dự án cho ghi nhận việc cần hiện trường để làm sau.** Tiếp tục kiểm tra được trên máy bằng dữ liệu giả. Xem [kết quả G2, G3, G6 và danh sách hẹn lại](oc07-5004b99-local.md). Mã có phần hoãn chỉ được kiểm phần đã mở.

1. Trên local, kiểm quy trình sổ, chuyển ca, thời điểm chốt, quyền từng trạm và phục hồi. Đối chiếu đúng gói GitHub với bản G5 sạch mỗi khi đổi bản dự kiến bàn giao.
2. Khi có lịch tại cơ sở, dùng [phiếu G2](oc07-record-recheck.md), [phiếu hai ca và hai lần đo](oc07-gates-trial.md) và [bốn ngoại lệ](oc07-93-uat.md). Chỉ ghi kết quả do đúng người thực hiện. Kiểm máy, mạng, tải, bản sao và cấu hình trên môi trường riêng.
3. Chỉ trình 9.4 quyết định khi đủ căn cứ cho bản đã chọn. Giữ riêng 9.5 và 9.6. Không cắt chuyển trên máy dùng chung với Transport.
