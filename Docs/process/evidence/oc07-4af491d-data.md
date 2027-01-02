# OC-07 · Đối chiếu dữ liệu từ PostgreSQL đến giao diện

**02/01/2027 · Bản làm việc local sau 4af491d.** Dùng dữ liệu giả trên PostgreSQL 18 cô lập và Chrome có cửa sổ. Không đổi phân quyền, chỉ định, cách tính giá, lịch sử hay thuật toán phân giường. Không có migration mới. Xem [danh sách khóa ngoại](oc07-4af491d-relations.csv) và [các việc OC-07](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md).

**162/162 khóa ngoại từ 55 bảng có dữ liệu tham chiếu trong ít nhất một lần dò.** Lần dò tham chiếu cuối bộ 58 ca web có 109 khóa có dữ liệu. Các ca bổ sung phủ 53 khóa còn lại. Không phát hiện dòng tham chiếu thiếu đích tại thời điểm kiểm. Kết quả này áp dụng cho dữ liệu giả, tách riêng với kiểm đúng người, đúng lượt và quyền hiển thị từng trường.

## Đối chiếu bảy module

| Nơi kiểm | Nguồn dữ liệu và cách thử | Kết quả và giới hạn |
|---|---|---|
| Hệ thống | `users`, `user_positions`, trạm và việc được giao. Đổi từ Bàn khám sang Hồ sơ, bàn giao rồi mở lại. | Quyền đọc theo vị trí. Phiên cũ bị từ chối, hồ sơ đã giao đi không còn trên danh sách. Không suy ra quyền chuyên môn từ tên tài khoản. |
| Danh mục | `employees`, `machines`, `procedures`, `procedure_versions`. Xóa một lựa chọn khỏi danh sách đang mở, thêm lại hoặc đổi thứ tự. | Bộ chọn dùng chung không hiển thị dòng đầu thay ID trong nháp. Trường mất mục yêu cầu chọn lại. Trùng mã giữa các bảng được thử ở lớp ánh xạ. Hai mã thủ thuật trùng tên được thử trong giao dịch hoàn tác. |
| Bệnh nhân | `patients` → `visits` → `treatment_courses`. Giữ CF7-01 ở Tiếp nhận trong khi bác sĩ ký. | Quầy nhận trạng thái chờ giường qua SSE. Không dùng lại tóm tắt khi mã người, tên, lượt, việc, phiên bản hoặc vị trí không khớp. |
| Khám và điều trị | `initial_examinations`, `treatment_orders.ordered_items`, `treatment_sessions`, `treatment_session_steps`. Mở tiến trình tại Bàn khám và Thực hiện. | Đã so dữ liệu trả về với người bệnh, lượt, lần khám và hai phiên bản ở PostgreSQL. Bác sĩ khác không truy cập được. Đối chiếu bước với mục chỉ định, thủ thuật và phiên bản cụ thể. KTV không nhận thông tin ngoài phạm vi. |
| Điều phối | `employees`, `beds`, `machines`, `visit_work_assignments`. Phân thủ công CF7-06 vào G03, mất mạng, khôi phục nháp rồi tính lại. | Kiểm ID, tên và mã nhân viên. Khi có trùng tên, hiện thêm mã. Không gửi xem trước nếu lựa chọn người hoặc máy không còn hợp lệ. Người dùng tự bỏ mục sai. Lần hướng dẫn còn hiệu lực được ưu tiên khi có bàn giao. |
| Hồ sơ | POS-18-S5, W9. Mở Đối chiếu theo ngày, chọn POS15-SEPARATE. Xem mốc thời gian, chép và kiểm, xác nhận rồi tải lại. | Hiện 23:41 ngày 25/12 đến 00:01 ngày 26/12. Chuỗi sao chép không thêm ngày. Người chỉ được xem giờ và thủ thuật không nhận mã nhân viên. Biên nhận giữ 1/2 sau tải lại. Ca A → B → A kiểm ở mức unit. Chưa nghiệm thu trực tiếp trên phần mềm đích. |
| Báo cáo | POS-20–22. Mở Giá trị dịch vụ → Từng lần → Nhân viên → Điều chỉnh. So `service_value_entries`, `service_value_changes` với mã, tên từ đúng danh mục. | Chrome đối chiếu từng dòng ngày, dịch vụ, người thực hiện, người nhận phân bổ và giá với PostgreSQL và API. Năm dòng có bốn giá đã biết, tổng 200.000 đồng, chưa phân bổ 80.000 đồng. Phân biệt giá 0 với thiếu giá. Đã kiểm Excel bảy trang, quyền xem và trang 80 + 16 dòng. |

## Kiểm tự động

- `npm test` đạt 712/712 trong 95 tệp. `npm run typecheck`, `npm run lint`, kiểm kiến trúc và `npm run build` đạt. Vite còn cảnh báo chỉ thị `use client` của thư viện khi đóng gói.
- **188 ca tích hợp có kết quả đạt qua nhiều lượt chạy.** Đợt cuối 57 tệp ngoài web đạt 126/126. Trong 62 ca web, chạy lại 58/58 cùng EXE-11 và sử dụng kết quả bốn biến thể POS-29-S2 đã đạt ở đợt trước. Không cộng trùng EXE-11. Chạy riêng hai ca mở rộng sáu vị trí và POS-13/29 đạt 2/2 sau 261,86 giây. Qua nửa đêm giới hạn về một lượt, không chuyển phê duyệt ngày trước sang ngày sau.
- [Kiểm khóa ngoại](../../../tests/integration/foreign-key-probes.ts) dùng danh mục PostgreSQL trong schema thử để kiểm khóa đơn và khóa ghép, điều kiện NULL và dòng tham chiếu không có đích. [Kiểm liên kết nghiệp vụ](../../../tests/integration/clinical-relations.ts) kiểm riêng các ID cùng hợp lệ nhưng có thể khác người bệnh, đợt, lượt, chỉ định hoặc phiên bản.
- EXE-11 phát hiện sau đính chính nhân viên, trường giờ không đổi nhưng dữ liệu trả về cùng trường này lại thay đổi. Đã tách danh sách khoảng giờ kèm người theo từng nguồn, kiểm quyền xem trước khi trả. Chạy lại EXE-11 cùng 58 ca web đạt 59/59. Chrome kiểm cả trường hợp chỉnh giờ qua nửa đêm và đổi người nhận hồ sơ sau bàn giao.
- Ba kỳ có 4 lượt, 7 công đoạn và 5 lần thực hiện. Đính chính chuyển 80.000 đồng từ kỳ 2 sang kỳ 1. Tổng thủ thuật giữ 410.000 đồng, máy riêng 12.000 đồng. Kỳ 3 và ba bản xuất gốc nguyên vẹn. Gửi lại chỉ ghi một lần, chỉ nhắc xuất lại hai kỳ bị ảnh hưởng.
- [Luồng OC-07](../../../tests/integration/oc07-web-access.test.ts) dùng `CLINICFLOW_WAIT_CLEAN=1` để chạy đến sau vệ sinh và ra viện. Ca mở rộng đạt, 162 khóa ngoại đã xác thực, 96 có dữ liệu tại thời điểm kiểm, một pha khớp chỉ định. Lần đầu bài mới đăng nhập người thứ hai quá sớm khiến trạm thu hồi phiên đang thử. Chuyển thao tác đó đến sau các kiểm của người đầu, giữ nguyên yêu cầu trả 404 cho bác sĩ không được giao.
- [Báo cáo](../../../scripts/oc07-service-values.mjs) đo riêng đường lọc 30.000 dòng giả bằng `EXPLAIN (ANALYZE, BUFFERS)`. Lọc ngày trả cùng 6 dòng, từ 7.521 khối còn 5. Lọc theo dịch vụ trả cùng 3 dòng, còn 6 khối với chỉ mục sẵn có. Ghi mẫu 1.591 ms. Đây là phép đo local cho truy vấn lọc, chưa đo thời gian thao tác của người thật.
- Chrome chạy `oc07-clinical-smoke.mjs --summary`, `--record-recheck --midnight --delivery-grants --dual-delivery`, `oc07-team-smoke.mjs --manual` và `oc07-service-values.mjs`. Bộ xem lại 45 ảnh ở 14 tình huống, có chiều rộng 320, 390, 768, 1024 và 1440 px tùy ca. Đã mở kiểm cả 45 ảnh ở bố cục máy tính và điện thoại, không lỗi JavaScript hay tràn ngang trang xem ảnh.

## Cách đọc và tạo lại bảng đối chiếu

Trong CSDL thử cô lập, bật `CLINICFLOW_RELATION_COVERAGE=1` cho các kịch bản. Với Vitest thêm `--disableConsoleIntercept`. Dùng `CLINICFLOW_WAIT_CLEAN=1` cho hai luồng dài sáu vị trí và POS-13/29. Lưu kết quả từng bộ vào tệp riêng ngoài Git. Dùng [công cụ tổng hợp](../../../scripts/oc07-relation-coverage.mjs) với các tệp đã kiểm kết quả, ví dụ

```sh
node scripts/oc07-relation-coverage.mjs web.log integration.log extended.log recheck.log > relations.csv
```

Cột tham chiếu lấy lần dò cuối tệp đầu. Cột cuối ghi nhận nếu có ít nhất một dòng đủ thành phần khóa trong bất kỳ lần dò nào khớp cả tên bảng, tên khóa và định nghĩa. Chỉ xuất siêu dữ liệu, không xuất ID hay giá trị hồ sơ. Hai bản sửa chỉ định được kiểm ngay trong giao dịch vì ca này tự hoàn tác. Công cụ đã thử với khóa trùng tên nhưng khác bảng đích, tên bất hợp lệ và dòng trùng. Một khóa có dữ liệu không chứng minh mọi tổ hợp giá trị nghiệp vụ đều đã được thử.

## Căn cứ và giới hạn

[Tệp 5, ngày 22/12](../../requirements/oc07-2026-12-22/5.md) ghi nhận nhu cầu tìm đúng hồ sơ tại 35:00–36:35, chuyển chỉ định tại 39:35–40:00, nhiều góc nhìn cùng nguồn tại 46:45–48:10 và giờ thực tế tại 55:00–56:10. Đối chiếu [Luật Khám bệnh, chữa bệnh](https://vanban.chinhphu.vn/?docid=220829&pageid=27160) và [Điều 52 Thông tư 32/2023/TT-BYT](https://trungtamgiamdinhykhoa.khanhhoa.gov.vn/wp-content/uploads/2024/05/Th%C3%B4ng-t%C6%B0-32-2023-li%C3%AAn-quan-ksk.pdf#page=41) về ghi chép chính xác và nhận diện người ghi. Cách hiển thị, quyền W9 và phân bổ giá trị nội bộ theo OC-07 là quy tắc sản phẩm. Chưa kiểm dữ liệu thật, thiết bị tại cơ sở, quy trình tiếp nhận của bên thứ ba hay toàn bộ từng ô trên mọi màn hình.
