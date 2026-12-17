# OC-02 · Giường và máy, dữ liệu nhân viên và ca

Ngày 17/12/2026, Asia/Bangkok, Windows x64. Nền local main `1350d1f5aa9333cbee6aaceab3cdadfe5b0cebed` cùng các thay đổi OC-02 và IAM 020 chưa commit. Node.js 24.21.0, PostgreSQL 18 thử nghiệm qua Docker, Chrome 159.0.8154.107 và Electron 45.8.0. [Quyền triển khai](../records.md#oc02-resources-and-next-20261217) · [Thiết kế đã nhận](../../design/stitch/03-resources-review.md) · [Kế hoạch](../../../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md).

**Tiến độ 42/48.** Đạt 5.1 cho các luồng đã nhận thiết kế và 5.7 ở biên giao tiếp OC-02. Đã kiểm phần đọc tải của 5.2. Chưa triển khai các UI khác, chưa nghiệm thu toàn gói.

## Minh chứng từ bản build

Ảnh do trình duyệt chụp khi dùng dữ liệu giả trong schema riêng. Không dùng hồ sơ bệnh nhân hoặc tài khoản của quầy.

| Thao tác | Ảnh |
|---|---|
| Trước khi thay M03 tại G03 | [1440×900](oc02-resources/swap-1440.png) · [1024×768](oc02-resources/swap-1024.png) · [Bảng](oc02-resources/table.png) |
| Yêu cầu ngừng dùng trong khi còn điều trị | [G05](oc02-resources/retire.png) |
| Sau thay máy, sửa G03 và thêm G10 | [Danh sách trạm](oc02-resources/stations.png) |
| Tạo máy lưu động M12 | [Máy](oc02-resources/machines.png) |
| Quyền Lễ tân sau các lệnh trên | [Chỉ xem](oc02-resources/read-only.png) |

## Kiểm tra

| Lệnh | Kết quả và phạm vi |
|---|---|
| `npm run check` | Đạt kiểm tra ranh giới, ESLint, TypeScript, build, 74 bài trong 13 tệp unit/HTTP/React, 28 bài trong 5 tệp PostgreSQL. Còn cảnh báo đóng gói chỉ thị “use client” của React Router. |
| `npm run test:resources` | [Chrome + Express HTTPS cục bộ + PostgreSQL](../../../tests/desktop/resources.test.ts) đạt. Khởi tạo vai trò thử trên schema biệt lập, đăng nhập qua HTTP, cookie Secure và CSRF thực. Kiểm Tab, Shift+Tab, Esc trả focus, không tràn ngang, nút ngăn tối thiểu 48 px, giữ lựa chọn và bản nháp khi đổi bảng, lịch sử sau khi thay, chuyển chờ ngừng dùng, thêm và sửa trạm, thêm máy và Lễ tân chỉ xem. |
| `npm run test:browser` | Đạt quét bundle, bốn trạng thái kết nối và hai cỡ màn hình qua Chrome. |
| `npm run test:desktop` | Đạt kiểm khởi động Electron, cách ly renderer, từ chối webContents/chứng thư sai, một phiên chạy và đóng host. Các cảnh báo ERR_BLOCKED_BY_CLIENT và ERR_FAILED đi kèm phép thử từ chối. Không phải nghiệm thu ngăn tài nguyên trên bộ cài thật. |

### Truy vết và tự rà soát

- **CAT-01-S1/S2 và CAT-02-S1/S2.** [React](../../../tests/frontend/resources.test.tsx), [ghi qua IAM 020](../../../tests/integration/identity.test.ts) và [Chrome](../../../tests/desktop/resources.test.ts). Trước khi nối API, truy vấn danh sách tổng hợp trả 404. Sau thay đổi, kiểm quyền đọc, lịch sử giới hạn Owner/Admin, cập nhật cùng phiên bản, hai khoảng gắn liền nhau và phát lại cùng khóa. Kho cất lưu ở `machines.storage_zone` riêng với vị trí và lịch sử gắn. Bản 010 đang phát triển được thử trên schema mới. Chưa có bằng chứng nâng cấp từ schema 010 cũ đã triển khai.
- **Phục hồi UI.** Bài thử Chrome ban đầu phát hiện focus thoát ngăn khi Tab ở 1024×768. Đã giữ Tab và Shift+Tab trong ngăn. Đã khai báo favicon cục bộ để tránh 404. [10 kiểm thử React](../../../tests/frontend/resources.test.tsx) gồm trùng mã, máy đang bận/đã gắn/lưu động, mất phản hồi sau ghi, xung đột, tải lại đối chiếu, từ chối quyền và dữ liệu trống. Không tự gửi lại lệnh. Chỉ dùng lại khóa khi nội dung và đích lệnh giữ nguyên. Tải lại bản ghi sau xác nhận từ API.
- **CAT-03/06.** [Kiểm thử đọc tải](../../../tests/integration/identity.test.ts) tái hiện thiếu API, sau đó kiểm 401 và xác thực thực tế qua 020. Trạng thái đi làm, yêu cầu nghỉ chờ bàn giao và trần được đọc lại qua bộ API mới. Số việc thật, số giám sát và số việc dự kiến lấy từ cổng lâm sàng thử. Không trả danh sách ID kế hoạch cho màn hình. Tải của phiên điều trị thật và kiểm giao diện nhân viên chưa chạy.
- **CAT-08-S2 và INT-04/07/08.** [Hai yêu cầu cùng phiên bản](../../../tests/integration/identity.test.ts) cho một 200 và một 409, tăng phiên bản một lần, cùng một bản chụp ca, một audit lưu cả hai giá trị. [Kiểm cổng trên PG](../../../tests/integration/catalog-writes.test.ts) đọc lại qua `OperatingWindowPort.current(tx, true)` sau khi khóa dòng vận hành. Ca cũ vẫn mở theo bản chụp dù lịch mới đã lưu. Tới hạn trả về không nhận, gia hạn hợp lệ cho nhận lại, tạm dừng ngăn nhận. Đối chiếu [thiết kế phía tiếp nhận](../../../openspec/changes/implement-course-intake-and-initial-exam/design.md). Lệnh ghi bệnh nhân thật còn thuộc OC-03.

## Giới hạn

- Ứng dụng mặc định vẫn vào màn hình kết nối. Tuyến `/resources` cần phiên hợp lệ và cổng triển khai đã xác minh. Không tạo đăng nhập mẫu hoặc bật truy cập dữ liệu trong bản mặc định. Trong bài kiểm tra, nguồn xác nhận bàn giao, công việc, chiếm máy và thông báo sau giao dịch được thay bằng bộ thử. Chưa kiểm xác nhận trên máy của phòng khám, SSE, công việc lâm sàng thật, báo cáo hoặc UAT.
- 5.2, 5.3, 5.4 và 5.6 chờ [thiết kế tương ứng](../../design/stitch/README.md). Kiểm tra 5.5 và 5.8 cần các luồng còn lại. Chưa triển khai OC-03 hoặc OC-04. Quyền tiếp tục theo thứ tự đã được ghi nhận.
