# ADR-0001 — Backend Node.js và NestJS với TypeScript

## Status

Superseded by [ADR-0003](0003-adopt-express-over-nestjs.md) (giữ hướng Node.js 24 LTS + TypeScript, thay phần framework NestJS bằng Express gọn nhẹ theo `DEC-TECH-003` ngày 28/11/2026)

Ngày ghi 16/11/2026, Asia/Bangkok. Nguồn DEC-TECH-001: người dùng yêu cầu đổi ASP.NET Core sang Node.js để thuận tiện deploy/triển khai, rồi chọn NestJS + TypeScript trong câu hỏi lựa chọn framework. Accepted chỉ cho hướng nền tảng này, không tự duyệt G2/G3/G4 hoặc thực thi code.

## Context and Problem Statement

Repo chưa có source app hoặc DB production. [Foundation design](../design.md) cần thay bootstrap/toolchain trước code; giữ modular monolith và Domain/Application độc lập framework. Người thực hiện ưu tiên hệ công cụ JavaScript/TypeScript thống nhất. Chưa có dữ liệu benchmark/chi phí hosting để kết luận Node luôn dễ hoặc rẻ hơn .NET.

## Considered Options

- Giữ ASP.NET Core: tận dụng planning đã có; cần bộ SDK/test/persistence .NET riêng với frontend.
- Node.js + NestJS + TypeScript: module/DI và kiểm thử có cấu trúc, cùng ngôn ngữ frontend; cần giữ framework ngoài core và kiểm dependency/decorator toolchain.
- Node.js + Express + TypeScript: ít cấu trúc framework hơn, nhưng tự chuẩn hóa module/DI/validation nhiều hơn; người dùng không chọn phương án này.

## Decision Outcome

Chosen option: Node.js + NestJS + TypeScript theo lựa chọn người dùng. Node 24 LTS là mốc runtime chung backend/frontend; exact patches stable được pin khi scaffold. PostgreSQL và React/Vite giữ nguyên; dùng pg cho foundation probe, chưa quyết định production ORM/migration bằng ADR này.

### Consequences

- Good: dùng chung hệ công cụ TS/npm và giữ module/DI rõ; chưa tốn công port code vì chưa có backend.
- Bad: phải cập nhật planning .NET/test/provider; Nest dễ làm framework rò vào core nếu dùng decorators trong Application; CPU-heavy search có thể chặn HTTP event loop.
- Follow-up: factory providers ở API, dependency checks, pin/build/tests/PG probe; đo search và dùng worker threads nội bộ nếu cần. Cách deploy thực tế và ORM là quyết định sau, không tự thêm microservices hoặc deploy.

Nguồn tham khảo: [Nest TypeScript](https://docs.nestjs.com/), [Nest factory providers](https://docs.nestjs.com/fundamentals/custom-providers), [Node worker threads](https://nodejs.org/api/worker_threads.html).
