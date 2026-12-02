# ADR-0003: Dùng Express + TypeScript thuần thay cho NestJS để đồng bộ chuẩn ReactJS + Node.js

## Status

Accepted

## Context

Trước khi viết dòng mã nguồn đầu tiên (`0/21` foundation tasks), chủ dự án xem xét lại lựa chọn framework trên nền Node.js 24 LTS và ưu tiên đi theo chuẩn `ReactJS (Vite) + Node.js` gọn nhẹ, dễ học, dễ đọc hiểu luồng thực thi mà không bị che khuất bởi hệ thống decorators, modules và DI tokens phức tạp của NestJS (`DEC-TECH-003`).

## Considered Options

- **Phương án 1 (Chọn):** `Node.js 24 LTS + Express + strict TypeScript + Zod` cho Backend kết hợp `ReactJS 19 + Vite 8 + strict TypeScript` cho Frontend, lắp ráp các lớp Clean Architecture trực tiếp bằng constructor trong `bootstrap/container.ts`.
- **Phương án 2:** Giữ `NestJS + TypeScript` (`ADR-0001`).
- **Phương án 3:** Chuyển sang `Next.js` full-stack hoặc `Next.js + Node.js` rời.

## Decision

Chọn **Phương án 1** (`DEC-TECH-003`), thay thế phần lựa chọn framework NestJS của [ADR-0001](0001-adopt-nodejs-nestjs.md) trong khi vẫn giữ nguyên Node.js 24 LTS, PostgreSQL 18 và ReactJS (Vite).

## Consequences

- Positive: Loại bỏ hoàn toàn `reflect-metadata`, decorators và `@nestjs/*`; cấu trúc `Express Router + Zod Schema + bootstrap/container.ts` đối xứng gần như tuyệt đối với `FastAPI Router + Pydantic Schema + app/bootstrap/` của kho mẫu `E:\travel-agent`; nhẹ RAM và khởi động tức thời.
- Negative: Tự tổ chức các middleware chuẩn (`requireAuth`, `requirePermissions`, `idempotencyMiddleware`, `domainErrorHandler`) thay vì dùng Guard/Filter đóng sẵn của NestJS.
- Follow-up: Chuẩn hóa bộ 4 middlewares dùng chung tại `src/backend/shared/presentation/middlewares/` ngay trong Phase 1.
