# Nền chạy local ClinicFlow

## ADDED Requirements

### Requirement: FND-01 Toolchain và dependency tái lập được

Workspace SHALL pin Node.js 24 LTS, Express, Zod, strict TypeScript và các package stable tương thích bằng cấu hình/lockfiles. Hướng dẫn MUST có lệnh npm ci/build/start/check từ root; thiếu prerequisite phải báo rõ, không tự đổi runtime hoặc dùng prerelease để báo thành công. Không yêu cầu SDK .NET hay NestJS CLI.

#### Scenario: FND-01-S1 Chạy từ workspace mới
- **GIVEN** Node runtime và PostgreSQL local đã được chuẩn bị theo hướng dẫn
- **WHEN** developer làm theo lệnh install/build/start đã ghi
- **THEN** API và SPA khởi động với phiên bản dependency xác định trong workspace
- **AND** không cần chỉnh secrets hoặc cấu hình hệ thống toàn máy để hoàn tất bootstrap

#### Scenario: FND-01-S2 Runtime không khớp phiên bản đã pin
- **GIVEN** Node runtime hiện có không thỏa phiên bản đã pin
- **WHEN** preflight hoặc build kiểm tra toolchain foundation Node.js
- **THEN** kết quả chỉ rõ runtime không tương thích và cách chuẩn bị local
- **AND** project không bị đổi baseline hoặc ghi build Passed thay cho lần chưa chạy

### Requirement: FND-02 Một host có health và hợp đồng phát triển rõ

Backend SHALL có một host Express/Node.js, endpoint `GET /health/live` trả HTTP 200 và JSON `{"status":"healthy"}` khi tiến trình phục vụ được request. OpenAPI Development SHALL mô tả endpoint này tại `/openapi/v1.json`; health là liveness tiến trình, không chứng nhận database, đăng nhập, lịch hoặc MVP hoàn thành. Response MUST không chứa cấu hình nhạy cảm hoặc dữ liệu nghiệp vụ.

> Bản một máy. Vòng đời host độc lập với trạm trong dự thảo OC-07 LAN-01.

#### Scenario: FND-02-S1 Host phục vụ liveness
- **GIVEN** host local đã khởi động
- **WHEN** client gọi GET /health/live
- **THEN** nhận HTTP 200 với status healthy
- **AND** response không khẳng định đã kết nối database hoặc duyệt quy tắc chuyên môn

#### Scenario: FND-02-S2 OpenAPI chỉ phục vụ môi trường phát triển
- **GIVEN** host chạy ngoài Development
- **WHEN** client yêu cầu /openapi/v1.json
- **THEN** tài liệu phát triển không được phục vụ tại endpoint đó
- **AND** dữ liệu/cấu hình nội bộ không xuất hiện trong response

### Requirement: FND-03 Khung SPA xử lý kết nối và thử lại

Frontend SHALL là React/Vite strict TypeScript có vùng nội dung chính và dùng cấu hình API công khai khi phát triển, dùng đường dẫn tương đối cùng nguồn HTTPS nội bộ khi chạy qua Electron. Khung nội bộ SHALL cho biết trạng thái kết nối host từ health contract; khi mất kết nối phải có thông báo dễ hiểu và thao tác thử lại, không hiển thị connection string, stack trace hoặc dashboard bệnh nhân giả như dữ liệu thật. Request đang chờ MUST hủy được khi component kết thúc và có giới hạn chờ hữu hạn.

#### Scenario: FND-03-S1 Kết nối thành công
- **GIVEN** API base URL local hợp lệ và health trả status healthy
- **WHEN** khung SPA kiểm tra kết nối
- **THEN** giao diện hiển thị trạng thái đã kết nối
- **AND** trạng thái không được mô tả là MVP hoặc lịch điều trị đã sẵn sàng sử dụng thực tế

#### Scenario: FND-03-S2 Mất kết nối rồi thử lại
- **GIVEN** lần kiểm tra đầu thất bại hoặc hết thời gian chờ
- **WHEN** người dùng chọn thử lại sau khi host phục hồi
- **THEN** trạng thái lỗi được thay bằng kết quả lần kiểm tra mới
- **AND** thông báo người dùng không chứa chi tiết kỹ thuật nhạy cảm từ lỗi

### Requirement: FND-04 Kiểm chứng provider bằng PostgreSQL thật

Foundation SHALL có integration check dùng node-postgres (pg) stable tương thích Node.js 24 để kết nối PostgreSQL 18.x local được chỉ định và chạy SELECT 1. Probe SHALL chỉ nằm trong tests, không có model/migration nghiệp vụ hoặc tạo/xóa database. Kết quả MUST phân biệt thành công, thất bại và chưa chạy; không dùng database giả hoặc test bị bỏ qua nhưng ghi Passed. Kiểm driver tách khỏi bài thử giao dịch FND-11.

#### Scenario: FND-04-S1 Provider kết nối database local
- **GIVEN** một database PostgreSQL local được chỉ định cùng credentials ngoài source
- **WHEN** integration check dùng driver pg để kiểm tra kết nối
- **THEN** có kết quả kết nối thật với database đó
- **AND** check không tạo/xóa bảng, schema hoặc dữ liệu nghiệp vụ

#### Scenario: FND-04-S2 Database chưa được chuẩn bị
- **GIVEN** cấu hình database thiếu hoặc kết nối thất bại
- **WHEN** chạy hoặc tổng kết integration check bắt buộc
- **THEN** kết quả là Failed hoặc Not Run kèm lý do đã loại secrets phù hợp với việc thực sự xảy ra
- **AND** foundation chưa được ghi hoàn thành toàn bộ checks hoặc đổi sang provider giả

### Requirement: FND-05 Cấu hình local bảo vệ secrets

Cấu hình public của SPA MUST không chứa credentials; secrets chỉ được nhận từ environment hoặc user-secrets phù hợp, với file mẫu chỉ có placeholder. Lệnh khởi động/check SHALL không sửa PATH, trust store hoặc cấu hình toàn máy ngầm. Dữ liệu/tài khoản thật trong các nguồn SHALL không được import vào foundation; hướng dẫn local MUST nêu rõ phạm vi phát triển.

#### Scenario: FND-05-S1 Cấu hình mẫu có thể chia sẻ
- **GIVEN** workspace có file mẫu cấu hình và ignore phù hợp
- **WHEN** developer review diff và frontend build output
- **THEN** không có database password hoặc connection string chứa secrets bị đóng gói hoặc ghi vào source

#### Scenario: FND-05-S2 Check database thất bại với credentials riêng
- **GIVEN** một connection string chỉ có trong môi trường local
- **WHEN** check kết nối thất bại và ghi kết quả
- **THEN** log/evidence chỉ nêu loại lỗi cần xử lý
- **AND** không in lại connection string hoặc giá trị bí mật

### Requirement: FND-06 Giữ ranh giới kiến trúc khi bootstrap

Foundation SHALL giữ một backend và ba module đã chốt trong config, dựng boundaries/public contracts, shared transaction interface và PgUnitOfWork thực tế theo 64A. Chưa tạo nghiệp vụ/migration tables hoặc global repository collection. Domain/Application MUST độc lập framework/DB; driver probe riêng chỉ ở tests, readiness production dùng adapter riêng với cùng pg pool configuration. Infrastructure dùng pg, SQL tham số hóa và mapper tường minh theo 73A, không ORM.

#### Scenario: FND-06-S1 Review solution foundation
- **GIVEN** source foundation đã được tạo
- **WHEN** review imports, composition root `bootstrap/container.ts` và các persistence type
- **THEN** có đúng một host API và probe driver chỉ nằm trong tests
- **AND** không có service độc lập, global repository collection hoặc framework/DB reference trong Domain/Application

#### Scenario: FND-06-S2 Ranh giới lưu trữ
- **GIVEN** cổng thử nhận chuỗi có dấu nháy và một giá trị rỗng hợp lệ
- **WHEN** chạy truy vấn PostgreSQL tham số hóa rồi ánh xạ kết quả
- **THEN** dữ liệu giữ nguyên, không ghép đầu vào thành SQL hoặc trả kiểu pg qua cổng

### Requirement: FND-07 Checks và bằng chứng đóng change

Developer SHALL chạy npm ci/build, backend API tests, frontend typecheck/lint/behavior tests/build và provider integration check thích hợp. Record SHALL có revision, lệnh, môi trường, actual result và hạn chế; scenario chưa chạy vẫn là Not Run. **Definition of Done** MUST không được đánh dấu đạt chỉ vì artifact OpenSpec đủ hoặc health trả 200.

#### Scenario: FND-07-S1 Tổng kết đủ kết quả thật
- **GIVEN** source đã có và các check bắt buộc đã chạy
- **WHEN** tổng kết foundation
- **THEN** mỗi check có actual result, lệnh và phạm vi xác định được
- **AND** chỉ đóng task tương ứng đã có bằng chứng đạt

#### Scenario: FND-07-S2 Một check bắt buộc chưa chạy
- **GIVEN** backend build đạt nhưng PostgreSQL integration chưa chạy
- **WHEN** review hoàn thành change
- **THEN** database check vẫn là Not Run với tác động được nêu
- **AND** foundation không được ghi hoàn thành toàn bộ kiểm chứng

### Requirement: FND-08 Origin phát triển được giới hạn

API SHALL cho phép request browser từ origin SPA local được cấu hình cụ thể; không dùng allow-all origins hoặc credentials khi change chưa có cơ chế đăng nhập. Cấu hình mặc định SHALL phục vụ loopback và không tự mở host ra mạng phòng khám.

#### Scenario: FND-08-S1 Origin local được khai báo
- **GIVEN** origin SPA local khớp cấu hình API
- **WHEN** browser gửi request health từ origin đó
- **THEN** response có CORS header phù hợp cho origin đã khai báo

#### Scenario: FND-08-S2 Origin khác không được cho phép
- **GIVEN** một origin không có trong cấu hình phát triển
- **WHEN** request có Origin đó tới API
- **THEN** response không cấp Access-Control-Allow-Origin cho origin đó
- **AND** API không thay cấu hình thành wildcard để làm check thành công

### Requirement: FND-09 Readiness phản ánh kết nối PostgreSQL

Host SHALL có GET /health/ready dùng adapter SELECT 1 với hạn tối đa 3 giây cho một lần kiểm kể cả chờ lấy kết nối và các readiness guard được wire khi module hiện diện; trả200/503, không lộ credentials. Khi OPS-05 bật recovery review MUST chưa normal-ready dù DB truy cập được. Adapter tách test-only probe; liveness không phụ thuộc DB.

#### Scenario: FND-09-S1 Database mất kết nối
- **GIVEN** host đang sống nhưng PostgreSQL không truy cập được
- **WHEN** client đọc liveness và readiness
- **THEN** liveness trả 200, readiness trả 503 trong giới hạn chờ và không lộ connection string

#### Scenario: FND-09-S2 Phục hồi chưa đối chiếu xong
- **GIVEN** OPS-05 đã được tích hợp, PostgreSQL truy cập được nhưng recovery review còn bắt buộc
- **WHEN** đọc health readiness và truy cập luồng đối chiếu có quyền
- **THEN** normal readiness503, luồng auth/đối chiếu vẫn truy cập được theo quyền, không coi DB ping là safe operation

### Requirement: FND-10 Compose và cấu hình phát triển tái lập

Foundation SHALL có docker-compose.yml profile phát triển với PostgreSQL18 healthcheck và extension bootstrap; .env.example chỉ placeholder, database port loopback. Bộ cài Windows 11 x64 và diễn tập phục hồi thuộc OC-06. Không tự triển khai từ scaffold hoặc buộc cài Docker tại phòng khám.

#### Scenario: FND-10-S1 Chuẩn bị database local
- **GIVEN** Docker Linux engine đã sẵn sàng và cấu hình mẫu được điền ngoài Git
- **WHEN** developer chạy hướng dẫn Compose từ root
- **THEN** PostgreSQL18 healthy với btree_gist/pg_trgm và provider/readiness tests truy cập database được chỉ định

#### Scenario: FND-10-S2 Tách môi trường phát triển khỏi dữ liệu phòng khám
- **GIVEN** máy phát triển có cấu hình Compose để kiểm thử
- **WHEN** khởi tạo môi trường phát triển
- **THEN** dùng dữ liệu thử và vị trí riêng, không mở kết nối LAN, không gắn ổ hoặc chạy migration trên dữ liệu khách

### Requirement: FND-11 Boundary và transaction contract được kiểm chứng

Foundation SHALL dùng năm tầng tập trung trong `src/backend`. Ba module dùng cổng riêng, giao tiếp qua hợp đồng TS thuần và cùng TransactionContext mờ. Bộ kiểm MUST chặn nhóm lạ, import sai tầng và framework hoặc DB trong lõi, kể cả alias, kiểu, import động và re-export. PgUnitOfWork dùng một kết nối mỗi giao dịch, cách ly song song, commit hoặc rollback, đóng context và trả kết nối cả khi lỗi. OC-01 chỉ định nghĩa hợp đồng ReadSnapshotRunner.

#### Scenario: FND-11-S1 Import sai tầng bị phát hiện
- **GIVEN** fixture đưa pg vào Domain qua alias hoặc re-export
- **WHEN** chạy architecture checks
- **THEN** check thất bại tại import vi phạm và phiên bản không được ghi đạt boundary validation

#### Scenario: FND-11-S2 Transaction không cấp global repositories
- **GIVEN** shared transaction contract đã có
- **WHEN** review public types của Foundation
- **THEN** context không chứa PoolClient hoặc danh sách repositories của mọi module và Application chỉ tham chiếu public contracts hợp lệ

#### Scenario: FND-11-S3 Ghi đồng bộ
- **GIVEN** hai cổng kiểm thử ghi trên PostgreSQL 18 trong cùng một lần chạy
- **WHEN** cả hai hoàn tất
- **THEN** hai thay đổi cùng được lưu và không thể tái dùng context đã kết thúc

#### Scenario: FND-11-S4 Hoàn tác khi cổng sau lỗi
- **GIVEN** cổng thứ nhất đã ghi trong giao dịch thử
- **WHEN** cổng sau báo lỗi
- **THEN** không có thay đổi dở dang, kết nối được giải phóng và giao dịch tiếp theo chạy được

#### Scenario: FND-11-S5 Giao dịch song song
- **GIVEN** hai giao dịch chạy đồng thời với dữ liệu thử riêng
- **WHEN** một giao dịch thất bại và một giao dịch thành công
- **THEN** chỉ dữ liệu của giao dịch thành công được lưu, không dùng nhầm context

#### Scenario: FND-11-S6 Tổ chức mã nguồn theo tầng
- **GIVEN** backend dùng năm tầng domain, application, infrastructure, presentation và bootstrap
- **WHEN** kiểm cây mã có một tệp thuộc cây module cũ hoặc nhóm không có chủ sở hữu
- **THEN** kiểm tra thất bại và nêu đường dẫn cần phân loại

#### Scenario: FND-11-S7 Bảo vệ ranh giới sau khi gom tầng
- **GIVEN** Use Case tiếp nhận cần thông tin nguồn lực
- **WHEN** kiểm import qua `application/contracts` và qua cổng nội bộ riêng của nguồn lực
- **THEN** chỉ hợp đồng công khai được phép, kể cả khi đổi sang alias, type import hoặc re-export
- **AND** kiểm riêng router nhập pg và kho dữ liệu nhập Express phải báo lỗi đúng tệp và dòng

#### Scenario: FND-11-S8 Giữ nguyên chuỗi khởi tạo cơ sở dữ liệu
- **GIVEN** sáu tệp SQL của revision 62152a0 và bản đã chuyển vào infrastructure/database/migrations
- **WHEN** so sánh nội dung, kiểm mount Compose và nâng schema thử 031 lên 040
- **THEN** nội dung SQL giữ nguyên, 001 trỏ đúng tệp, dữ liệu khám còn nguyên và schema cuối có 26 bảng

### Requirement: FND-12 Trạng thái khởi động và thử lại có giới hạn

GET /api/v1/system/startup SHALL chỉ trả trạng thái tối thiểu cho phiên khởi chạy hợp lệ. Dùng STARTING, SETUP_REQUIRED, READY, RECOVERY_REQUIRED hoặc BLOCKED. Không công khai thông tin cài đặt qua health. Khi PostgreSQL chậm, mỗi lần kiểm MUST nằm trong 3 giây và trong tổng 30 giây tự thử kể từ lần đầu. Hết hạn cho thử lại thủ công. Lỗi định danh hay phiên bản không được tự sửa bằng thử lại.

#### Scenario: FND-12-S1 Kết nối chậm
- **GIVEN** máy chờ PostgreSQL từ giây 0
- **WHEN** kết nối được ở giây 20 với bộ dữ liệu hợp lệ đã bàn giao
- **THEN** chuyển từ STARTING sang READY cho đăng nhập, không tự mở ca

#### Scenario: FND-12-S2 Hết thời gian chờ
- **GIVEN** PostgreSQL chưa sẵn sàng kể cả lúc chờ kết nối
- **WHEN** đến giây 30
- **THEN** dừng tự thử, cho thử lại thủ công, không chồng yêu cầu hoặc tạo dữ liệu mới

#### Scenario: FND-12-S3 Phục hồi cần đối chiếu
- **GIVEN** đúng dữ liệu và phục hồi chưa được giải phóng
- **WHEN** phiên mở hợp lệ đọc startup
- **THEN** nhận RECOVERY_REQUIRED dù ready trả 503, vẫn cho đăng nhập và đối chiếu theo quyền

#### Scenario: FND-12-S4 Cài mới và sai dữ liệu
- **GIVEN** có bộ mới đang trong phiên bàn giao và một máy khác bị mất ổ đã gắn
- **WHEN** kiểm trạng thái từng máy
- **THEN** chỉ máy mới được SETUP_REQUIRED, máy mất ổ là BLOCKED và không khởi tạo Owner

#### Scenario: FND-12-S5 Chưa có phiên ứng dụng
- **GIVEN** Express đang chạy
- **WHEN** một yêu cầu không gắn với phiên mở hợp lệ đọc startup
- **THEN** bị từ chối, health công khai không lộ trạng thái bàn giao, định danh hoặc bí mật

### Requirement: FND-13 Kiểm chứng tích hợp Electron tối thiểu

OC-01 SHALL kiểm chứng Electron chạy một Express trên loopback, React cùng nguồn HTTPS, kiểm chứng thư và cửa sổ gọi. Renderer MUST không có truy cập PostgreSQL trực tiếp. Bộ cài, đăng ký dịch vụ và Task Scheduler vẫn thuộc OC-06.

#### Scenario: FND-13-S1 Mở hai lần và thoát
- **GIVEN** ứng dụng thử nghiệm đã mở trên Windows
- **WHEN** mở lần nữa rồi thoát đúng cách
- **THEN** chỉ một backend phục vụ cửa sổ hợp lệ, thoát giải phóng backend và cổng, không dừng dịch vụ PostgreSQL

#### Scenario: FND-13-S2 Sai đích hoặc sai cửa sổ
- **GIVEN** có chứng thư không khớp hoặc nguồn cửa sổ không hợp lệ
- **WHEN** thử truy cập ứng dụng
- **THEN** từ chối kết nối sai hoặc thao tác sai nguồn, không bỏ qua lỗi TLS hay đưa thông tin kết nối DB vào renderer

#### Scenario: FND-13-S3 Backend chưa phục vụ
- **GIVEN** tiến trình con không khởi động được
- **WHEN** Electron chờ khởi động
- **THEN** báo lỗi tại máy, không phụ thuộc phản hồi startup, không sinh backend trùng hoặc tự thiết lập dữ liệu

#### Scenario: FND-13-S4 Khởi động sau dừng bất thường
- **GIVEN** ứng dụng không có dấu đóng bình thường của lần chạy trước và trạng thái còn chưa đọc xong
- **WHEN** khởi động Express và các thành phần nền
- **THEN** không chạy bộ tự gán trước khi phân loại dừng và kiểm phục hồi. Không đổi epoch chỉ vì dừng bất thường
