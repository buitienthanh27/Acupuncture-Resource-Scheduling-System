# ClinicFlow · Kiểm lại trước bàn giao 19/12/2026

Kiểm trên main `834a93d9c45b12795e3bc5b769adba7155fb3cb7` cùng các thay đổi đã lưu trong workspace. PostgreSQL 18.7 chạy trên các cụm thử riêng, địa chỉ loopback và dữ liệu giả. Các ca kiểm đặt trên Windows 11 x64 build 26300. Bản cài thử tại PC dùng manifest `64f6141dde1c1c425ce0d05252089626fd8dcf92cfcd0d0ace82ca902485810e`.

## Kết quả đã xác minh

| Phép kiểm | Kết quả |
|---|---|
| `npm run check` với PostgreSQL thử | Đạt lint, kiểm năm tầng và ba chủ sở hữu, 308 bài unit, HTTP và React, kiểm kiểu, build và 115 bài tích hợp PostgreSQL. Hai bài tăng thêm kiểm hồi quy hủy lần tính điều phối. |
| `npm run build` với chế độ production và `tests/desktop/browser-smoke.mjs` | Đạt kiểm bundle, kết nối ở bản dev và bản dựng, bốn trạng thái, thao tác bàn phím, kích thước 1440×900 và 1024×768. Lần chạy đầu dùng chung `NODE_ENV=test` với bộ test PostgreSQL khiến bundle browser chứa nhánh dev. Đã dựng lại với đúng chế độ rồi chạy qua màn hình kết nối. |
| Bốn nhóm browser nghiệp vụ | Nguồn lực, Tiếp nhận và Tài khoản/Báo cáo đạt trong cùng lượt. Nhóm Điều phối sau sửa không còn tái hiện lỗi hủy lần tính. Lượt chạy chung dừng ở bước trường Thao tác của ngăn dự báo khi gia hạn chưa xuất hiện trong 8,5 giây. Ca Điều phối chạy độc lập với cùng luồng kiểm gia hạn đạt. Kết quả chạy cùng bộ còn dao động. |
| Demo Electron `--verify-demo` | Đạt điều hướng cho ba vai trò, bệnh nhân quay lại có lịch sử, lưu và đọc lại Excel theo ngày, xuất tổng hợp KPI, bảo vệ đích lưu và mở lại từ khay giữ phiên. |
| `CLINICFLOW_TEST_RESTORE=1` và `node scripts/windows/test-release.mjs` | Đạt chặn nền tảng sai, kiểm thư mục và nguồn vật lý, bàn giao đúng một lần, đăng nhập thật, sao lưu khi đóng Electron và tránh bản trùng ngày. Phục hồi cục bộ tới mốc WAL, xác minh 26 bảng, ràng buộc, nhật ký, phiên bị thu hồi và đối chiếu trước khi mở quầy. |
| Nâng cấp NSIS trên PC thử | Đạt chặn khi ứng dụng còn dưới khay. Cài sau khi thoát an toàn, giữ dữ liệu và hai bản sao lưu đã đối chiếu. Chạy lại tác vụ sao lưu qua Windows Task Scheduler khi Electron đã đóng. [Chi tiết](oc06-acceptance/pc-platform-upgrade-2026-12-19.json). |

### Hủy yêu cầu tính phương án khi người trực chuyển màn hình

Ca browser điều phối phát hiện lần tính `/api/v1/dispatch/evaluate` bị đóng từ phía giao diện nhưng còn được tính là lỗi máy chủ. Bản chẩn đoán ở dữ liệu giả bắt được `AbortError` với mã 20 khi đang đọc snapshot. Ca HTTP viết lại tình huống, đóng kết nối sau khi máy chủ nhận yêu cầu và xác nhận trước sửa có hai lượt ghi lỗi thay vì chỉ một lượt lỗi thực sự.

Xử lý tại các endpoint đọc phục vụ gợi ý, dự báo và mô phỏng. Khi kết nối đã đóng, chỉ bỏ qua hủy do đúng tín hiệu của lần tính đó hoặc lỗi `CANCELLED` của worker. Các lỗi khác vẫn được trả cho bộ xử lý lỗi chung. Ca hồi quy HTTP đạt ở cả nhánh snapshot và worker, xác nhận yêu cầu sau vẫn nhận kết quả và lỗi thật vẫn được ghi. Bản Setup đang cài trên PC được kiểm từ manifest ở đầu báo cáo. Bản sửa hủy tác vụ nằm trong mã nguồn đã kiểm lại sau lần cài đó.

Trong lần diễn tập PITR, mốc dữ liệu nằm trước thời điểm bắt đầu khôi phục 6.941 ms. Đối chiếu xong sau 29.066 ms, gồm 255 ms mô phỏng chờ khóa. Bản nền của kỳ mới được xác minh sau 5.328 ms. Các mốc được đo trên bộ thử vật lý tại máy.

## Mẫu hiệu năng trên dữ liệu giả

Chạy hồ sơ Chromium 159.0.8154.108 ở 1440×900 với 10.005 hồ sơ giả. Mỗi trạng thái gồm một mẫu đầu và 12 mẫu lặp. Khoảng sao lưu dùng `pg_basebackup` tar và WAL stream giới hạn 768 KiB/s. Cùng tiến trình sao lưu còn chạy ở đầu và cuối phép đo. Đo cao nhất của tiến trình kiểm là 162.544 KiB. p95 dùng thứ hạng gần nhất.

| Luồng | Mẫu đầu thường (ms) | p95 thường (ms) | Mẫu đầu khi sao lưu (ms) | p95 khi sao lưu (ms) |
|---|---:|---:|---:|---:|
| Tìm hồ sơ | 457,1 | 414,2 | 384,3 | 475,3 |
| Gợi ý lịch | 1.345,9 | 1.089,4 | 965,1 | 1.445,6 |
| Dự báo cuối ca | 746,6 | 827,6 | 1.057,0 | 1.235,7 |

## Điều kiện tiếp tục xác minh

- **6.27** còn thiếu Windows 11 sạch và bài kiểm cài ngoại tuyến đầu cuối. PC đang có bản cài thử.
- **6.28** đã kiểm lịch 00:00, chạy với Electron đóng, PostgreSQL lên chậm, chạy bù và chống trùng. Lần người dùng bật máy lại dùng Fast Startup. Mốc khởi động kernel giữ nguyên và chưa có bằng chứng tác vụ chạy trước phiên người dùng. [Bằng chứng](oc06-acceptance-2026-12-18.md#đối-chiếu-lần-bật-lại-qua-fast-startup).
- **6.30 và 6.32** giữ hoãn phần Cloudinary thật. Ca phục hồi cục bộ đã chạy. Ca chuyển sang máy độc lập với Chủ phòng khám trực tiếp mở khóa vẫn thiếu bằng chứng.
- **7.1** còn mở. Có số đo trên bộ thử với tài nguyên giao diện đã đối chiếu với bản đóng gói. Các ngưỡng chấp nhận của máy đích và hồ sơ phục hồi ngoài máy chưa được duyệt và xác minh đầy đủ.

## Video hướng dẫn

Bản MP4 1920×1080 dài 11 phút 30,5 giây, chia 7 chương và 48 thao tác. Thứ tự đi từ mở ca và nhận diện vai trò tới nguồn lực, tiếp nhận, điều phối, thực hiện điều trị, báo cáo và vận hành Windows. Mỗi đoạn mở với bố cục toàn màn hình, thu hẹp vùng đang thao tác và giải thích dữ liệu xuất hiện ở đâu trong quy trình. Các đoạn nhân viên, hồ sơ bệnh nhân, mô phỏng và lưu Excel có khung trước và sau từ bản chạy Electron dữ liệu giả. Các trạng thái còn lại dùng ảnh kiểm chức năng của dự án. Bản kịch bản ghi đường đi, trường dữ liệu, mục đích và lời dẫn theo thời gian.

Giọng Minh Quân được tổng hợp cục bộ từ model VieNeu-TTS v3 Nano. Kiểm giải mã AAC mono 24 kHz, mức đỉnh −0,7 dBFS và tua qua 48 cảnh cùng khung cuối. [VieNeu-TTS](https://github.com/pnnbao97/VieNeu-TTS) · [Model v3 Nano](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Nano).
