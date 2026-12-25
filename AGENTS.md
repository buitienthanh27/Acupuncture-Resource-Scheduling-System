# ClinicFlow · Web OC-07

Đọc theo việc. Chỉ mở [quyết định hiện hành](Docs/process/current.md) khi cần định hướng và [README](README.md) khi chạy thử. Dùng `rg -n` tìm mã yêu cầu trong [OC-07](openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md), đọc đúng mục và kịch bản liên quan. Không nạp hàng loạt tài liệu, bằng chứng, bản ghi âm, OC-01–06 hoặc `Docs/_archive`. Chỉ tra lịch sử theo mã khi có mâu thuẫn. Quyết định web mới thay thế phần Windows tương ứng.

## Cách ra quyết định

- Xác minh câu hỏi bằng mã, spec hoặc kiểm thử. Nêu giới hạn và phản biện có căn cứ, đề xuất 2–3 lựa chọn khi cần quyết định. Câu hỏi không tự cho phép sửa. Tiếp tục phần đã giao và không hỏi lại việc đã chốt.
- Ưu tiên Hệ thống. Một website, một đăng nhập, JWT Access Token, Refresh Token và RBAC theo hành động, vị trí đang dùng và đối tượng được giao. Không cộng quyền, tự cấp quyền mới, suy ra đi làm từ đăng nhập hoặc nhầm người ghi với người thực hiện. Tạm hoãn tính công và vật tư y tế.
- Giữ 5 tầng chung trong `src/backend`, hợp đồng công khai giữa các miền, chỉ chủ bảng ghi. Giao dịch dùng `PgUnitOfWork`, khóa và kiểm lại quyền, chống lặp và ghi nhật ký trong giao dịch, phát SSE sau commit. Xem [kiến trúc](Docs/architecture/03-backend-lld.md) đúng phần cần sửa.
- Theo [quy trình](Docs/process/handbook.md) và `karpathy-guidelines`. OpenSpec dùng explore → update/propose → apply → verify theo giai đoạn. Kiểm phạm vi, Git và phụ thuộc trước apply. Không tự commit, push, archive change hay phát hành. Giữ thay đổi khác của người dùng.
- Kiểm thay đổi bằng test phù hợp. Sửa OpenSpec thì chạy `openspec validate --all --strict --json --no-interactive`, `openspec schema validate intent-driven --json`, `openspec doctor --json` và `node scripts/check-process.mjs`. Ghi quyết định ngắn vào sổ hiện hành, tách bằng chứng theo việc. Ghi rõ phần chưa chạy. Chỉ dùng dữ liệu giả, không ghi bí mật.
- Sau mỗi đầu việc, rà và chạy lại bộ kiểm thử liên quan đã có. Chỉ đánh dấu hoàn thành khi các kịch bản cần thiết đều đạt. Báo kết quả, phần còn vướng và đầu việc kế tiếp. Khi cần xem trực tiếp, chạy lại kịch bản Playwright trong Chrome hoặc Edge có cửa sổ trên dữ liệu thử cô lập.

## Truy cập dữ liệu · OC-07 phương án B

Giữ SQL tham số hóa qua `pg` và migration SQL làm chuẩn. Giới hạn Drizzle ORM trong Infrastructure của `PgConditions` cho CRUD Nhóm bệnh, Bệnh chi tiết, Phòng và phép đếm trạm của phòng. Luôn lấy đúng `PoolClient` của giao dịch hiện tại từ `PgUnitOfWork`. Không tạo pool, transaction hay migration riêng, không chạy schema push. Giữ SQL cho khóa, quy tắc pha, mẫu, điều phối, báo cáo, chống lặp và nhật ký. Chỉ mở rộng khi có quyết định mới.

Với bảng tăng liên tục, rà đường đọc và ghi khi thêm truy vấn hoặc migration. Đối chiếu chỉ mục sẵn có với điều kiện lọc, JOIN, thứ tự và phân trang. Dùng `EXPLAIN (ANALYZE, BUFFERS)` trên dữ liệu giả đủ lớn trong CSDL thử cô lập, kiểm kết quả trước sau, số khối đọc, dung lượng và chi phí ghi. Không nhân đôi chỉ mục UNIQUE/PK hoặc thêm chỉ mục cho mọi cột. Tách kiểm nâng cấp bảng lớn và ảnh hưởng khóa trước phát hành. Xem `npm run bench:patients` cho hồ sơ và lượt điều trị.

## Kiến trúc frontend web bắt buộc cho cả 7 module

- Theo cấu trúc ShopeeClone tại `E:\DuThanhDuoc\ReactJs-Super\Shopee\ShopeeClone` và [quy tắc web](Docs/design/frontend.md). Trong `src/frontend/src`, mỗi trang dùng `pages/<Page>/<Page>.tsx` và `index.ts` xuất mặc định. Thành phần riêng nằm tại `pages/<Page>/components/<Name>`, thành phần dùng nhiều nơi tại `components/<Name>`. Nhập qua `index.ts`. Giữ primitive của hệ thống tại `shared/ui` và CSS Modules bên cạnh component.
- Trang ghép giao diện, hook `hooks/useX.ts` điều phối trạng thái, hợp đồng nằm ở `types/<domain>.type.ts`, API ở `apis/<domain>.api.ts` qua `utils/http.ts`. Component không gọi fetch trực tiếp, tự quản token hoặc nhập phần nội bộ của trang khác. Không nhân đôi client, store, shell, quyền hay luồng SSE. Giữ các route và cách nạp trang hiện hành.
- Khi sửa, áp dụng trong phạm vi đang làm. Kiểm kiểu, ranh giới import, trường hợp stale/mất quyền, hủy yêu cầu và khôi phục focus bằng kiểm thử. Không lưu dữ liệu khám hoặc nháp vào bộ nhớ bền của trình duyệt.

## UI/UX web bắt buộc cho cả 7 module

- Trước khi thiết kế hay sửa UI, đọc [chuẩn frontend](Docs/design/frontend.md) theo tác vụ và đối chiếu màn tương đương trong Hệ thống. [Stitch](Docs/design/stitch/README.md) chỉ để tham khảo. Chủ động tối ưu số thao tác, độ rõ và tính dễ dùng trong phạm vi nghiệp vụ, dữ liệu và quyền đã chốt. Dùng UI UX Pro Max cho khả năng sử dụng, Taste cho bố cục và chuyển động, Impeccable và SAP để rà độ rõ, mật độ.
- Tái dùng [component chung](src/frontend/src/shared/ui), [token](src/frontend/src/shared/styles/tokens.css) và CSS Modules. Tách phần tương tác dùng lại khỏi logic từng trang. Ưu tiên [React Bits](https://reactbits.dev/get-started/introduction) khi thiếu thành phần phù hợp. Kiểm TypeScript, phụ thuộc, giấy phép, bàn phím, hiệu năng và giảm chuyển động trước khi tích hợp. Tránh viết lại hiệu ứng riêng cho từng module.
- Theo phong cách Apple Liquid Glass tối giản. Giữ nền sáng, xanh ngọc và một lớp kính nhẹ ở thanh điều khiển nổi hoặc menu. Bảng, hồ sơ, form và cảnh báo dùng nền đặc, tương phản rõ. Danh sách tận dụng chiều cao còn lại kể cả khi ít dữ liệu.
- Cùng hành động dùng cùng nút, màu, kích thước, trạng thái và chuyển động. Phản hồi ngay khi rê, focus, nhấn, chờ ghi và hoàn tất. Dùng các token 90/140/180/240 ms cho nhấn, phản hồi nhanh, menu/modal và ngăn chi tiết. Đổi trang hoặc cập nhật SSE phải giữ ổn định điều hướng, lựa chọn và nháp còn hợp lệ.
- Dùng [toast chung](src/frontend/src/shared/ui/Feedback.tsx) khi đã lưu thành công, không che thao tác, lấy focus hay lộ dữ liệu người bệnh. Báo lỗi tại trường, giữ cảnh báo cần xử lý tại chỗ. Dùng [modal xác nhận chung](src/frontend/src/features/Confirmation.tsx) cho quyết định có hậu quả hoặc bỏ nháp. Form dài dùng ngăn chi tiết. Escape và nhấp ngoài chỉ tác động lớp trên cùng. Chặn gửi lặp và đóng khi đang ghi, trả focus khi đóng.
- Trước bàn giao, kiểm màn rộng, máy tính bảng, điện thoại, bàn phím và cảm ứng. Kiểm giảm chuyển động, tương phản, trạng thái rỗng, đang tải, lỗi, mất quyền và kết nối lại. Ghi rõ phần đã kiểm và phần chưa chạy.
