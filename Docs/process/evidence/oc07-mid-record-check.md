# OC-07 · Kiểm hồ sơ giữa và cuối đợt

Ngày 28/12/2026, sau mốc Git `3054f83`. Phạm vi 2.9, 4.24, 7.17. Dữ liệu thử cục bộ, không dùng hồ sơ thật.

## Căn cứ và giới hạn

- Tệp [5](../../requirements/oc07-2026-12-22/5.md) 15:00–17:20 và 59:00–60:40 phân biệt buổi đã làm, hồ sơ còn treo, giờ thực và lịch. Tệp [7](../../requirements/oc07-2026-12-22/7.md) 03:30–06:35 phân biệt việc đã hoàn tất với lịch sử của người bệnh.
- POS-05-S1/S2/S4 và POS-15-S3/S4/S5 áp dụng D07, W5 cùng phương án A chủ dự án chọn. Điều phối giao khi có sai lệch. Không phát sinh bước cho buổi bình thường. Bác sĩ kiêm nhiệm phải có liên kết và quyền phù hợp khi tắt bàn Hồ sơ.
- [Điều 69 Luật Khám bệnh, chữa bệnh](https://vanban.chinhphu.vn/?docid=220829&pageid=27160) và [Điều 52 Thông tư 32/2023/TT-BYT](https://soytequangninh.gov.vn/upload/1002610/20240105/Thong_tu_32_2023_TT-BYT_Quy_dinh_chi_tiet_mot_so_dieu_cua_Luat_Kham_benh_chua_benh_df434dafab.pdf#page=41) là căn cứ rà phạm vi bảo mật, cập nhật đúng thực tế và truy vết người ghi, thời điểm. Cách phân việc là lựa chọn của phòng khám. Ứng dụng không xác lập chứng từ ra viện chính thức.

## Review trên Chrome

Ảnh ứng dụng chạy thật trên Chrome 159 với hồ sơ giả. Báo cáo cục bộ `tmp/ClinicFlow-OC07-29-424-717.html` gồm 16 tình huống × 4 kích thước 1440×900, 1024×768, 390×844, 320×680. Dùng phím trái/phải, chọn cỡ hoặc bấm ảnh để xem nguyên kích thước. PNG và HTML nằm ngoài Git.

| Màn hình | Thao tác, điều kiện và kết quả đã quan sát |
| --- | --- |
| Hệ thống → Mẫu phân quyền | Chọn Điều phối, tìm “giao kiểm”. Mẫu mới và sao chép không chọn sẵn quyền. Để giao cần đọc chi tiết và giao kiểm. Tài khoản thử được chuẩn bị riêng. |
| Điều phối → Hồ sơ điều trị | Tìm đúng mã, chọn buổi cần đối chiếu và người nhận, xác nhận giao. Không nhận lượt chưa vệ sinh, người không đủ quyền, lệnh cũ hoặc yêu cầu thứ hai đang mở trên đợt. |
| Hồ sơ A | Nhận đúng lượt, ngày, người ký và thời gian thực. Chọn mục và điền lý do. Thiếu mục không gửi được. B chưa thấy việc. Chưa được đóng đợt trong khi còn việc kiểm. |
| Bàn khám | Người đã ký nhận việc, gửi nội dung bổ sung. Trạng thái “Chờ bác sĩ bổ sung” chuyển thành “Đã có bổ sung”. Không tự sửa giờ, thủ thuật hay tự kết thúc yêu cầu. Nếu phải sửa dữ liệu nguồn thì dùng đúng luồng và quyền nguồn. |
| Hồ sơ A → B | Bàn giao có xác nhận. A mất quyền đọc và ghi. B thấy trao đổi, được trả tiếp, xem phản hồi trước và xác nhận đúng phiên bản mới nhất. Lệnh sai mã yêu cầu, bản cũ, đang chờ bổ sung bị chặn. |
| Kiểm giữa đợt | Sau hai lần trả và xác nhận, đợt vẫn mở 6/15. Đối chiếu PostgreSQL giữ số buổi, giờ thực, giường, vệ sinh, chỉ định, quyết định, mốc hoàn thiện và ra viện. Bảy sự kiện theo đúng thứ tự, có người nhận và mã giao. |
| Bác sĩ kiêm Hồ sơ | Tắt bàn chuyên trách trên dữ liệu thử, bác sĩ đủ quyền nhận việc. Không mang phản hồi của việc đã xong sang lượt kiểm mới. Gửi cùng khóa hai lần nhận cùng biên nhận. |
| Cuối đợt và Tiếp nhận | Chỉ hoàn thiện giữ trạng thái chờ. Ghi gộp cần cả hai quyền và quyết định. Quầy thấy đúng đợt, người ghi, thời điểm. |
| Đính chính | Trước khi ghi ra viện phải kiểm thay đổi. Sau ra viện chỉ mở việc kiểm, giữ mốc và người gốc. Giữ nhắc xuất lại báo cáo khi thay đổi phần thực hiện. |

## Kiểm thử tái lập

Dùng PostgreSQL 18 thử cô lập theo README. Chạy `npm run web:build` trước kiểm Chrome. Đặt `CLINICFLOW_SHOTS` thành thư mục riêng cho mỗi kịch bản. Chạy `node --env-file=.env scripts/oc07-clinical-smoke.mjs --headed` với từng cờ sau.

| Cờ | Kết quả |
| --- | --- |
| `--record-check` | Đạt. Giao giữa đợt, hai lần bổ sung, đổi người, kiểm độc lập quyền và bác sĩ kiêm nhiệm, gửi lặp và kiểm sau thu hồi phạm vi. |
| `--combined-discharge` | Đạt. Hai quyền, chỉ hoàn thiện, lịch sử quầy và đối chiếu thời điểm. |
| `--paper-closure` | Đạt. Còn việc chưa xong, chờ vệ sinh, chuyển viện, đính chính trước và sau ra viện, mất phản hồi. |
| `--record-recheck` | Đạt. Đính chính thực hiện hai lần, đổi người kiểm, hết quyền, nhắc xuất lại. |
| `--record-recheck --midnight --period-review` | Đạt. Hai kỳ qua nửa đêm, lưu bản cũ, thu hồi quyền, mất và nối lại mạng. |

TypeScript, ESLint, kiểm kiến trúc và bản dựng web đạt. Vitest với hai worker đạt 578/578 unit, HTTP, frontend và 179/179 tích hợp. Lượt đầu phát hiện bốn lỗi ở schema trước 062. Đã phân biệt phiên bản có chức năng giao việc rồi chạy lại cả 57 tệp tích hợp. Đã chạy thêm riêng kịch bản OC07 six positions với CLINICFLOW_WAIT_CLEAN=1, đạt trong 131,73 giây gồm thời gian chờ vệ sinh thực. Không cộng trùng kịch bản này vào tổng Vitest. Chrome kiểm giải mã 64 ảnh trong báo cáo cùng phím điều hướng và đổi cỡ. Bản dựng web còn cảnh báo thư viện Radix về chỉ thị use client.

## Đường đọc và ghi

`node --env-file=.env scripts/oc07-record-check-plan.mjs` dùng schema thử, tạo thêm 25.000 lượt và 24.999 việc đã xong cùng phản hồi cũ. So sánh danh sách trước giao, sau giao và sau kiểm, kể cả công việc đã có từ trước. Chạy EXPLAIN (ANALYZE, BUFFERS) trực tiếp với SQL của repository. Không thêm bảng hoặc chỉ mục.

| Truy vấn | Thời gian một lần đo | Khối trúng bộ đệm / đọc |
| --- | --- | --- |
| Tra lượt trước khi giao | 0,123 ms | 19 / 0 |
| Tra khi đã có người nhận | 0,165 ms | 16 / 0 |
| Danh sách người nhận sau khi giao | 0,270 ms | 42 / 0 |
| Mở lượt đã giao | 0,339 ms | 32 / 0 |

Dùng lại `visits_course_latest`, `single_visit_recipient`, `open_recipient_work`, `record_jobs_by_visit` và `record_queries_by_visit`. Hai chỉ mục lịch sử lần lượt 2.179.072 và 1.245.184 byte. Ghi lô 24.999 phân công tốn 582 ms trong lần đo. Số liệu trên máy thử với cache nóng, không đại diện thời gian thao tác người dùng hoặc ngưỡng sản xuất.

## Còn cần đối chiếu

G2 mục 1.5 vẫn mở cho người thực hiện tại cơ sở xác nhận biểu mẫu, trường bắt buộc, quyền ký thực tế và dữ liệu cũ. Chưa nghiệm thu tại cơ sở, chưa triển khai VPS. Tiếp theo rà 5.3 theo manifest và điều kiện G3.
