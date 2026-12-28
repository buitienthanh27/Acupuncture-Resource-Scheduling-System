# OC-07 · 9.1 · Đối chiếu bản web local

**9.1 đã chốt trên máy local** · Chủ dự án xác nhận ngày 28/12/2026 theo trao đổi sau báo cáo. G5 bản phát hành vẫn mở. JSON lưu trạng thái tại thời điểm kiểm.

**G5 · In Review khi chạy thử** · Ngày 28/12/2026, giờ Việt Nam (UTC+7). Chủ dự án duyệt 5.3 bản local và yêu cầu kiểm 9.1 trong cuộc trao đổi. Chưa có quyết định duyệt G5. Phạm vi gồm mã web đã lưu, bản dựng tương ứng, kiểm bảo mật và hồi quy bằng dữ liệu giả. [LAN-06-S1](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md#scenario-lan-06-s1-thiếu-bằng-chứng-tại-cơ-sở) giữ riêng các điều kiện thực địa.

**Kết quả kỹ thuật local** · Lượt cuối đạt đủ 13 bước và 757 kiểm thử trên bản dựng chuẩn LF. Một lượt có tải nền dừng ở bài tranh giữ giường. Lần chạy riêng và lần chạy lại toàn bộ đều đạt. Cần theo dõi khi nhiều bộ kiểm chạy đồng thời. [Kết quả từng bước, thời gian và dấu kiểm](oc07-91-g5.json) ghi cả lượt bị dừng.

## Bản được kiểm

| Thành phần | Định danh |
|---|---|
| Git trên main | `54d15232f4eb38e79fb294c3c558d7db63d47cae` |
| Cây Git | `29cb58aa9147a1c93c7ab4d15008d27f178f3b00` |
| SHA-256 của package-lock.json với LF | `86945e6bd7280282a6467948a469f50dcf73d21861ea7cd688a7d441a1f0eae9` |
| Web, 54 tệp, 1.584.149 byte | `84fc7f49647f1953387014c1f458eaa432b2915448bafe389a6ab42bc8591af2` |
| Backend, 246 tệp, 1.162.463 byte | `70a87c3a66985af91108c275da2b0af6bd328e5410e9805faaa45287523c44f5` |
| Danh sách 300 tệp theo SHA-256 | `87e9b1afd126d3f1e50316c03d59faa15feb05f064933b552f92756f2111f8a3` |

Máy thử Windows, Node 24.21.0, npm 12.2.2, PostgreSQL 18.7, Chromium 159.0.8154.113. Dấu kiểm chỉ tính tệp trong `dist/backend` và `dist/web`. Mỗi dòng gồm SHA-256 chữ thường, hai khoảng trắng, đường dẫn tương đối từ `dist` dùng dấu `/` và LF. Sắp theo đường dẫn tăng dần bằng thứ tự ký tự rồi băm toàn bộ danh sách UTF-8. Không gộp thư mục desktop, bản thử cũ, thông tin kết nối hay bằng chứng vào bản dựng.

## Phát hiện và xử lý

| Phát hiện | Người xử lý | Kết quả và rủi ro còn lại |
|---|---|---|
| Dựng từ Git trên Windows với tự đổi xuống dòng | Codex, phụ trách kiểm bản dựng | Lần đầu có 50 tệp backend khác xuống dòng, 39 tên tài nguyên web khác và index.html tham chiếu tên khác. Dựng theo LF cố định, đối chiếu ba tệp frontend có xuống dòng khác Git. [Quy tắc Git](../../../.gitattributes) giữ LF cho đầu vào bản dựng. Mã nguồn ba tệp sau chuẩn hóa khớp từng byte với HEAD. Hai bản dựng tách biệt, một từ Git LF và một dùng quy tắc mới, khớp 300/300 tệp với bản đang kiểm. |
| Tranh cùng giường ở lượt chạy có tải nền | Codex kiểm lại, nhóm phát triển phụ trách nếu tái diễn | [Bài 031 → 040](../../../tests/integration/upgrade-040.test.ts) nhận 44 mã 23P01 và 5 lỗi thiếu mã, bước PostgreSQL dừng ở 178/179. Kiểm riêng 5/5 lần đạt. Có khả năng chờ kết nối quá hạn khi chạy nhiều bộ song song, chưa đủ log để khẳng định. Khi thử lại toàn bộ, giới hạn hai tiến trình Vitest, giữ nguyên 49 yêu cầu tranh chấp và mọi thời hạn. |
| Cảnh báo của Vite | Nhóm frontend | Entry JS khoảng 729 kB, gzip khoảng 232 kB. Có 15 cảnh báo chỉ thị `use client` từ thư viện. Giữ ngưỡng cảnh báo. Theo dõi thời gian tải trên thiết bị thật trước khi quyết định tách thêm mã. |
| Điều kiện ngoài máy local | Chủ dự án và vận hành | Chưa có máy đích, tên miền, hai mạng, diễn tập cắt chuyển thực tế hoặc UAT của người được giao. G3 toàn gói, G5 và G6 chưa duyệt. Không cắt chuyển. |

## Bảo mật

- `npm audit --package-lock-only --omit=dev` và `npm audit --package-lock-only` cùng trả 0 cảnh báo tại thời điểm kiểm. Cài sạch từ lockfile, bỏ chạy script cài đặt. `npm ls --all` thành công. `npm audit signatures` kiểm chữ ký registry của 409 gói đã cài, 141 gói có chứng thực đã xác minh. Xem [phạm vi kiểm tra của npm](https://docs.npmjs.com/cli/v11/commands/npm-audit/).
- Rà mẫu khóa riêng, thông tin kết nối PostgreSQL kèm mật khẩu và một số tiền tố thông tin xác thực trong mã, script và test. Trong bản dựng, kiểm loại tệp, tham chiếu tài nguyên của HTML, source map và dấu hiệu khóa riêng. Kiểm thêm biến bí mật backend và mã hồ sơ mẫu trên web. Không phát hiện theo các mẫu đã kiểm. Không suy rộng thành bảo đảm an toàn tuyệt đối.
- [Kiểm hai trạm](../../../scripts/oc07-station-smoke.mjs) bằng `node --env-file=.env scripts/oc07-station-smoke.mjs --renew --disconnect`. Thay chứng thư trên clinic.test, đăng nhập đúng trạm, API và SSE kết nối lại. Mất phản hồi chỉ ghi một lần. Thu hồi trạm ẩn danh sách, trạm kia vẫn dùng được. Bản cũ bị chặn ghi. Mã 409 và 403 ở các ca này là kết quả kiểm từ chối. Chrome thử dùng CA tạm. [Phép kiểm Node TLS](../../../scripts/demo/renew-station.mjs) kiểm chứng thư riêng.
- [Kiểm API](../../../tests/integration/oc07-web-access.test.ts) bao gồm quyền theo vị trí và người được giao, JWT sai, đổi quyền, đăng xuất, hết phiên, hai lần làm mới đồng thời và phát lại token. Không gửi dữ liệu phòng khám lên dịch vụ ngoài.

## Hồi quy và đối chiếu dữ liệu

| Việc kiểm | Kết quả quan sát |
|---|---|
| Bản đầu, thư mục `tmp/oc07-check-Fc4puU` | 13/13 bước đạt trong 7 phút 16 giây. Đã phát hiện khác biệt xuống dòng khi so bản dựng độc lập. |
| Lần kiểm LF có tải nền, `tmp/oc07-check-sfPUW0` | Lint, typecheck, kiểm thử nhanh và dựng đạt. Dừng tại bài tranh chấp 031 → 040. Các bước sau không chạy trong lần này. |
| Lượt cuối 17:16:53–17:24:26 | 13/13 bước đạt trong 7 phút 33 giây. Lint, kiểm ranh giới import, typecheck, build, 578/578 bài unit, HTTP, frontend và 179/179 bài PostgreSQL. Đối chiếu 300/300 tệp sau khi hoàn tất. |
| Kiểm quy trình | OpenSpec strict 12/12. Schema intent-driven, doctor và 9 kiểm tra quy trình đạt. |
| Cài mới, nâng cấp, phục hồi vật lý | 39 migration, nguồn 26 và đích 54 bảng. Bản phụ sai một byte bị từ chối. Khôi phục bản cũ, nâng cấp lại, kiểm hai bản web và loại bản thiếu biên nhận. Hai trạm cũ bị từ chối, Tiếp nhận và Auto vẫn tạm dừng. |
| Giới hạn | Dùng máy thử, PostgreSQL riêng, Chrome tự động và dữ liệu giả. Chưa đo ngưỡng chấp nhận tại phòng khám. Kết quả scan phụ thuộc và kiểm mẫu không thay đánh giá độc lập trên hệ thống đích. |

Bằng chứng trên máy kiểm ở `tmp/oc07-check-bFLCqr` gồm `checks.json` và 280 ảnh Chrome. Hoàn thiện và ra viện có 36 ảnh, đính chính và kết thúc theo giấy 72, kiểm lại hồ sơ 24, báo cáo hai trạm 32, đăng xuất máy chung 48 và truy cập web 68. Ca sáu vị trí kiểm đúng người, khám, hướng dẫn, phân giường, hai người thực hiện, vệ sinh, trả bổ sung và ghi ra viện. Hai trạm đối chiếu hai lần thực hiện, ba đoạn phân công nhân viên và bốn biên nhận Excel. Trạm bị thu hồi mất quyền, trạm còn lại giữ quyền.

Bản giữ lại tại `tmp/oc07-g5-review-nKfNOy` gồm `dist/web`, `dist/backend` và `files.sha256`. Đây là đầu ra đã kiểm trên máy phát triển. Bộ cài, cấu hình đích, khóa và CSDL sản xuất nằm ngoài phạm vi. Các thư mục `tmp` không được lưu trong Git.

## Cách kiểm lại

1. Xác minh HEAD và thay đổi đang có. Dùng đầu vào LF theo [Git attributes](https://git-scm.com/docs/gitattributes). [git archive](https://git-scm.com/docs/git-archive) đọc thuộc tính của commit theo mặc định. Trong đợt 9.1, quy tắc mới còn ở cây làm việc nên đã kiểm riêng với `--worktree-attributes`. Có thể đối chiếu trực tiếp từ commit bằng `git -c core.autocrlf=false -c core.eol=lf archive`.
2. Trong thư mục tách biệt, dùng `src`, `scripts/preflight.mjs`, `package.json`, lockfile và ba tệp tsconfig gốc, build, web. Không lấy `.env`. Chạy `npm ci --ignore-scripts --no-audit --no-fund`, `npm ls --all` và `npm run web:build`. Kiểm danh sách tệp và dấu kiểm ở trên. Thử lại nếu có thay đổi nguồn hoặc công cụ.
3. Trên máy thử có PostgreSQL riêng theo [README](../../../README.md), đặt `$env:VITEST_MAX_WORKERS='2'` trong PowerShell của lượt kiểm rồi chạy `npm run verify:local`, hai lệnh audit, kiểm chữ ký, kiểm hai trạm và `node scripts/oc07-restore-drill.mjs`. Tách lần thử tải, cài thư viện và diễn tập phục hồi khỏi phép đo giao dịch đồng thời.
4. Dừng nếu lệch bản, phát hiện chưa xử lý hoặc chưa đủ bằng chứng. Lỗi trong môi trường thử không cho phép ghi lên cơ sở thật. Tham khảo [kiểm nâng cấp và đường quay lui](oc07-53-upgrade-restore.md).
