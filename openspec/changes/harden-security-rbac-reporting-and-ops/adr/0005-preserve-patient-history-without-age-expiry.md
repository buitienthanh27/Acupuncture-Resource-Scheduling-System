# ADR-0005: Không tự xóa dữ liệu khách hàng theo tuổi dữ liệu

## Status

Accepted

Ngày ghi 02/12/2026, Asia/Bangkok. Chủ dự án yêu cầu: “Lưu toàn bộ dữ liệu của khách hàng không giới hạn ngày tháng có bao nhiêu lưu bấy nhiêu”. Nguồn tại [ARCH-REVIEW-Q02-Q08-20261202](../../../../Docs/process/records.md#arch-review-q02-q08-20261202).

## Context and Problem Statement

Hồ sơ người bệnh và lịch sử liệu trình/lượt đến/thủ thuật/mã bệnh được dùng để báo cáo, ưu tiên người đã phục vụ và kiểm tra giới hạn. Cần tách thời hạn lưu dữ liệu nghiệp vụ khỏi thời hạn giữ từng bản backup.

## Considered Options

- Giữ dữ liệu khách hàng thuộc phạm vi MVP mà không tự xóa chỉ vì đã cũ.
- Đặt thời hạn tự hết hạn/xóa dữ liệu nghiệp vụ theo tuổi.

## Decision Outcome

Chọn giữ dữ liệu không tự hết hạn theo ngày tháng. Phạm vi là dữ liệu khách hàng mà ClinicFlow thu thập theo MVP đã chốt, gồm hồ sơ/liệu trình/lượt đến/chỉ định/mã bệnh/thực hiện và lịch sử liên quan; không mở rộng sang thu thập toàn bộ bệnh án ngoài phạm vi.

Không có tác vụ tự xóa lịch sử vì quá số ngày/tháng hoặc vượt số bản ghi của dataset kiểm thử. Clinical-operations giữ dữ liệu theo ownership hiện hành; các danh mục/người thực hiện đã được dùng phải còn truy vết được.

Thiết kế truy vấn lịch sử cần phân trang/lọc phù hợp, theo dõi dung lượng và tăng tài nguyên khi dữ liệu phát triển. Không cam kết dung lượng vật lý vô hạn hoặc thời gian truy vấn cố định với mọi khối lượng dữ liệu.

Thời hạn giữ bản sao lưu là quyết định riêng, được chốt ở lượt tiếp theo tại [ADR-0006](0006-retain-all-created-backups.md): giữ mọi backup đã tạo. Quyết định giữ hồ sơ không kéo dài phiên đăng nhập/cache hoặc thay đổi RPO15 phút đã chọn.

### Consequences

- Good: Bảo toàn lịch sử theo bệnh nhân qua nhiều năm/liệu trình, không làm mất căn cứ đếm thủ thuật và báo cáo.
- Bad: Dữ liệu và thời gian backup/restore tăng theo thời gian; cần quản lý dung lượng và kiểm thử bằng profile tăng trưởng.
- Follow-up: NFR-12 kiểm lịch sử cũ vẫn truy vấn/đếm được; định lượng profile tăng trưởng và chốt retention backup trước apply.
