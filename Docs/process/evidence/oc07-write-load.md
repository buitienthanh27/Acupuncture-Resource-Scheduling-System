# OC-07 · Ghi đồng thời, tranh giường, báo cáo và phục hồi · 29/12/2026

**Đạt ở phạm vi thử cô lập. Còn thiếu phép đo trên SSD riêng của VPS.** Nền mã `55a4244` kèm thay đổi trong cây làm việc. Chỉ dùng dữ liệu giả. Không chuyển dữ liệu thật, không thay bản web đang chạy, không đổi dịch vụ hoặc ổ đĩa Transport.

## 8.12 và 8.25 · Chạy trên VPS thử

Chỉ có một đĩa ảo 120 GiB, phân vùng hệ thống dùng chung. Vùng UAT là tmpfs 1 GiB, dữ liệu mất khi khởi động lại. Chạy PostgreSQL 18, web và bộ phát tải riêng trên RAM, mạng riêng với loopback, tài khoản không đặc quyền, không kết nối CSDL của UAT đang phục vụ. Đây là sáu phiên tài khoản khác nhau trên máy chủ, chưa tính mạng Internet và thiết bị thật. Không cộng các số này với thử nghiệm 20 phiên mTLS [đợt trước](oc07-94-vps.md#kiểm-vps-thử-qua-internet--29122026).

Hai lần đầu cơ chế bảo vệ dừng sớm vì áp lực CPU. Giữ ngưỡng dừng, cách đăng nhập 1,2 giây và cách đợt ghi 1,5 giây. Hai bên tranh cùng lượt vẫn gửi đồng thời. Kết quả dưới đây của lần thứ ba, không đại diện đợt truy cập dồn dập.

| Thao tác | Kết quả và đối chiếu CSDL | Độ trễ HTTP tại VPS |
| --- | --- | --- |
| Hai quầy tạo hồ sơ và gửi lại cùng khóa | 40 phản hồi thành công, đúng 20 bệnh nhân và 20 nhật ký tạo | p95 303 ms |
| Hai lệnh tiếp nhận cùng người, gửi lại cả hai | 4 phản hồi 200, cùng một mã lượt. Lệnh thứ hai nhận `existing`. Đúng 2 nhật ký cho 2 lệnh độc lập | Tối đa 401 ms |
| Hai điều phối cùng chọn một lượt và giường | 1 thành công, 1 bị chặn 409 `STALE_REVISION`. Gửi lại giữ nguyên kết quả. 1 nhật ký và 1 phiên giữ giường, 2 dòng ACTUAL và PLANNED của cùng phiên | Tối đa 847 ms thành công, 1.084 ms xung đột |
| Báo cáo ngày | 26/26 | p95 384 ms |
| Danh sách và chi tiết ra viện | 52/52 | p95 389 ms |
| KPI | 26/26 | p95 489 ms |

Đối chiếu mã lần thực hiện, quan hệ giữa danh sách và chi tiết, cùng dữ liệu nguồn gồm 2 lần thực hiện và 3 đoạn nhân viên. Kiểm phiên bản KPI khi bảng ổn định. Không yêu cầu các phản hồi độc lập luôn có cùng phiên bản giữa những lần ghi.

- Giới hạn tiến trình thử 0,85 lõi, ngưỡng RAM 1 GiB và trần 1.300 MiB. 148 mẫu trong 37,40 giây gồm cả khởi tạo và dọn. Đỉnh RAM nhóm thử 347,53 MiB, CPU trung bình 0,358 lõi. Trong 17,80 giây tải nghiệp vụ, hai lệnh tranh giường vẫn được gửi đồng thời. Tính cả khởi tạo và dọn có 145 chu kỳ bị giới hạn CPU. Máy chủ còn tối thiểu 13.547 MiB khả dụng.
- Transport trả 200 ở 14/14 lần đọc trang đăng nhập trong lần chạy đạt, 24,05–27,14 ms. Đối chiếu trước và sau cả ba lần thử giữ nguyên các điểm kiểm tra, dấu nội dung trang, tình trạng và số lần khởi động lại container, dấu cấu hình và PID Nginx. Không thấy gián đoạn trong mẫu. Không thử giao dịch của Transport.

## 8.12, 8.24 và 8.10 · SSD NVMe của PC

Windows dùng cùng một NVMe vật lý cho C và E. Chạy cụm PostgreSQL 18 tạm trong `tmp`. Đây là phép kiểm logic và I/O trên PC. Chưa đo tốc độ, độ bền hay dung lượng ổ riêng trên VPS.

- 20 phiên và SSE khi sao lưu, 400 yêu cầu đọc, 0 lỗi, p95 209 ms. Thu hồi một phiên, 19 phiên còn lại tiếp tục.
- 20 phiên tải hỗn hợp khi sao lưu, 168 yêu cầu báo cáo không lỗi. Mỗi loại 42 mẫu, p95 lần lượt 91 ms báo cáo ngày, 28 ms danh sách ra viện, 24 ms chi tiết và 28 ms KPI. Dự báo trả `UNCERTAIN`, chưa có kết luận độ chính xác dự báo.
- Chạy sáu phiên ghi và đọc cùng sao lưu vật lý. Cả 9 đợt ghi theo cặp đều thấy sao lưu đang chạy khi kiểm trước và sau đợt. 104 yêu cầu báo cáo thành công. Sao lưu trong lúc ghi mất 5,524 giây. Sau khi ghi xong tạo riêng một bản trong 5,014 giây, phục hồi và kiểm trong 9,880 giây. Chạy `pg_verifybackup`, mở bản phục hồi chỉ đọc, khớp số dòng và dấu dữ liệu của 54/54 bảng. Không giả định bản đang chạy đã chứa lần ghi cuối.
- Tạo ba thế hệ, giữ hai bản tốt tổng 113.266.562 byte, khôi phục riêng từng bản trong 7,977 và 7,923 giây. Kiểm chạy trùng, bản hỏng, thiếu chỗ và lỗi xác minh. Số đo vùng làm việc 1.059.658.694 byte tại các điểm lấy mẫu, không phải đỉnh liên tục. Tổng thời gian bài tải 122,34 giây. Đỉnh lấy mẫu tiến trình Node chính 420,16 MiB, chưa gồm các tiến trình con và PostgreSQL.
- Thử riêng phát lại [WAL tới mốc đã chọn](https://www.postgresql.org/docs/18/continuous-archiving.html). Cả hai bản đạt cùng mốc, bỏ qua lần ghi sau mốc, kiểm 54 bảng, mất 7,910 và 7,935 giây. Giữ hai bản kèm WAL 314.613.334 byte. Không mở ghi bản phục hồi. Các thời gian này chỉ tính kịch bản nhỏ, chưa chứng minh RPO/RTO vận hành.

## Kiểm hồi quy và cách chạy lại

- Chạy `npm run web:build`, `node scripts/oc07-restore-drill.mjs --writes` để kiểm nhanh, `npm run test:station-load` để thử cùng sao lưu và `npm run test:web-pitr` để kiểm hai bản tới mốc. [Bộ lệnh ghi](../../../scripts/demo/write-load.mjs) kiểm khóa lặp, trạng thái thực, nhật ký và dữ liệu báo cáo. Khi thử kèm sao lưu, phải quan sát cùng PID trong `pg_stat_progress_basebackup` ở hai đầu ít nhất một đợt ghi.
- Chrome cục bộ với CSDL thử cô lập, chạy `node --env-file=.env scripts/oc07-team-smoke.mjs --one-bed --headed`, lần lượt thay bằng `--single`, `--overview`. Ba kịch bản đạt, 59 ảnh. Hai trạm thử giữ một giường rồi gửi lại phương án nhóm cũ, bốn lượt còn lại giữ nguyên. Kiểm báo cáo với 10 lượt, hai trạm, năm cỡ màn hình, bốn lần đối chiếu XLSX và thu hồi quyền trạm B, trạm A tiếp tục.
- [Công cụ đo](../../../deploy/uat/observe.py) phân biệt tmpfs, ổ chung, đường dẫn chưa gắn, nguồn không rõ và thay đổi ổ giữa lần đo. Chỉ tính dung lượng khi có thiết bị khối riêng ổn định theo sơ đồ Linux. VPS hiện trả `non_block`. Kết quả `separate_block` cũng cần đối chiếu loại SSD và lớp lưu trữ thực với nhà cung cấp. Chạy `python -B -m unittest discover -s deploy/uat -p test_observe.py`, đạt 9/9.
- Bổ sung [điều kiện nhận gói UAT](../../../deploy/uat/receive.mjs) dùng lại phép kiểm ổ trước khi nhận, giải nén và kích hoạt. Trên VPS, chạy riêng công cụ đọc qua stdin với `--verify-volume` trả mã thoát 1 và `VOLUME_REQUIRED non_block`, đúng kỳ vọng. Cả 3 mẫu tiếp theo đều không ước tính SSD. Chưa cài bộ nhận mới hoặc bật CD. Kiểm cục bộ `node --env-file=.env --test scripts/web/check-candidate.mjs scripts/web/check-uat.mjs scripts/web/check-delivery.mjs` đạt 13/13.
- Thêm thống kê đọc và ghi của cả thiết bị theo [bộ đếm khối Linux](https://docs.kernel.org/block/stat.html) khi nhận diện ổ riêng. Đã kiểm với dữ liệu giả cả trường hợp thiếu, giảm bộ đếm, đổi thiết bị và không phát sinh yêu cầu. Chưa có số thực trên SSD VPS.

## Chạy lại sau khi thêm kiểm trùng PID sao lưu

Giữ riêng số đo lần chạy lại để so dao động, không cộng gộp mẫu. Tổng 138,68 giây, 381 mẫu tiến trình Node chính, đỉnh 311,91 MiB. 400 lượt đọc lúc sao lưu không lỗi, p95 224 ms. Tải hỗn hợp có 152 yêu cầu báo cáo không lỗi, 38 mẫu mỗi loại, p95 báo cáo ngày 102 ms, danh sách 59 ms, chi tiết 40 ms và KPI 37 ms. Đợt sáu phiên đạt 9/9 nhóm có cùng PID sao lưu ở hai đầu, 104/104 báo cáo thành công. Sao lưu song song mất 6,885 giây. Bản chụp sau ghi mất 5,975 giây, phục hồi và kiểm khớp 54 bảng mất 9,451 giây. Hai thế hệ độc lập khôi phục trong 7,896 và 7,688 giây.

## 9.4 · Điều kiện còn mở

4 GiB RAM có thể dùng để thử tiếp với 2 vCPU. 50 GB chỉ dành cho thử nghiệm có thể mở rộng. [Dự toán 5 năm](../../architecture/08-web-vps.md) khoảng 114–174 GB ở giả định 120 lượt/ngày, 300 ngày/năm và 50–100 kB/lượt. Chưa có số liệu để duyệt cấu hình sản xuất.

Cần volume SSD riêng còn trống, đối chiếu đúng thiết bị và điểm gắn với chủ máy. Không lấy dung lượng ổ hệ thống. Thử lại ghi, báo cáo, sao lưu và khôi phục hai bản với WAL trên ổ đó, đo dung lượng đỉnh, I/O và ảnh hưởng tải nền. Chạy thêm từ nhiều thiết bị và mạng thực theo tải phòng khám. Giữ mở 8.10, 8.12, 8.24, 8.25 và 9.4, giữ CD tắt và chưa phát hành.
