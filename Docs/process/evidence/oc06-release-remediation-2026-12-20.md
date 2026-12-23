# ClinicFlow · Kiểm hồi quy sau rà soát bộ cài

Căn cứ là nhánh main `834a93d9c45b12795e3bc5b769adba7155fb3cb7` cộng thay đổi trong workspace. Kiểm trên Windows 11 x64 build 26300 và PostgreSQL 18.7 bằng hồ sơ thử. Định danh payload cuối `7602398dc4e6daa3aa5b461507717b4af0962ea5aff6e6982c0cebca48899899`.

| Ca | Phép kiểm | Kết quả |
| --- | --- | --- |
| INT-10-S15 | `tests/unit/history-import.test.ts` đọc mẫu và workbook có AA/AB rỗng đã định dạng | Đạt. So kết quả với workbook gốc. Thử từ chối địa chỉ trùng và dữ liệu có giá trị ngoài mẫu. |
| OPS-07-S10 | `CLINICFLOW_TEST_RESTORE=1 node scripts/windows/test-release.mjs` dùng Node đi kèm và thư mục Windows TEMP ngoài repo | Đạt trên manifest cuối. Payload có fflate và mẫu Excel đọc được bằng trình đọc thật. Backend khởi tạo, bàn giao và đăng nhập được. PostgreSQL, sao lưu và PITR cục bộ chạy trên thư mục thử riêng. |
| OPS-07-S11 | PowerShell ACL nâng quyền trên thư mục giả, thử chuyển tệp cũ hai lần và kiểm tài khoản thường | Đạt. Tài khoản đang đăng nhập được chấp nhận khi nâng quyền cùng danh tính. Ca khác danh tính được mô phỏng và bị từ chối. Người trực chưa nâng quyền bị từ chối đọc hai tệp xác thực giả nhưng ghi được tệp thông thường. ACL thư mục cha gỡ quyền thay thế private của người trực. LocalService có quyền trên tệp tác vụ và vắng mặt ở thư mục bảo trì. |
| SEC-01-S6 | Demo Electron với PostgreSQL tách biệt | Đạt. Sau đóng xuống khay rồi mở lại, bản nháp mã bệnh nhân và tham số URL còn nguyên. Sau khi loại cookie phiên, mở lại hiện yêu cầu đăng nhập và giao diện trước đó bị ẩn. |
| Luồng quầy trên Chrome | `tests/desktop/accounts-reports.test.ts` và `tests/desktop/intake.test.ts` | Đạt 2/2 với cơ sở dữ liệu PostgreSQL thử và bundle production. |
| Kiểm nguồn và quy trình | `npm run check`, build mode production, OpenSpec và `node scripts/check-process.mjs` | Đạt 309 bài unit/HTTP/React, 115 bài tích hợp PostgreSQL, lint, kiểm kiểu và build. OpenSpec strict đạt 11/11, schema hợp lệ, doctor sạch và quy trình 9/9. |

## Bộ cài và phục hồi cục bộ

Đã build `build-setup.mjs` ở hai chế độ `check` và `release`. Bản SetupCheck chạy từ thư mục Windows TEMP ngoài repo, trả mã 0. Thư mục hồ sơ và dữ liệu vẫn rỗng. Thư mục chương trình chưa được tạo. Setup phát hành cùng manifest đã build và đối chiếu checksum.

| Tệp | SHA-256 |
| --- | --- |
| SetupCheck | `2b1daa6cd14e1a94ca9b1ccc481322e702e6616410dda190a03c2c804c8c744a` |
| Setup | `14e5dca615a6083d6f1efcd9c3bfa3d1ddc5075f21d1b0569d7ef8bb7abda841` |

Chạy payload cùng manifest ngoài repo xác nhận 26 bảng, ràng buộc, audit, thu hồi phiên cũ và phục hồi tới mốc WAL. Trên dữ liệu giả, điểm phục hồi cách lúc bắt đầu 4.578 ms. Hoàn tất đối chiếu sau 24.183 ms, gồm 257 ms chờ khóa mô phỏng. Các số đo này dành cho fixture cục bộ. Không dùng để chấm RPO/RTO của phòng khám.

## Ranh giới vận hành

Bộ cài giữ phương án một tài khoản Windows tại trạm. Nếu kỹ thuật nhập tài khoản admin khác khi xác nhận UAC, cài mới và bảo trì dừng trước khi ghi bộ chương trình của trạm. Khi cần chuyển sang tài khoản Windows chuẩn riêng, phải thiết kế bước đăng ký và cấp quyền theo danh tính người trực. Mật khẩu bảo trì được tách khỏi tệp tác vụ. LocalService vẫn là danh tính dùng chung đã chốt cho tác vụ hiện tại. Việc kiểm fixture không bao gồm cơ chế thay tài khoản dịch vụ hoặc cấp quyền máy vận hành thực tế.

ACL giới hạn tài khoản đọc tệp trước khi sử dụng DPAPI. DPAPI CurrentUser vẫn gắn phiên làm việc với danh tính Windows tương ứng. [Phạm vi DPAPI](https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.dataprotectionscope?view=windowsdesktop-9.0) · [Quyền hệ thống tệp](https://learn.microsoft.com/en-us/dotnet/api/system.security.accesscontrol.filesystemrights?view=netframework-4.6.1).

Phần khay hiện kiểm trạng thái phiên qua yêu cầu thụ động trước khi cho xem lại nội dung. Khi xác minh không thành công trong cửa sổ đang ẩn, yêu cầu mở lại đi qua màn hình xác thực. Mọi kiểm tra giữ giới hạn phiên đã chốt.

Giữ nguyên các mục nghiệm thu 6.27, 6.28, 6.30, 6.32 và 7.1. Ca ngoài repo kiểm độc lập đường dẫn và dependency. Ca trên Windows sạch không Internet, chuyển máy thật, khởi động trước đăng nhập và Cloudinary thật cần bằng chứng riêng. Bản đã cài trên PC chưa được nâng cấp lên manifest này.
