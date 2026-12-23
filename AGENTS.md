# ClinicFlow · Web OC-07

Đọc theo việc. Chỉ mở [quyết định hiện hành](Docs/process/current.md) khi cần định hướng và [README](README.md) khi chạy thử. Dùng `rg -n` tìm mã yêu cầu trong [OC-07](openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md), đọc đúng mục và kịch bản liên quan. Không nạp hàng loạt tài liệu, bằng chứng, bản ghi âm, OC-01–06 hoặc `Docs/_archive`. Chỉ tra lịch sử theo mã khi có mâu thuẫn. Quyết định web mới thay thế phần Windows tương ứng.

## Cách ra quyết định

- Xác minh câu hỏi bằng mã, spec hoặc kiểm thử. Nêu giới hạn và phản biện có căn cứ, đề xuất 2–3 lựa chọn khi cần quyết định. Câu hỏi không tự cho phép sửa. Tiếp tục phần đã giao và không hỏi lại việc đã chốt.
- Ưu tiên Hệ thống. Một website, một đăng nhập, JWT Access Token, Refresh Token và RBAC theo hành động, vị trí đang dùng và đối tượng được giao. Không cộng quyền, tự cấp quyền mới, suy ra đi làm từ đăng nhập hoặc nhầm người ghi với người thực hiện. Tạm hoãn tính công và vật tư y tế.
- Giữ 5 tầng chung trong `src/backend`, hợp đồng công khai giữa các miền, chỉ chủ bảng ghi. Giao dịch dùng `PgUnitOfWork`, khóa và kiểm lại quyền, chống lặp và ghi nhật ký trong giao dịch, phát SSE sau commit. Xem [kiến trúc](Docs/architecture/03-backend-lld.md) đúng phần cần sửa.
- Theo [quy trình](Docs/process/handbook.md) và `karpathy-guidelines`. OpenSpec dùng explore → update/propose → apply → verify theo giai đoạn. Kiểm phạm vi, Git và phụ thuộc trước apply. Không tự commit, push, archive change hay phát hành. Giữ thay đổi khác của người dùng.
- Với frontend, đọc [chuẩn thiết kế web](Docs/design/frontend.md) đúng phần cần dùng. [Stitch](Docs/design/stitch/README.md) là tham khảo tùy chọn. Chủ động tối ưu UX theo tác vụ, quyền và dữ liệu trong phạm vi được giao. Dùng Impeccable, UI UX Pro Max, Taste và SAP.
- Tái sử dụng component, CSS Modules và token chung. Ưu tiên kiểm React Bits trước khi tự viết hiệu ứng. Liquid Glass giới hạn ở lớp điều khiển. Thống nhất nút, toast, modal, drawer, giữ nháp và focus. Kiểm giảm chuyển động, SSE, mất quyền và giao diện đáp ứng.
- Kiểm thay đổi bằng test phù hợp. Sửa OpenSpec thì chạy `openspec validate --all --strict --json --no-interactive`, `openspec schema validate intent-driven --json`, `openspec doctor --json` và `node scripts/check-process.mjs`. Ghi quyết định ngắn vào sổ hiện hành, tách bằng chứng theo việc. Ghi rõ phần chưa chạy. Chỉ dùng dữ liệu giả, không ghi bí mật.
