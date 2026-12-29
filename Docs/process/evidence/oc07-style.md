# OC07-STYLE · Kiểm tra định dạng ngày 29/12/2026

Kiểm trên máy phát triển với Node.js 24.21.0, từ `f578262` có thay đổi chưa commit. Đối chiếu với nội dung trên đĩa ngay trước khi định dạng để giữ cả phần đang sửa song song. Chỉ thêm phụ thuộc phát triển. Giữ nguyên phiên bản các gói đã có trong lockfile.

| Phép kiểm | Kết quả |
| --- | --- |
| `npm run prettier:fix` rồi `npm run prettier` | Đạt. Đã định dạng 674 tệp trong `src` và `tests`. Chín tệp cần lượt thứ hai để ổn định xuống dòng. SQL, SVG và tệp giấy phép giữ nguyên. |
| Đối chiếu trước và sau | Cấu trúc JavaScript sau khi dịch TypeScript khớp khi bỏ thông tin vị trí, chú thích và ghép các đoạn chữ JSX liền nhau. CSS, HTML và JSON khớp sau chuẩn hóa. |
| `npm run lint` | 0 lỗi. Kiểm tra kiến trúc đạt trên 246 tệp backend và 205 tệp frontend. |
| `npm run typecheck` và `npm run build` | Đạt. Trình đóng gói cảnh báo về chỉ thị `use client` của thư viện. |
| `npm test` | Trước khi định dạng, 578/578 ca đạt sau khi tách bản sao tạm khỏi phạm vi Vitest. Sau khi định dạng, 579/579 ca đạt, gồm một ca được thêm song song. |
| `npm run test:pg` | 180/180 ca đạt trên PostgreSQL 18.7 tạm tại localhost với dữ liệu giả. Đã dừng cụm thử. |
| `node scripts/check-process.mjs` | Chưa đạt. Mục OC07-85 đã trỏ tới tệp còn thiếu `evidence/oc07-stations-g6.md` trước đợt định dạng này. |

## Rà 76 cảnh báo ESLint

Trước khi sửa có 49 cảnh báo Fast Refresh, 21 cảnh báo về Hook, 4 phép gán dư, 1 biểu thức lọc ký tự và 1 lỗi thiếu nguyên nhân. Tách component khỏi hàm, Hook và hằng số, giữ nguyên đường dẫn trang và cách nạp trang. Tách phụ thuộc của từng tác vụ để giữ nhịp tải, hủy kết quả cũ và khôi phục focus. Bộ lọc Excel cũ và mới cho cùng kết quả trên 1.114.112 mã Unicode. Lỗi đọc tệp phục hồi giữ thông báo cũ và bổ sung nguyên nhân qua `cause`.

| Phép kiểm sau khi sửa | Kết quả |
| --- | --- |
| `npm run lint` và ESLint với `--max-warnings 0` | 656 tệp, 0 lỗi, 0 cảnh báo. Giữ cấu hình, không thêm chỉ thị bỏ qua. Kiểm tra kiến trúc đạt trên 246 tệp backend và 231 tệp frontend. |
| `npm run prettier`, `npm run typecheck`, `npm run build`, `npm run build:desktop` | Đạt. Còn cảnh báo đóng gói `use client` của thư viện. |
| `npm test -- --exclude "tmp/**"` | 582/582 ca đạt trong 85 tệp. Loại bản sao thử bên dưới `tmp`. Ba ca mới kiểm tra cuộn lịch, hẹn giờ tải lại và focus sau khi đóng menu. |
| `npm run test:pg` | 180/180 ca trong 57 tệp, dùng PostgreSQL 18.7 tạm và dữ liệu giả. |
| `node scripts/check-process.mjs` | 9/9 kiểm tra đạt. Tệp bằng chứng OC07-85 đã có khi chạy lại. |
| Chrome 159 trên localhost | `scripts/oc07-team-smoke.mjs --dispatch` đạt với 10 lượt giả. `tests/desktop/browser-smoke.mjs` đạt trên Vite và bản dựng, kiểm tra kết nối, bàn phím và bố cục ở 1440×900 và 1024×768. Đã dừng cụm thử. |

Chưa chạy ứng dụng Electron hoặc toàn bộ kịch bản đầu cuối của bảy module.
