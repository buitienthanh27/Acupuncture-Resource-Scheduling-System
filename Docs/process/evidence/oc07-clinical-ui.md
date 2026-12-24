# OC-07 · Ký chỉ định, phân giường và thực hiện trên web

## Hàng chờ duyệt và ba chế độ chính sách

077 thêm `visit_clinical_reviews` và chế độ kiểm trên từng phiên bản chính sách. Bản gửi duyệt có lượt, phiên bản lịch sử, nội dung và hai phần duyệt độc lập. Hàng chờ chỉ hiện phần còn thiếu thuộc quyền đang dùng. Người mở xem chưa giữ độc quyền. Hai lệnh cùng phiên bản chỉ một lệnh thành công.

Chromium cùng PostgreSQL kiểm bác sĩ A rà nhóm, bác sĩ B trả để bổ sung căn cứ và hai bác sĩ tranh chấp cùng một phần. Phần đã xong vẫn giữ khi gửi lại bản có cùng căn cứ lịch sử. Kết quả giữ người duyệt của từng phần, người khám vẫn là người ký chỉ định chính. Kiểm hai phiên khác quyền, không lộ chi tiết lượt cho bác sĩ duyệt ngoài phân công, chặn quầy xem hàng chuyên môn và chặn giữ giường khi chưa ký. Kiểm hàng chờ ở 1440×900, 1024×768, 390×844 và 320×680.

Ca từ chối xác minh lượt còn mở đến lúc bác sĩ trả bàn và Điều phối xác nhận người bệnh thực sự ra về. Hệ thống giữ nguyên số buổi, giữ đợt mở và trả đúng kết quả khi gửi lặp. Ba chế độ được thử với cùng dữ liệu đã đến ngày rà nhóm, đạt giới hạn số lần thủ thuật và đạt ngưỡng rà chuỗi mã.

| Chế độ | Nhắc rà nhóm | Áp dụng giới hạn thủ thuật | Kiểm chuỗi mã |
|---|---|---|---|
| Theo nhóm bệnh | Có | Không | Có |
| Theo thủ thuật | Không | Có | Có |
| Kết hợp | Có | Có | Có |

Kịch bản dùng `scripts/oc07-clinical-smoke.mjs --category-review` kèm `--split-review`, `--review-departure` hoặc `--policy-mode=CATEGORY|PROCEDURE|BOTH`. Schema thử chỉ có dữ liệu giả. Luồng duyệt riêng ở đây áp dụng cho bác sĩ đã được giao khám. Việc xác minh phiếu ngoài thuộc POS-10 và đang được theo dõi riêng.

`npm run typecheck`, lint và kiểm kiến trúc năm tầng đạt. Bộ unit, HTTP và frontend đạt 430/430. PostgreSQL đạt 164/164. Kiểm thực tế ở chế độ nhóm cho phép ký, đổi sang kết hợp chặn phân theo phương án cũ. Sau khi xếp hợp lệ, chuyển sang chế độ thủ thuật buộc kiểm lại trước pha chưa chạy.

`EXPLAIN (ANALYZE, BUFFERS)` trên 50.000 yêu cầu giả đã đóng và 250 yêu cầu đang chờ trả đúng 250 dòng. PostgreSQL dùng chỉ mục theo phần duyệt và chỉ mục theo lượt. Một lần đo trên cache nóng dùng 716 khối, 0 khối đọc từ đĩa, thời gian thực thi 1,054 ms. Đây là phép đo truy vấn, chưa gồm mạng và giao diện.

## Ghi kết quả rà khi ký chỉ định

Bàn khám ghi được kết quả tiếp tục nhóm hoặc đổi nhóm trong lần ký của bác sĩ phụ trách. Cảnh báo ngày 21 giữ tính nhắc rà soát. Việc chọn nhóm mới cần căn cứ, lý do và quyền rà nhóm. Giữ lịch sử của nhóm cũ theo người và đợt. Nếu cần rà chuỗi mã trong cùng lượt, bác sĩ nhập căn cứ riêng và cần quyền rà mã. Máy chủ kiểm quyền trước khi ghi, ràng buộc cả hai với phiên bản lịch sử và lưu đồng thời với chỉ định.

Chromium và PostgreSQL trên schema giả kiểm tiếp tục nhóm, đổi nhóm, gửi lệnh trực tiếp khi thiếu quyền và ký chung khi chuỗi mã đã đủ ngưỡng. Ca ký chung đọc lại hai bản ghi có cùng người ký, giờ ký và căn cứ riêng. Kiểm hai nhóm trường ở 1440×900, 1024×768, 390×844 và 320×680. Unit kiểm cả hai hướng thiếu một quyền, mốc nhóm đã đổi trong lúc nhập và gửi nhóm cũ không khớp. Những lệnh bị chặn không lưu chỉ định. Hồi quy sáu vị trí, thu hồi phiên, đổi quyền, SSE và tra cứu Bệnh nhân đạt trên bản dựng riêng.

`npm test` đạt 430/430, `npm run test:pg` đạt 164/164. Kiểm kiểu, lint, kiến trúc năm tầng và kiểm tra OpenSpec đạt. Chạy lại `npm run bench:patients` trên 51.001 hồ sơ và 254.999 lượt giả. Với đợt có 5.004 lượt, truy vấn mốc và lần ký gần nhất trả kết quả giống nhau trước và sau chỉ mục 072–073. Số khối giảm từ 914 còn 175. Trung vị trong lần đo từ 3,125 ms còn 0,684 ms. Truy vấn dùng các chỉ mục sẵn có.

Hồi quy Chromium đạt từ giao khám, đo và ký chỉ định đến phân giường, hai pha cùng chạy, vệ sinh và xác nhận riêng việc ra viện. Bản demo Bệnh nhân tại `localhost:5173` trả HTTP 200. Các ca Bàn khám lần này dùng bản dựng và schema thử riêng.

Ở mốc ký chung ban đầu, luồng dùng các trường có sẵn. Bản 077 nối hàng duyệt và chế độ chính sách như mục trên.

## Rà nhóm bệnh chính theo ngày lịch

076 bổ sung ngày nhắc vào phiên bản chính sách, mặc định 21. Bàn khám hiển thị khi bác sĩ được giao mở lượt và chọn nhóm đã có căn cứ. Lấy mốc xác nhận trực tiếp sớm nhất của đúng người, liệu trình và nhóm. Chỉ định sao lại hoặc dữ liệu nhập bù không tạo mốc mới. Căn cứ thiếu được hiển thị để đối chiếu. Phần quyết định chuyên môn và kiểm tại bước phân công thuộc các đầu việc riêng.

Ca PostgreSQL xác minh phạm vi người, đợt và nhóm, lọc bản sao, dữ liệu nhập bù và nguồn thiếu. Chromium chạy `scripts/oc07-clinical-smoke.mjs --category-review` với bản dựng riêng. Kiểm ngày 20 chưa hiện cảnh báo, ngày 21 hiện mốc xác nhận, chọn mẫu, đổi nhóm và vẫn giữ căn cứ của đúng lượt. Phần lịch sử ở dòng bệnh nhân được kiểm riêng theo 7.43. [Bằng chứng Bệnh nhân](oc07-web-patient-workspace.md).

Toàn bộ PostgreSQL đạt 164/164. Unit, HTTP và frontend đạt 429/429. Ca Chromium từ khám, đo, ký, điều trị song song, vệ sinh giường đến hoàn thiện hồ sơ cũng đạt trên bản dựng kiểm riêng. Tiến độ OC-07 đạt 122/253 mục. Bản review 1.200 hồ sơ ở cổng 5173 giữ bản dựng Bệnh nhân trước khi thêm 076.

`npm run bench:patients` kiểm truy vấn mốc trên 51.001 hồ sơ và 254.999 lượt giả. Với liệu trình có 5.004 lượt, trung vị năm lần là 0,703 ms và 179 khối sau 072–073, so với 3,854 ms và 914 khối trước đó. Kết quả giống nhau. PostgreSQL dùng các chỉ mục hiện có theo đợt, lịch sử bệnh nhân và khóa lượt của chỉ định.

Cập nhật tiếp theo tại [bốn màn hình web và báo cáo KTV](oc07-four-workspaces.md). Kết quả bên dưới là mốc trước khi bổ sung 7.16.

Ngày 23/12/2026 trên Windows, nhánh `main`, nền `e9f2b2c` cùng các thay đổi trong thư mục làm việc. Node.js 24.21.0, PostgreSQL 18 tại máy và Chromium 159.0.8154.113. Chỉ dùng các schema thử tách biệt. [Thao tác thử](../../../README.md#thử-chỉ-định-kết-hợp) · [OpenSpec](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) · [Kiểm điều kiện và phân công 2.30](oc07-overlap.md).

## Phần đã đối chiếu

| Mục | Quyết định khi rà UX và bằng chứng |
|---|---|
| 7.11 · POS-03 | [Bàn khám](../../../src/frontend/src/features/clinical/Doctor.tsx) chỉ mở lượt của người nhận. Thiếu bàn có giải thích, thiếu kết quả không ký. Đổi người trước khám ẩn lượt cũ và từ chối lệnh cũ. Chuyển vị trí khi đang nhập cần xác nhận. Lỗi ghi phải đối chiếu lại dữ liệu. |
| 7.13 · POS-03-S2 | Bổ sung sau lưu nhận định, bỏ phần chỉ định chưa ký, không giữ giường. Bác sĩ ký bổ sung vào cùng lượt. [Kiểm API và PostgreSQL](../../../tests/integration/oc07-web-access.test.ts) xác nhận cả hai khoảng giữ thực tế của bàn và người khám có đệm sau khi kết thúc khám. Trình duyệt kiểm lượt về đúng hàng và chưa phân giường trước khi duyệt. |
| 7.14 · POS-04 | [Thực hiện](../../../src/frontend/src/features/clinical/Technician.tsx) hiển thị các pha của đúng người, thời gian đệm, trạng thái tạm dừng và chờ bác sĩ. Khi bàn giao, kiểm lại quyền trên máy chủ, bỏ việc không còn được giao. Mất phản hồi phải cập nhật trạng thái trước khi thử lại, không tự gửi tiếp. Rà thiết kế này không thay thế kiểm bàn giao trong lúc đang làm ở 7.15. |
| 7.26 · POS-19, POS-23 | [Bảng điều phối](../../../src/frontend/src/features/clinical/Dispatch.tsx) tách tổng chờ, năm nhóm, số vướng và số xếp ngay. Thời điểm tính lịch nằm cạnh phương án. Kiểm người đủ điều kiện trọn buổi trước khi ưu tiên lịch sử. Công suất trong ngày cần mẫu số phút giường thực có, độc lập trạng thái tức thời. Không suy phần trăm từ số giường trên Bảng. Phần KPI nằm ngoài kiểm giao diện lần này. |
| 7.50 · ĐP01–ĐP08 | Đối chiếu [tám quyết định](../../requirements/oc07-dispatch-review.md) với màn Hệ thống và hợp đồng web. Xem các giới hạn bên dưới trước khi đóng 7.51. |

## Rà cách dùng và các giới hạn của Điều phối

- ĐP01–02. Mở ở Chờ phân giường. Lọc, mở chi tiết và xem phòng chỉ đọc. Hộp xác nhận ghi rõ phạm vi toàn phòng khám, người bệnh, phòng, giường, nhân viên và giờ theo pha. Chỉ gửi mã phương án và phiên bản cho nhóm ngay. Phương án cũ bị từ chối, lần xem lại không được tự ghi.
- ĐP03–04. Khi đã giao hướng dẫn, [WebPlan](../../../src/backend/application/use-cases/scheduling/web-plan.ts) kiểm tra việc còn mở trước khi xếp và khi duyệt lại. Lượt chưa xong có lý do chờ. Còn kiểm dự kiến chưa giữ chỗ, giữ giường từ trước và các chế độ khác. Không gắn nút Auto vào thao tác duyệt nhóm.
- ĐP05–07. [Lịch](../../../src/frontend/src/features/clinical/Timeline.tsx) có trục giường, nhân viên, máy. Khoảng đủ gói và khoảng đạt mục tiêu có nhãn riêng, không coi khoảng trống là quyền nhận mới. Giữ lựa chọn và phòng khi chuyển giữa ba góc nhìn. Thiếu dữ kiện thì báo chưa xác định.
- ĐP08 và POS-19-S5. Bước cần bác sĩ trực tiếp phải xét năng lực và lịch trực tiếp của bác sĩ, không dùng chữ ký thay người thực hiện. Cần kiểm riêng Kéo, giờ cá nhân thiếu khi tăng ca và nhiều lượt đồng thời. Không công nhận những trường hợp đó qua phép thử một KTV.
- POS-25-S5, POS-29-S11–S13. Cấu hình từ Danh mục, nhóm bệnh chính, đúng phiên bản, đúng hướng, gói, chính sách, chỉ định từng lượt và năng lực cùng quyết định kết hợp. Cặp trong dữ liệu thử chỉ là ví dụ kỹ thuật. Chuyển nhóm, đổi gói, bỏ rồi thêm lại thủ thuật hoặc khôi phục nháp đều yêu cầu chọn lại. Đã có kiểm thử [người thứ hai và tuần tự](../../../tests/unit/oc07-overlap.test.ts) và [đệm, gián đoạn và thời gian còn lại](../../../tests/unit/execution.test.ts).

## Kiểm thử cục bộ

[Kịch bản Chromium](../../../scripts/oc07-clinical-smoke.mjs) dùng ba phiên độc lập. Thử 1440×900, 1024×768, 390×844 và 320×680. Kiểm chiều ngang tài liệu, vùng làm việc và các phần chính. Lịch rộng cuộn bên trong. KTV dùng cảm ứng giả lập ở 390×844 và chế độ giảm chuyển động. Escape đóng hộp ký, không ghi. Dùng lại modal, thông báo, giữ nháp trong RAM và thời lượng chuyển động của Hệ thống.

| Lệnh | Phạm vi |
|---|---|
| `npm run typecheck`, `npm run lint`, `npm test` | Đạt kiểm kiểu, ESLint, năm tầng và 386 kiểm thử unit, HTTP, frontend trên 55 tệp. |
| `npm run test:pg` | 144 kiểm thử trên 54 tệp, gồm các giới hạn tài nguyên thực tế, không cấp trùng việc và kiểm quyền theo lượt. |
| `node --env-file=.env scripts/web-access-smoke.mjs` và `node --env-file=.env scripts/catalog-smoke.mjs` | Đạt sáu vị trí, đổi quyền, SSE, danh mục, năng lực, duyệt và thu hồi cặp. |
| `node --env-file=.env scripts/oc07-clinical-smoke.mjs --sequential` | Đạt bàn giao trước khi khám, khôi phục nháp sau ngắt mạng cùng phiên, không lưu căn cứ vào bộ nhớ web, ESC, không duyệt thì xếp tuần tự. Duyệt phương án đã bị phiên khác sử dụng trả 409 STALE_REVISION và chỉ có một lượt giữ giường. |
| `node --env-file=.env scripts/oc07-clinical-smoke.mjs --recovery` | Đạt trả bàn, bổ sung, ký kết hợp, tạm dừng, bác sĩ duyệt lại, KTV chạy lại. Chặn chèn theo kế hoạch cũ. |

### Kết quả chạy trọn luồng

`npm run test:clinical` đạt cả ba kịch bản trên bản cuối. Trường hợp kết hợp kiểm cùng mã lượt, cùng giường, một nhân viên trên toàn bộ phương án. Khi Cứu đang thực hiện, Bảng trả hai pha đang chạy và nút hoàn tất máy bị khóa. Sau khi hoàn tất phần trực tiếp, nhân viên kết thúc pha máy, thu máy và ghi nhận rời giường. Nút xác nhận sạch ban đầu bị khóa, chỉ mở sau khi đủ đệm. Lệnh CLEAN trả 200, việc rời danh sách KTV và đúng giường trở lại READY.

Hai lần chạy thử với cảm ứng ban đầu đọc được CLEANING vì bài thử chỉ đợi dòng người bệnh ẩn. Trên điện thoại dòng này đã ẩn ngay khi mở chi tiết. Đã sửa bài thử để đợi phản hồi CLEAN thành công, kiểm cả nút và dòng đã rời DOM rồi đọc lại trạng thái từ API Điều phối. Giữ nguyên thời gian chờ và quy tắc trả giường.

## Hồi quy và kiểm tra quy trình

- `node --env-file=.env scripts/web-smoke.mjs` đạt 21 trang. `node --env-file=.env scripts/system-reconnect-smoke.mjs` đạt khôi phục nháp, thu hồi và cách ly phiên.
- Thử máy chủ tại `http://localhost:5173` rồi đóng để trả cổng. GET /login và /worklist trả HTML 200. Với yêu cầu không có cookie, /api/v1/flow từ chối 403 STATION_NOT_AUTHORIZED, /api/v1/worklist từ chối 401 UNAUTHENTICATED. Cả hai không trả danh sách nghiệp vụ. Kiểm ban đầu dự kiến cùng mã 401, đã sửa cách đối chiếu theo phản hồi của từng tuyến.
- `openspec validate --all --strict --json --no-interactive` đạt 7 change và 5 spec. `openspec schema validate intent-driven --json`, `openspec doctor --json`, `node scripts/check-process.mjs` (9 kiểm tra) và `git diff --check` đạt. CLI báo 79/250 việc. Bốn mục rà UX và một mục thực hiện có bằng chứng ở trên.

## Giới hạn

- Giữ 7.12 mở cho bàn giao khi đã có nháp khám. Hiện chỉ cho đổi phân công khi đang chờ khám. 7.15–7.16, 7.45 và 7.51 còn các kịch bản chưa kiểm đủ. Chưa thử trình duyệt với nhiều người bệnh cùng duyệt một nhóm, phòng vừa đầy, khe ngắn ở cuối ca, tăng ca, Kéo hay bàn giao giám sát đang chạy.
- Không có dữ liệu bệnh nhân thật. Chưa kiểm máy điều trị hoặc thiết bị di động thật, mạng máy chủ ngoài, trình đọc màn hình hay UAT. Vite báo chỉ thị `use client` trong React Router khi đóng gói, build thành công.
