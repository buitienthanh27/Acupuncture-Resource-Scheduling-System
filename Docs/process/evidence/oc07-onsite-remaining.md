# OC-07 · Danh sách chờ hiện trường và phạm vi còn lại

Cập nhật ngày 31/12/2026. Chuyển [8.8](oc07-onedrive.md) từ phần hoãn sang nhóm hạ tầng chờ kiểm OneDrive của tổ chức. Sau 1.6A, [mở lại nhóm giá dịch vụ và các phần từng hoãn](oc07-service-values.md).

Đối chiếu 30/12/2026 từ [0145509](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/014550933262db3f0dfa70bbba9358674321f005). Sau cập nhật còn 60 mục trên 260. Mỗi mã chỉ xuất hiện ở một dòng theo điều kiện chính. [Sổ đối chiếu và liên kết kiểm thử](oc07-local-queue.md) giữ nguyên từng mã. Dùng dữ liệu giả, không lấy kết quả mô phỏng thay cho chữ ký của cơ sở.

## Chờ điều kiện thực tế · 34 mục

### Làm việc với phòng khám và người duyệt · 10 mục

| Cần ai | Mã | Kết quả cần giữ |
| --- | --- | --- |
| Chủ phòng khám và người phụ trách vận hành | 1.2, 1.6 | Chốt số máy, giờ cao điểm, người trực và ngân sách. Đo thăm dò trước khi duyệt ngưỡng. 20 phiên, 120 lượt/ngày chỉ là giả định thử. |
| Quầy, bác sĩ, hồ sơ | 1.3, 1.4, 1.5, 1.13, 1.19 | Diễn lại kiêm nhiệm, sổ cùng đợt, đổi gói, thiếu mốc, lệch hồ sơ và lịch nghỉ theo [phiếu G2](oc07-record-recheck.md). Ghi chỗ khác quy trình thật. |
| Chủ phòng khám và người nhận tệp | 1.16 | Đối chiếu bố cục mẫu ẩn danh, thời điểm lưu, nhắc xuất lại và quyền tải trên hai trạm. |
| Quản trị và người duyệt G3 | 1.11, 5.3 | Đối chiếu chứng thư trên hai mạng, bộ cài, manifest, migration và cấu hình đích với [kiểm nâng cấp](oc07-53-upgrade-restore.md). |

### Thiết bị, tải và thao tác thật · 10 mục

| Ca thử | Mã | Kết quả cần giữ |
| --- | --- | --- |
| Hai thiết bị thật và quầy chung | 6.11, 7.41, 8.13, 8.16, 8.19, 8.25 | Kiểm chuyển người, thu hồi quyền, mất phản hồi hai phía, tranh chấp giường, tải lại và che dữ liệu. [Kết quả các phiên cùng PC](oc07-816-817-825-local.md) đã chốt trong phạm vi local. |
| Mạng đích | 8.11, 8.12 | Đo tải, độ trễ, cập nhật SSE và thu hồi theo hồ sơ đã duyệt. Ghi riêng hai lần đo theo [phiếu kiểm](oc07-gates-trial.md). |
| Sáu vị trí | 8.14, 9.3 | Diễn lại một lượt đầy đủ và [bốn ngoại lệ](oc07-93-uat.md). Người phụ trách từng vị trí ghi kết quả. |

### Hạ tầng riêng và phục hồi · 14 mục

| Cần chuẩn bị | Mã | Kết quả cần giữ |
| --- | --- | --- |
| VPS đích và hai mạng | 1.18, 8.1, 8.2, 8.3, 8.4, 8.6, 8.7, 8.21 | Kiểm cài mới, nâng cấp, quay lui trước ghi mới, khởi động, HTTPS, gia hạn, mất mạng và SSE. Không thử restart trên máy có Transport. |
| Quản trị Microsoft 365 và chủ giữ khóa | 8.8 | Kho thử riêng, quyền ứng dụng, tải lại và khôi phục với [bằng chứng OneDrive](oc07-onedrive.md). |
| Chủ giữ khóa, ổ lưu riêng và máy khôi phục | 8.9, 8.10, 8.22, 8.23, 8.24 | Thử cron nửa đêm, chạy bù, hai bản tốt, lỗi ổ và [phục hồi](oc07-web-pitr.md). Đo đến khi đối chiếu xong. SSD riêng để sau. |

## Đã tách phần làm được trên máy · 15 mục

| Cụm | Mã | Phần đang áp dụng và điều kiện còn thiếu |
| --- | --- | --- |
| Cần mẫu hoặc đầu nhận tại cơ sở | 1.14, 8.15, 1.20, 8.20 | Kiểm sao chép thủ công và đợt qua ba kỳ trên dữ liệu giả. Khi đến cơ sở cần đối chiếu mẫu và phần mềm cũ. QR, ảnh hoặc giá còn phải kiểm. |
| Định danh | 5.14, 6.15 | Định danh nhập tay và quyền xem độc lập với lưu ảnh. |
| Điều phối và cấu hình | 1.17, 6.18, 7.40 | Giữ kiểm đổi người, cấu hình và quyền khi chưa nhận SSE. Còn phân bổ, sửa giá hoặc công tắc theo phạm vi mở lại. |
| Đợt và khôi phục | 5.24, 6.21, 8.18 | Đối chiếu sửa khi xuất, quyền tải lại, đợt mở và nhắc kỳ. Còn ảnh hoặc giá. |
| Báo cáo ngày và KPI | 7.42, 7.46, 8.17 | [Đã bổ sung thống kê vận hành](oc07-442-reporting.md). Đã kiểm giá máy và tệp bảy trang tại tầng tính toán, còn tích hợp. |

[Đối chiếu từng mã và bài thử liên trạm](oc07-mixed-audit.md). Tách quyền thử khỏi cấu hình UAT thực tế.

Bốn mục cần thêm mẫu hoặc đầu nhận trong bảng này là việc có thể gộp vào chuyến kiểm tại cơ sở. Không cộng lại chúng vào 34 mã trên.

## Mở lại toàn phần · 8 mục

| Phạm vi | Mã | Phần còn cần kiểm |
| --- | --- | --- |
| Giá, tính công, phân bổ và báo cáo giá trị | 1.15, 5.19, 5.20, 6.17, 7.27, 7.37, 7.38 | [Đã mở lại sau 1.6A](oc07-service-values.md), cần G2, PG và kiểm API, UI. |
| QR và ảnh căn cước | 7.36 | Cần mẫu giả, đầu đọc và chính sách quyền cùng thời hạn lưu. |

## Cổng phát hành · 3 mục

| Cổng | Mã | Điều kiện |
| --- | --- | --- |
| G6 và G7 | 9.4, 9.5, 9.6 | Kiểm G5 trên đúng bản sạch, đối chiếu [gói phát hành](oc07-94-local.md), UAT và NFR trước khi duyệt. Chỉ sau quyết định triển khai mới chuyển dữ liệu và kiểm sáu vị trí trên bản đích. |
