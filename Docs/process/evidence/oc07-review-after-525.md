# Đối chiếu báo cáo ClinicFlow sau OC-07 5.25

Ngày 27/12/2026. Báo cáo gửi đến dựa trên mốc `b6c89c4`. Đối chiếu dưới đây dùng `main` tại `a0b3368` và các thay đổi 5.25 đang chờ duyệt. Kho theo dõi từ xa được đọc qua tham chiếu cục bộ, chưa kiểm trực tiếp máy chủ Git.

**Kết luận** — Có thể tiếp tục kiểm thử web cục bộ với dữ liệu giả. Ưu tiên rà quyền truy cập kho trước khi chia sẻ. Chưa đủ bằng chứng chạy thật tại phòng khám. Điểm số của báo cáo chỉ phản ánh nhận định tại thời điểm đánh giá.

| Chỉ số | Báo cáo cũ | Lần kiểm này |
| --- | ---: | ---: |
| [Việc OC-07 đã đánh dấu](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) | 143/253 | 165/253 |
| [Kiểm thử đơn vị, HTTP, giao diện](oc07-concurrent-assignments.md) | 452 | 501 đạt |
| Kiểm thử PostgreSQL | 165 | 174 đạt |
| Tệp backend kiểm bằng AST | 220 | 239, giữ 5 tầng và 3 miền |
| Tệp SQL trong backend | 28 | 36 |

## Sáu kết luận cần hành động

1. **Ưu tiên cao nhất — dữ liệu trong Git.** `git ls-files` trả về 10 tệp M4A, 1 MP4 và 84 tệp trong `.archify`. Chúng đã được theo dõi từ `2ba743e`, có trong lịch sử của cả `main` và tham chiếu `origin/main` lưu cục bộ. Commit 7.49 không thêm hay sửa các tệp này. Chưa xác nhận ai có thể truy cập hoặc đã tải về. Đã kiểm [quy tắc bỏ qua](../../../.gitignore) cho bốn trường hợp bằng `git check-ignore --no-index`. [Git vẫn theo dõi và có thể ghi thay đổi vào các tệp cũ](https://git-scm.com/docs/gitignore). Cần xác minh chế độ riêng tư, người và dịch vụ có quyền đọc, các bản sao và phạm vi được phép giữ. Sau khi có quyết định, tách bản gốc vào nơi lưu được kiểm soát và thống nhất [cách xử lý lịch sử](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository) với người đang giữ bản sao. Chưa xóa, bỏ theo dõi, sửa lịch sử hoặc đẩy mã.
2. **Kiến trúc frontend.** Đếm 161 tệp TS/TSX trong src/frontend/src, gồm dòng trống bên trong và loại khoảng trắng cuối tệp. Thư mục features có 12.202/14.731 dòng (82,8%), 96 tệp. Không so trực tiếp với 90% nếu khác cách tính CSS. [Kiểm tra import](../../../scripts/architecture.mjs) đã chạy trong lint, ngăn thêm phụ thuộc ngược từ apis, types, shared, utils lên pages hoặc features và chặn dùng phần riêng của trang từ trang khác, hooks, components. Giữ bảy quan hệ trực tiếp đã có, trong đó bốn chỉ nhập kiểu. Ưu tiên tách kiểu lâm sàng và nguồn lực trước, rồi đến API lịch sử, biểu tượng của Feedback và client tài khoản. Bộ kiểm chỉ xét import trực tiếp trong các thư mục đã nêu, chưa chứng minh toàn bộ cây đã chuyển xong.
3. **Nhánh desktop.** [Điểm khởi động](../../../src/frontend/src/main.tsx) và [bộ lệnh kiểm kiểu](../../../package.json) còn hỗ trợ mã cũ. Duy trì đường web hiện hành. Trước khi gỡ cần rà thành phần dùng chung và kiểm hồi quy trên cả sáu vị trí.
4. **Phiên sau khởi động lại.** [Bộ ký](../../../src/backend/infrastructure/security/jwt.ts) có khóa mặc định theo tiến trình. [Router](../../../src/backend/presentation/routers/browser.ts) và [HTTP client](../../../src/frontend/src/utils/http.ts) có cơ chế yêu cầu gia hạn khi đủ điều kiện. Chưa thể kết luận tất cả người dùng bị đăng xuất hoặc mọi thao tác sẽ tự khôi phục. Cần thử khởi động lại với hai máy, gồm phiên hợp lệ và đã thu hồi, CSRF cũ, nháp, phản hồi ghi bị mất và SSE. Không tự gửi lại quyết định khi chưa biết kết quả.
5. **Khôi phục.** [Hai bản nửa đêm trên một VPS](../../architecture/08-web-vps.md) vẫn cùng chịu rủi ro mất máy. Cần bản nền, [lưu WAL liên tục](https://www.postgresql.org/docs/18/continuous-archiving.html) ở nơi độc lập, cảnh báo độ trễ và phục hồi thử có đo thời gian. RPO 15 phút và RTO 30 phút vẫn là mục tiêu. Chưa diễn tập VPS.
6. **Nghiệm thu.** 7.24, 2.11, 4.14, 5.15, 6.12, 7.28 và 7.29 đã được đánh dấu. Nhóm 1 đạt 1/20, nhóm 8 đạt 0/25, nhóm 9 đạt 0/6. Bốn kích thước Chrome trên cùng máy chưa đáp ứng 6.11. Cần G2 cho phần thực địa của 7.17, gồm quy trình dừng, cách gọi ra viện, cặp pha và đối chiếu phần mềm cũ. Chưa dùng số ca kiểm thử để thay nghiệm thu của phòng khám.

## Căn cứ và thứ tự tiếp theo

Ở phần dữ liệu cá nhân, cập nhật dẫn chiếu Nghị định 13/2023 trong báo cáo theo [Luật 91/2025/QH15](https://vanban.chinhphu.vn/?docid=214590&pageid=27160) và [điều khoản hiệu lực Nghị định 356/2025/NĐ-CP](https://congbaocdn.chinhphu.vn/180507251028987904/2026/1/17/cong-bao-so-18-ngay-18-01-46924signed-1768637757042330005940.pdf#page=38) từ 01/01/2026. Chưa có căn cứ kết luận đã lộ dữ liệu. [Bằng chứng 5.25](oc07-concurrent-assignments.md) ghi riêng nguồn chuyên môn, mốc bản trích và quyết định D07, D11, W5A, W7A.

Tiếp theo nên ghép bước bàn giao đã kiểm vào cấu hình 4.41, kiểm nhắc tồn và phần API tương ứng ở 6.21. Tiếp tục rà 4.11, 4.23, 4.24 theo từng kịch bản. Giữ riêng phần giá máy đang hoãn. Chạy thử hai máy qua HTTPS và khôi phục trên môi trường thử trước khi đề nghị nghiệm thu vận hành.
