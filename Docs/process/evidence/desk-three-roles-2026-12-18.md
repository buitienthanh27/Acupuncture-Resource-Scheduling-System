# ClinicFlow tại quầy · Ba vai trò và hồi quy OC-01 đến OC-04

18/12/2026 · [Quyết định](../records.md#desk-roles-20261218) · [Ma trận](../../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) · [Hướng dẫn ngoại tuyến](ClinicFlow-Review-OC01-OC04.html) · [Mở demo trên máy phát triển](../../../ClinicFlow-Demo.cmd)

## Thử các thay đổi

| Phím | Thử tại quầy | Kết quả cần thấy |
| --- | --- | --- |
| Ctrl+2 · Điều phối viên | Tiếp nhận → Thêm bệnh nhân → tìm BN-005 → chọn Hà Mẫu | Lịch sử có buổi đã thực hiện với Minh Mẫu. Xem tiến độ và thông tin trước khi nhận lại. Thử BN-001 để thấy lượt đã có. Không tạo trùng. |
| Ctrl+2 | Tìm một tên mới rồi dùng từ khóa để tạo hồ sơ. Nhấp bên ngoài, thử Escape và Tiếp tục nhập. | Không mất phần đang nhập. Chỉ Bỏ thay đổi mới đóng biểu mẫu đã sửa. Bấm ngoài khi chỉ xem một giường đóng chi tiết, không bấm xuyên xuống bảng. |
| Ctrl+3 · Quản trị viên | Danh mục → Mã bệnh → Sửa DEMO-01 → sửa tên, điền người duyệt và lý do → Lưu và áp dụng | Hộp thoại hiển thị thay đổi và tác động. Kiểm phiên bản mới và lịch sử. Tương tự cho thủ thuật và gói. Có thể lưu nháp trước. Ngừng dùng giữ lịch sử. Chính sách đang hiệu lực cần có bản thay thế. |
| Ctrl+1 · Chủ phòng khám | Kiểm quyền quản lý như Ctrl+3, sau đó đổi về Ctrl+2 | Quầy còn đủ thao tác tiếp nhận và điều phối. Chỉ quản lý được sửa danh mục, chính sách, năng lực và thông số ưu tiên. |

Menu Demo đổi tài khoản bằng phiên giả đã tạo sẵn. Lưu thao tác trước khi đổi. Nút X thu nhỏ, Ctrl+Q và xác nhận thoát sẽ xóa bộ dữ liệu của lần demo này. Kịch bản trên dùng 5 hồ sơ giả, gồm 4 lượt đang hoạt động và một người có lịch sử. Ảnh kiểm thử trong báo cáo dùng bộ dữ liệu độc lập.

## Phạm vi đã kiểm

Nền main `1697c44f66a5c9d0ca7399626ddf8f45f3be1768` và thay đổi cục bộ. SHA-256 của 248 tệp nguồn, kiểm thử, scripts và cấu hình build là `f3c4ebb5a97e98eb4d2de75b21b7b613ebdbb7ec1bfc1885c8ae005ad3eac442`. Tính theo tên tệp từ Git đã sắp xếp trong src, tests, scripts, package.json, package-lock.json, tsconfig*.json, ghép tên, byte 0, nội dung thô, byte 0. Không gồm tài liệu, bản build hay tệp tạm.

Máy phát triển Windows, Node.js 24.21.0, Chrome 159.0.8154.107, Electron và PostgreSQL 18 cục bộ. Kiểm thử dùng cơ sở dữ liệu clinicflow_test với schema cô lập, dữ liệu giả. Chạy tại thư mục gốc sau khi dịch vụ thử sẵn sàng.

| Lệnh | Kết quả thực tế |
| --- | --- |
| `npm run check` | Đạt ESLint, kiểm ranh giới năm tầng và ba module, TypeScript và build. Đạt 231/231 bài trong 26 tệp unit, HTTP và React, 81/81 bài trong 27 tệp tích hợp PostgreSQL. |
| `npm run test:browser` | OC-01 đạt kiểm tra bundle, hai nguồn phục vụ, bốn trạng thái kết nối, thử lại bằng bàn phím ở 1440×900 và 1024×768. |
| `npm run test:desktop` | Đạt kiểm tra HTTPS, phiên khởi động, cách ly renderer, chứng chỉ sai, mở lần hai, lỗi tiến trình, thu nhỏ và thoát an toàn. ERR_FAILED do phép thử từ chối kết nối sai chứng chỉ. |
| `npm run test:resources` | OC-02 đạt. Nhấp ngoài, focus, giữ dữ liệu khi hủy, thay đổi trạm, kỹ năng, lịch, nháp, duyệt, áp dụng bản mới ở màn hình gọn, xem theo quyền. |
| `npm run test:intake` | OC-03 đạt. Tìm và chọn hồ sơ ngay khi thêm, hồ sơ mới từ từ khóa, cảnh báo trùng, hủy hộp thoại, tiếp nhận, khám, chỉ định, nhập CSV và Excel trong một phiên. |
| `npm run test:dispatch` | OC-04 đạt. Thao tác nhiều giường, đóng chi tiết khi nhấp ngoài và tránh đóng khi kéo từ bên trong, ngoại lệ, dự báo, mô phỏng. |
| `node scripts/verify-dispatch.mjs` | Cặp giả lập pairV1 có 1 và 2 lượt kịp ca, chênh tổng chờ −1.020.000 ms. Hai lần dừng ở BEST_FOUND. Không suy ra công suất thực tế từ cặp này. |
| `npm run test:demo` | Đạt Electron với OWNER, TEAM_LEAD, ADMIN, xem người đã phục vụ BN-005, màn hình điều phối và mô phỏng. |
| `node --env-file-if-exists=.env scripts/demo/schema.mjs` | 26 bảng, 359 trường, 67 khóa ngoại từ migrations. Đối chiếu và mở 30 nhóm hướng dẫn, 77 ảnh trong Chrome ngoại tuyến. Thử phóng to, Escape, tìm kiếm, liên kết cột và khóa ngoại. Không có lỗi trang hoặc yêu cầu mạng ngoài. |

## Đối chiếu yêu cầu

- SEC-02-S1…S9 và IAM 020. [Kiểm 55 hành động](../../../tests/unit/identity.test.ts) và [kiểm chuyển đổi](../../../tests/integration/identity.test.ts). Chủ phòng khám và Quản trị viên có 55 quyền ứng dụng, Điều phối viên có 44. Khôi phục Owner và giữ khóa sao lưu là điều kiện riêng. Đối chiếu tên và nhóm được phép của cả 55 mục giữa tài liệu và mã, không lệch. Thử nâng từ tập vai trò cũ trong giao dịch rollback, giữ các quyền hợp lệ, thu hồi phiên, khóa tài khoản mất hết vai trò, không cấp bù lên quyền cao hơn.
- CAT-07, CAT-09-S8. Duyệt nháp và áp dụng trực tiếp cần người duyệt, lý do, đúng phiên bản và ảnh hưởng. Kiểm từ chối sai quyền, thay đổi tác động, gửi lặp và nhật ký. [Kiểm HTTP](../../../tests/http/catalog.test.ts) và [thao tác tại quầy](../../../tests/desktop/resources.test.ts).
- INT-01-S3 và INT-10. [Tích hợp](../../../tests/integration/intake.test.ts) kiểm lịch sử nhập và tên nhân viên. [Tương tác](../../../tests/desktop/intake.test.ts) kiểm tra hai kích thước màn hình, xác minh và ghi nhóm hợp lệ trong cùng phiên. Không bỏ xác nhận chuyên môn và không dùng tên tài khoản thay người thực hiện.
- UI-09/10 và DSP-05/16. [Hộp thoại dùng chung](../../../src/frontend/src/features/Confirmation.tsx), [kiểm điều phối](../../../tests/desktop/dispatch.test.ts). Thử các ngăn đại diện ở hai cỡ. Không suy rộng thành mọi tổ hợp thiết bị, màn hình, phím và độ trễ.

## Giới hạn và quay lui

Đã kiểm ở môi trường phát triển. Chưa cài trên máy khách, chưa đo hiệu năng máy đích, chưa chạy UAT hay chuyển dữ liệu thật. Chỉ triển khai OC-01 đến OC-04 và phần IAM 020. Chức năng thực thi tại giường OC-05, báo cáo Excel thực hiện ngày và vận hành sao lưu OC-06 còn theo kế hoạch. Màn hình Mô phỏng dùng dữ liệu giả.

Với cài đặt cũ, [quy tắc nâng cấp 020](../../architecture/02-database-lld.md#cập-nhật-quầy-ngày-18122026) cần bản sao đã kiểm và bảo trì tách biệt. Có thể rollback khi chưa commit. Sau commit, nếu cần quay lui thì phục hồi đồng bộ bản dữ liệu trước nâng cấp và mã tương ứng, đối chiếu tài khoản và nghiệp vụ trước khi mở lại. Không khôi phục phiên cũ hoặc đoán vai trò bị gỡ.

[Kiểm tra OpenSpec và quy trình](desk-three-roles-checks-2026-12-18.json) được ghi riêng với mã băm tài liệu.
