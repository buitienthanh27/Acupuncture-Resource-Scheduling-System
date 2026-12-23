# ClinicFlow · Web OC-07

Đọc theo việc. Chỉ mở [quyết định hiện hành](Docs/process/current.md) khi cần định hướng và [README](README.md) khi chạy thử. Dùng `rg -n` tìm mã yêu cầu trong [OC-07](openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md), đọc đúng mục và kịch bản liên quan. Không nạp hàng loạt tài liệu, bằng chứng, bản ghi âm, OC-01–06 hoặc `Docs/_archive`. Chỉ tra lịch sử theo mã khi có mâu thuẫn. Quyết định web mới thay thế phần Windows tương ứng.

## Cách ra quyết định

- Xác minh câu hỏi bằng mã, spec hoặc kiểm thử. Nêu giới hạn và phản biện có căn cứ, đề xuất 2–3 lựa chọn khi cần quyết định. Câu hỏi không tự cho phép sửa. Tiếp tục phần đã giao và không hỏi lại việc đã chốt.
- Ưu tiên Hệ thống. Một website, một đăng nhập, JWT Access Token, Refresh Token và RBAC theo hành động, vị trí đang dùng và đối tượng được giao. Không cộng quyền, tự cấp quyền mới, suy ra đi làm từ đăng nhập hoặc nhầm người ghi với người thực hiện. Tạm hoãn tính công và vật tư y tế.
- Giữ 5 tầng chung trong `src/backend`, hợp đồng công khai giữa các miền, chỉ chủ bảng ghi. Giao dịch dùng `PgUnitOfWork`, khóa và kiểm lại quyền, chống lặp và ghi nhật ký trong giao dịch, phát SSE sau commit. Xem [kiến trúc](Docs/architecture/03-backend-lld.md) đúng phần cần sửa.
- Theo [quy trình](Docs/process/handbook.md) và `karpathy-guidelines`. OpenSpec dùng explore → update/propose → apply → verify theo giai đoạn. Kiểm phạm vi, Git và phụ thuộc trước apply. Không tự commit, push, archive change hay phát hành. Giữ thay đổi khác của người dùng.
- Với UI mới, theo [Stitch](Docs/design/stitch/README.md). Gửi prompt, phong cách và mẫu bằng dữ liệu giả, đợi thiết kế đúng phạm vi rồi review trước khi code. Dùng impeccable, UI UX Pro Max, SAP, Taste, CSS Modules và tokens hiện có. Giữ xác nhận chung, nháp, bàn phím và focus.
- Kiểm thay đổi bằng test phù hợp. Sửa OpenSpec thì chạy `openspec validate --all --strict --json --no-interactive`, `openspec schema validate intent-driven --json`, `openspec doctor --json` và `node scripts/check-process.mjs`. Ghi quyết định ngắn vào sổ hiện hành, tách bằng chứng theo việc. Ghi rõ phần chưa chạy. Chỉ dùng dữ liệu giả, không ghi bí mật.
