# OC-07 · Phiên quản lý HTTPS và điều phối

## Phạm vi đối chiếu

Mốc GitHub [4af491d](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/4af491d932ea24cfb55aee2beb16d5178898ce5b) gồm tài liệu ứng viên Linux và bằng chứng rà soát. CI của mốc này đã đạt, bước deploy được bỏ qua. Phần sửa dưới đây được kiểm trên cây làm việc sau mốc đó.

| 42 mục đang mở | Mã | Điều kiện còn lại |
| --- | --- | --- |
| 10 mục xác nhận với phòng khám | 1.2, 1.3, 1.4, 1.5, 1.6, 1.11, 1.13, 1.16, 1.19, 5.3 | Số liệu vận hành, xác nhận quy trình và nâng cấp ở môi trường đích |
| 10 mục thiết bị và nghiệm thu | 6.11, 7.41, 8.11–8.14, 8.16, 8.19, 8.25, 9.3 | Thiết bị, người nghiệm thu và kịch bản tại cơ sở |
| 14 mục hạ tầng | 1.18, 8.1–8.4, 8.6–8.10, 8.21–8.24 | Máy đích, chứng thư, mạng, kho sao lưu và phục hồi |
| 5 mục hỗn hợp | 1.14, 1.17, 1.20, 8.15, 8.20 | Đầu đọc, quy trình hai hệ thống, hồ sơ, giá và giao nhận thực tế |
| 3 mục phát hành | 9.4–9.6 | Gói ứng viên từ mốc đã duyệt, quyết định triển khai và xác nhận sau triển khai |

## Chức năng đã xử lý trên máy thử

- **FIND-001A, LAN-03-S2/S3/S7.** Chủ phòng khám và Quản trị dùng cùng biểu mẫu HTTPS trên trạm hợp lệ. Sau đăng nhập mở Tài khoản, qua menu vào Danh mục, Nguồn lực và Báo cáo. Phiên quản lý dùng quyền hiện hành và được kiểm lại theo chứng thư, kỳ phục hồi và phiên bản quyền. Xác nhận quyền Owner đối với Phiên đăng nhập và quyền Admin đối với quản lý tài khoản. Chặn đổi sang vị trí chuyên môn, dùng cookie trên máy khác, cấp trạm qua trình duyệt, khởi tạo và khôi phục Owner. Kiểm tra lại sau khi đổi người, gỡ vai trò, thu hồi trạm và làm mới token.
- **FIND-002 và FIND-010, POS-29.** Bộ điều phối thử khả năng bắt đầu ngay ở giường đủ điều kiện trước khi xét hoán vị bàn giao trong tương lai. Giữ nguyên ngân sách 10.000 phương án, tiêu chí ưu tiên hàng chờ và bộ kiểm phương án. Khe thời gian xét thêm máy lưu động, thời gian chuyển máy, đệm và lịch giữ nguồn lực. Khe chỉ là gợi ý, việc thực hiện vẫn kiểm lại người, thiết bị, chỉ định và ca.
- **FIND-016, POS-01/POS-28.** Vị trí Hướng dẫn cần liên kết nhân viên còn hiệu lực. Khi gửi kết quả duyệt, kiểm riêng quyền đối với nhóm bệnh và chẩn đoán, đối chiếu đúng yêu cầu duyệt và điều kiện nghiệp vụ.

Căn cứ tùy chỉnh điều phối là POS-29, lựa chọn về thời gian trống và mốc 00:00–02:30 trong [bản trích ghi âm số 5](../../requirements/oc07-2026-12-22/5.md). Đối chiếu Điều 39 của [Luật Khám bệnh, chữa bệnh 15/2023/QH15](https://vanban.chinhphu.vn/?docid=207396&pageid=27160) về phạm vi hành nghề. Danh tính phiên quản lý, liên kết nhân viên và khả năng xếp lịch không thay thế điều kiện chuyên môn khi thực hiện thủ thuật.

## So sánh điều phối trên dữ liệu giả

Chạy lại 21 tình huống của bộ đo trong [báo cáo rà soát](../../audit/full-project-review-2027-01-02/12-FINDINGS-AND-BUG-BACKLOG.md). Thời gian chờ là trung bình theo bộ mô phỏng.

| Tình huống | Hoàn tất trước → sau | Phút chờ trước → sau |
| --- | --- | --- |
| 9 giường, 9 nhân viên, 36 lượt hỗn hợp | 22 → 36 | 103,95 → 0 |
| 9 giường, 5 nhân viên, 36 lượt hỗn hợp | 36 → 36 | 7,42 → 4,33 |
| 32 lượt nhiều thủ thuật tuần tự | 7 → 32 | 108 → 1,47 |
| 60 lượt cùng vào hàng chờ đầu ca | 33 → 60 | 127,94 → 91,47 |

Bộ kiểm độc lập ghi nhận 0 vi phạm trong 21 tình huống. Một lần tính trong ca nhiều thủ thuật đạt khoảng 308 ms khi chạy cùng kiểm thử khác. Đây là số đo trên máy thử. Ca chỉ có máy lưu động tìm được 8 phương án nguồn lực thay cho danh sách rỗng. Các phương án có thể dùng chung cùng một máy, vì vậy số phương án không biểu thị số lượt có thể nhận đồng thời.

## Kiểm chứng và xem lại

- Kiểm API với 693 bài unit, HTTP và frontend cùng 187 bài tích hợp PostgreSQL. Kịch bản duyệt đồng thời báo đúng một bản ghi, lượt thua đọc lại và chưa ký chỉ định. Kiểm cài mới, nâng cấp, hoàn tác và so cấu trúc 62 bảng theo bộ 45 migration qua bước 098. Kiểm UAT loopback với trạm chưa duyệt, trạng thái cũ và khởi động lại.
- Chrome thật dùng dữ liệu giả ở 1440×900, 1024×768, 390×844 và 320×680. Vào `/users` từ biểu mẫu đăng nhập, sau đó mở Danh mục, Nguồn lực và KPI vận hành. Đã kiểm cắt phiên sau khi thu hồi, cả khi nâng cấp và gia hạn chứng thư. Hình nằm trong `tmp/oc07-local-4af491d/chrome-final/`.
- G5 đã nhận kịch bản quản lý trong bước nâng cấp trạm. Đợt này chạy các bước liên quan đến thay đổi. Chờ nghiệm thu thiết bị, đối chiếu môi trường đích và lượt G5 từ commit ứng viên. OpenSpec giữ 218/260.
