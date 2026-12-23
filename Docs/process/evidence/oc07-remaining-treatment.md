# OC-07 · Bổ sung giữa lượt và chuyển giường

23/12/2026 · Nền `main` tại `f41284a`. Phạm vi 2.28 và 4.40 là domain, ứng dụng và API web. Không có nút mới trên Bàn khám hoặc Điều phối trong hai đầu việc này.

## Đối chiếu POS-29

| Kịch bản | Bằng chứng |
| --- | --- |
| S1 | `tests/unit/oc07-gaps.test.ts` kiểm 45 phút làm còn cần đệm, không ghép các đoạn rời. |
| S2 | `tests/integration/oc07-web-access.test.ts` và bài trình duyệt hai quầy kiểm chồng pha đã ký, giám sát, bàn giao, một giường và trở ngại thực tế. |
| S3 | `tests/unit/oc07-remainder.test.ts` kiểm pha còn chạy, tạm dừng hoặc chưa xong, giường cũ dùng tiếp được, máy bận, giường đích bị giữ, đệm, giờ cá nhân và ca khác. Diễn tập HTTP riêng bên dưới. |
| S4 | `tests/unit/oc07-calendar.test.ts`, `tests/unit/oc07-dispatch-limits.test.ts`, `scripts/oc07-shared-calendar.mjs` kiểm mốc nhận dịch theo giờ kết thúc, chưa có giờ tăng ca thì giữ giới hạn cũ, người làm tự đặt giờ đủ đệm, xung đột bàn khám và máy. |
| S5 | `tests/integration/oc07-web-access.test.ts` kiểm giữ kết quả khám, chưa nhận lại cùng ca, liên kết nguồn khi xác nhận có mặt ca sau, không lặp khám, kiểm lại chỉ định và huyết áp. |

## Diễn tập có đồng hồ thật

Sau khi biên dịch web chạy `node --env-file=.env scripts/oc07-shared-calendar.mjs --remainder`. Dữ liệu giả trong schema riêng, không rút ngắn đệm hoặc sửa đồng hồ hệ thống. Đã chạy thành công hai lần, lần cuối thêm kiểm tra quyền dọn và ba sự kiện nhật ký.

1. KTV bắt đầu tại G09. Bác sĩ đã ký mới được gửi `SUPPLEMENT` qua `POST /api/v1/flow` với phiên bản buổi, phiên bản chỉ định, danh sách phiên bản thủ thuật và căn cứ. Thử sai bác sĩ, sai vị trí, gửi lại cùng khóa và gửi phiên bản cũ. Giữ thời gian thực, người, mã lần làm và các pha của thủ thuật đã bắt đầu. Lưu bản trước và sau. Xếp tuần tự phần chưa chạy, không suy quyền chồng mới.
2. `GET /api/v1/flow/:visitId` của Điều phối trả `remainder` khi cần xếp lại. Chờ pha cũ, nhân viên, máy hoặc nguồn lực. Ưu tiên giữ giường. Không tự chuyển máy di động. Chờ bộ đệm của người vừa làm nếu cần người đó vệ sinh. Không suy bệnh nhân đã rời giường khi đồng hồ hết hạn.
3. Khi M08 dùng được, kiểm đề xuất sang G08. Đổi máy sang bảo trì giữa xem và xác nhận làm lệnh cũ thất bại, không đổi G09. Hai quầy gửi `ASSIGN_REMAINDER` cùng phiên bản, giường đích, mã đề xuất, xác nhận bàn giao thật và lý do. Một thành công, một xung đột. G09 chờ vệ sinh, G08 đang điều trị. Không ghi sự cố giả.
4. KTV làm cuối ở G09 giữ trách nhiệm vệ sinh khi chuyển. `CLEAN_OLD` cần đúng quyền, người và mã giữ giường. Từ chối xác nhận sớm. Đủ thời lượng mà chưa xác nhận vẫn giữ G09. Xác nhận sạch giải phóng G09, số buổi vẫn bằng 0. Hoàn tất ba pha ở G08 và xác nhận sạch cuối mới cộng đúng một buổi. Lưu một lần các sự kiện WEB_SUPPLEMENT, WEB_ASSIGN_REMAINDER, WEB_CLEAN_OLD.

Kiểm hồi quy với cả tám kịch bản Lịch chung và tám chế độ Chromium của `scripts/oc07-team-smoke.mjs`. Phần mới của S3 kiểm qua HTTP và PostgreSQL. Các chế độ Chromium kiểm lại những màn hình sẵn có.
