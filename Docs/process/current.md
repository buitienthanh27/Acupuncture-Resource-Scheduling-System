# ClinicFlow · Quyết định đang áp dụng

Đọc theo mã và công việc. Các liên kết là tài liệu tra cứu. [Nhật ký cũ](../_archive/decisions-2026-12-23.md) lưu nguồn và bằng chứng đến ĐP08. Chỉ tìm một mục bằng `rg -n "^## MÃ" Docs/_archive/decisions-2026-12-23.md`. Không coi kế hoạch hay trả lời phỏng vấn là kết quả chạy.

## OC07-SYSTEM

Chủ dự án ưu tiên Hệ thống trong bảy module. Thay hai lối thử quầy và sáu vị trí bằng **một website tại http://localhost:5173**, cùng trang đăng nhập. Dùng JWT Access Token, Refresh Token luân phiên và RBAC có thu hồi. Không triển khai thêm ứng dụng Windows. Xem [LAN-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) và [các việc cần kiểm](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa cho phép phát hành.

- **Lựa chọn B/A/B của chủ dự án**. Dùng `jsonwebtoken` và `@types/jsonwebtoken`, hai cookie HttpOnly cùng CSRF, quản trị được tạo mẫu vai trò và chỉnh từng quyền trong phạm vi một vị trí. Xem [thiết kế](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) và POS-01-S5–S6.
- Chủ phòng khám và Quản trị viên quản lý theo quyền. Sáu vị trí vận hành gồm Tiếp nhận, Điều phối, Bác sĩ, Hướng dẫn, Kỹ thuật viên, Hồ sơ. Một ngữ cảnh hoạt động. Không tự cấp vị trí hoặc quyền y tế cho tài khoản cũ.
- Kiểm quyền cả khi đọc, ghi, gửi lại, tải và nhận sự kiện. Phân biệt người nhập, người thực hiện và căn cứ. Giữ khôi phục Owner riêng. Phiên nghỉ 30 phút, tối đa 10 giờ, tác vụ nền không kéo dài.
- [Hạ tầng](../architecture/08-web-vps.md) dùng một nguồn ghi, VPS HTTPS, CSDL riêng. Sao lưu lúc 00:00 giờ Việt Nam. Chỉ luân phiên hai bản định kỳ trên VPS sau xác minh. Giữ kho phục hồi độc lập và hồ sơ gốc.

## Nghiệp vụ OC-07

| Khi làm | Tra đúng phần |
|---|---|
| Tiếp nhận, khám, hướng dẫn, điều trị, hồ sơ | [BRD và 10 xác nhận](../requirements/oc07-brd-review.md), [W1–W9](../requirements/oc07-web-review.md). Xác nhận đã đo, số đo tùy chọn. Đo, ghi hộ, hoàn thiện và ra viện là quyền riêng. |
| Xếp lịch, làm thêm, chèn pha | [ĐP01–ĐP08](../requirements/oc07-dispatch-review.md). Đủ năng lực và trống lịch trước khi xét lịch sử. Không dồn giờ thực tế. |
| Loại bệnh và kỳ hồ sơ | [Quyết định web](../requirements/oc07-web-review.md). Kỳ xuất cấu hình khởi tạo 7 ngày độc lập với nhắc rà soát loại chính ngày lịch thứ 21. Không tự đổi chẩn đoán. |
| Quyết định chi tiết | [Tra theo số OC-07](../requirements/oc07-decisions.md). Áp dụng sửa đổi mới hơn theo đúng phạm vi. Tính công và vật tư y tế đang hoãn. |

## OC07-DOCS

[Kết quả dọn tài liệu, bản Windows và kiểm thử trước khi triển khai Hệ thống](evidence/oc07-system-preflight-2026-12-23.md).

Theo yêu cầu giảm nội dung nạp vào agent, giữ ở đây kết luận còn hiệu lực và đường dẫn. Đặt kết quả kiểm tra ở `evidence/` theo chủ đề. Chỉ thay mục liên quan khi quyết định đổi. Không đưa lại biên bản dài, danh sách câu hỏi hoặc log vào AGENTS, cấu hình hay sổ này.
