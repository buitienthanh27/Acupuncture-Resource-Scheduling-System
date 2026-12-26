# OC-07 · Q74 · Rà soát nhập lịch sử và định danh

26/12/2026 · Mốc nền 2ba743e · 4.28, phần tệp 6.15, 7.25 và 7.35. Kiểm cục bộ với dữ liệu giả. Không thay chính sách chuyên môn, không phát hành, không nghiệm thu trên hồ sơ thực.

## Rà soát quyền và chuyển đổi

1. Chạy migration 082 sau 081 theo quy trình triển khai. Không tự cấp quyền cho người dùng có sẵn. Rà lại từng người ở Hệ thống → Tài khoản → Chi tiết, kiểm tên đăng nhập, vị trí, liên kết nhân viên, mẫu đang dùng và quyền đã cấp. Vai trò quầy cũ mất quyền Excel mặc định trên web. Không thay căn cứ lịch sử đã ghi.
2. Chủ phòng khám hoặc Quản trị viên khác người nhận kiểm tra giới hạn tại Mẫu phân quyền. Khi có mẫu, quyền có hiệu lực là giao của mẫu đang dùng và các ô đã cấp riêng trên tài khoản. Sao chép mẫu không tự đánh dấu quyền lịch sử. Không dùng mẫu để cấp đồng loạt. Nếu không gắn mẫu, quyền tài khoản vẫn phải được bật rõ ràng.
3. Vào Chỉnh sửa tài khoản, tìm đúng vị trí, đánh dấu từng quyền cần thiết và lưu. Kiểm tra đăng nhập lại, chuyển vị trí, bỏ quyền và thử lại. Giữ quy tắc tài khoản quản trị quầy và tài khoản vị trí hiện hành của Hệ thống. Quản trị không được tự cấp cho mình. Tài khoản có nhiều vị trí chỉ dùng vị trí đang chọn. Không dùng phiên quản trị để nhập.
4. Khi tắt nhập lịch sử trong cấu hình, máy chủ chặn cả đọc và ghi. Khi thay quyền, phiên bị thu hồi. Rà lại tệp ở phiên hợp lệ nếu lần ghi trước bị ngắt. Demo và web máy chủ dùng cùng bộ kiểm quyền. Chỉ bài kiểm thử tạo tài khoản thử và cấp quyền qua kênh quản trị.

| Ô quyền trên tài khoản | Vị trí được cấp | Kết quả khi đủ quyền |
|---|---|---|
| HISTORY_TEMPLATE | Tiếp nhận, Hồ sơ, Bác sĩ | Tải mẫu Excel v1 riêng, kể cả khi không được xem tệp |
| HISTORY_UPLOAD | Ba vị trí trên | Đưa tệp lên trong yêu cầu đối chiếu. Không có kho tệp trung gian |
| HISTORY_PREVIEW | Ba vị trí trên | Cùng quyền tải lên để đọc trước. Không phát sinh lượt, buổi, giường hoặc công việc |
| HISTORY_VERIFY | Chỉ Bác sĩ | Xác minh trên chính liên kết nhân viên đang hoạt động, đủ năng lực khám. Không được chọn người khác |
| HISTORY_CONFIRM | Ba vị trí trên | Ghi nhóm hợp lệ đã được xác minh. Không tự có quyền xác minh |
| HISTORY_ERRORS | Ba vị trí trên | Đối chiếu lại trên máy chủ và tải CSV lỗi. Không đưa họ tên hoặc giá trị thô của ô lỗi vào CSV |

Mọi POST gửi lại tệp đều cần tải lên và xem trước, cộng đúng quyền của thao tác. Không cần hai người. Một bác sĩ đủ quyền có thể xác minh và ghi trong cùng phiên bằng hai thao tác đã có. Không chấp nhận nhật ký xác minh cũ thiếu căn cứ vị trí bác sĩ làm căn cứ cho lệnh ghi mới. Chỉ cấp quyền trên dữ liệu giả trong kiểm thử.

## Màn hình cần duyệt

| Mở và thao tác | Ràng buộc và kết quả đã quan sát |
|---|---|
| Tiếp nhận → Tạo hồ sơ → nhập số đã có | Đối chiếu hai cột, đánh dấu tên và năm sinh khác. Sửa thông tin vừa nhập giữ nháp. Kiểm tra hồ sơ đã có cần xác nhận khi khác thông tin. Hủy giữ lại màn đối chiếu. Không tạo thêm, không gộp, không ghi đè và không mở lượt |
| Tiếp nhận → Theo dõi điều trị | Cần TRACK_OPEN_COURSES. Chọn hôm nay, 7 hoặc 30 ngày hay mở khoảng tùy chọn. Enter áp dụng, Escape hủy sửa. Tách ngày xác nhận chỉ định khi chưa bắt đầu và lần bắt đầu điều trị thực tế gần nhất. Người đã quay lại khám có thể chưa điều trị lại. Số đợt chỉ tính trang đang xem. Kiểm tên dài cùng năm sinh, phân trang, rỗng, mất quyền |
| Vị trí được cấp → Nhập lịch sử | Chọn tệp, đối chiếu, lọc và tìm nhóm. Bác sĩ kiểm gói, trạng thái đợt, người thực hiện và chứng từ trước xác minh. Người ghi đối chiếu cùng tệp, chọn nhóm đủ điều kiện rồi xác nhận. Trước khi ghi tách số cũ và dự kiến. Ghi xong hoặc đã có không đếm lại. Lỗi nêu dòng, trường, thiếu hay quá dài và cách sửa. Chi tiết chính sách mở khi gần ngưỡng cần rà, tổng hoàn tất không thay thế chu kỳ lâm sàng |
| Hệ thống → Nhật ký → Nhập lịch sử | Tách người thao tác, vị trí, thời điểm, kết quả và người xác minh. Hiển thị phần đầu dấu vân tay nội dung, không lưu tên tệp bệnh nhân. Nhật ký truy cập tệp tách khỏi nhật ký thay đổi theo nhóm. Thử lại cùng lệnh không nhân đôi nhật ký ghi nhóm |

### Liên kết và cạnh tranh

- Dùng mã nội bộ đã đối chiếu ở cột B. Giữ nguồn ở cột A cùng mã liệu trình, buổi, lần thực hiện và chứng từ. Chặn dùng mã tham chiếu bên ngoài của hồ sơ khác thay mã nội bộ. Đổi nguồn hoặc trùng khung thực hiện phải kiểm lại. Không tự ghép chỉ vì cùng tên, không tự cấp mã liên thông. Chưa có mẫu từ hệ thống bên ngoài để chứng nhận tương thích.
- Mỗi nhóm có giao dịch riêng. Kiểm lại phiên và vị trí, công tắc, quyền, bằng chứng, phiên bản và khóa bệnh nhân trước khi ghi. Khóa nhân viên khi đọc năng lực bằng FOR NO KEY UPDATE để khóa ngoại người xác minh có thể tham chiếu. Giữ khóa gốc khi thay tài nguyên. Phát thông báo sau commit. Kiểm thử lần đầu phát hiện deadlock, lần sau hai lệnh cho đúng một kết quả ghi và một yêu cầu đối chiếu lại.
- 95 nhóm đã ghi một lần ngay cả khi bỏ phản hồi và gửi lại cùng khóa. Sửa 5 nhóm, hai người cùng gửi lại cả tệp, 5 nhóm được ghi một lần và 5 kết quả cạnh tranh báo cũ. Đổi tên tệp, 100 nhóm đã có. Ghi đồng thời thêm một buổi vào đợt dở giữ 100 người, 100 đợt, 101 lượt, đúng 2/10 ở đợt liên quan. Không thêm việc hay giữ tài nguyên. Thu quyền khi đang chọn nhóm mới đủ căn cứ chặn cả ghi lẫn tải lỗi, ẩn bản xem trước.
- EXPLAIN (ANALYZE, BUFFERS) thử 50.000 hồ sơ giả tại máy phát triển. Tra mã nội bộ dùng patients_internal_code_key, 4 khối có sẵn, 0 khối đọc, 0,044 ms. Đối chiếu mã ngoài dùng patients_external_ref_code_key, 5/0 khối, 0,040 ms khi có và 3/0 khối, 0,032 ms khi không có. Kích thước hai chỉ mục 2.547.712 và 2.736.128 byte. Một phép đo có cache, không phải SLA. Dùng chỉ mục UNIQUE sẵn có, không thêm chi phí cập nhật chỉ mục mới.

## Kiểm thử và giới hạn

- OpenSpec kiểm nghiêm ngặt đạt 12/12 (7 change, 5 spec). Schema intent-driven hợp lệ, doctor không báo lỗi, check-process đạt 9/9. OC-07 hoàn thành 147/253 mục sau khi đánh dấu 4.28 và 7.35. Đã kiểm 44 ảnh trong báo cáo mở được ở kích thước gốc.
- npm run lint, npm run typecheck, npm run web:build, npm test, npm run test:pg. Đã kiểm 460 test unit/HTTP/frontend và 165 test PostgreSQL. Build Vite có cảnh báo chỉ thị use client của phụ thuộc.
- Chrome có cửa sổ trên dữ liệu giả cô lập. Chạy scripts/web-access-smoke.mjs, scripts/oc07-clinical-smoke.mjs --course-tracking, scripts/oc07-history-smoke.mjs và scripts/web-smoke.mjs. Hai nhân viên cùng tạo một số căn cước chỉ có một hồ sơ. Kiểm ba vai trò quầy, mẫu chưa cấp cá nhân, bác sĩ giả mạo người xác minh, chỉ tải mẫu, chỉ ghi, chuyển vị trí, thu hồi, phản hồi no-store, SSE, mất phản hồi, Excel và hồi quy 21 trang.
- Ảnh chụp web chạy thật cho 22 tình huống trên 1440×900 và 390×844, kèm kiểm bố cục 1024×768 và 320×680 cho Excel. Chưa thử iPhone/Android vật lý, bàn phím ảo thực, UAT nhân viên, nguồn Excel khách hàng hoặc diễn tập nâng cấp máy chủ. Phần bảo vệ và quyền ảnh nhỏ ở 6.15, QR và lưu ảnh 7.36 vẫn hoãn, cùng tính công và vật tư y tế.
- Bước tiếp theo đề nghị 7.28 về lựa chọn nhiệm vụ và giải thích phương án khi qua ca.

## Nguồn và giới hạn áp dụng

Đối chiếu [tệp 5](../../requirements/oc07-2026-12-22/5.md) 33:15–35:00 và 50:00–52:35, [tệp 6](../../requirements/oc07-2026-12-22/6.md) 10:55–12:20, [tệp 9](../../requirements/oc07-2026-12-22/9.md) 00:00–01:12 về nhận diện, tra cứu và tệp cũ. Q22A, Q73, Q74 và xác nhận mới của chủ dự án là căn cứ cho cách nhập theo nhóm, tách nguồn và quyền. [Luật Khám bệnh, chữa bệnh 15/2023/QH15, Điều 69](https://vanban.chinhphu.vn/?docid=207396&pageid=27160) và [Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15](https://vanban.chinhphu.vn/?classid=1&docid=214590&pageid=27160) là căn cứ rà soát bảo mật, giới hạn truy cập và truy vết. Sáu quyền và mốc theo dõi là lựa chọn của phòng khám. Không suy diễn quyền hành nghề từ tên vị trí, không đổi bệnh, giờ thực tế hay chỉ định để phục vụ thanh toán. Chưa kết luận đủ điều kiện vận hành thật.
