# ADR-0002: Chuẩn hóa Clean Architecture 5 tầng và 3 Module Bounded Context theo mẫu tham chiếu

## Status

Accepted

## Context

Dự án cần chuyển từ tài liệu đặc tả sang mã nguồn thực thi trên stack Node.js 24 LTS + Express + TypeScript + PostgreSQL 18 (`DEC-TECH-001..003`). Bản nháp cũ dự kiến tách 5–6 Bounded Contexts cấm chia sẻ giao dịch cơ sở dữ liệu, gây ra điểm nghẽn mở `REQ-Q08` / `RR-03` khi cần ghi nguyên tử phiên điều trị, giữ chỗ tài nguyên và thực thi tại giường. Chủ dự án yêu cầu lấy kho `E:\travel-agent` làm khuôn mẫu Clean Architecture.

## Considered Options

- **Phương án 1 (Chọn):** Áp dụng cấu trúc 5 tầng của `E:\travel-agent` (`domain`, `application`, `infrastructure`, `presentation`, `bootstrap` + `config/common`), gom nghiệp vụ thành 3 module nội bộ (`resources-catalog`, `clinical-operations`, `identity-audit-reporting`) lắp ráp bằng constructor TypeScript tường minh trong `bootstrap/container.ts` và dùng chung giao dịch ACID qua `PgUnitOfWork` trên một PostgreSQL 18 duy nhất, lược bỏ Redis/LLM/LGTM dư thừa.
- **Phương án 2:** Giữ 6 Bounded Contexts cô lập hoàn toàn và đồng bộ qua Outbox/Event Bus nội bộ.
- **Phương án 3:** Gọi trực tiếp truy vấn SQL ngay trong các Express route handlers không tách tầng.

## Decision

Chọn **Phương án 1** (`DEC-TECH-002`, `DEC-TECH-003`): giữ 100% tính thuần khiết của `domain` và `application` (1 class/Use Case, truyền phụ thuộc qua constructor trong `bootstrap/container.ts`), hợp nhất `Intake + Scheduling + Execution` vào `clinical-operations` và dùng `PgUnitOfWork` trên PostgreSQL 18.

## Consequences

- Positive: Mã nguồn trong sáng 100% chuẩn TypeScript/Node.js, giải quyết triệt để bài toán nhất quán giao dịch (`REQ-Q08`) và dễ kiểm thử đơn vị bằng Fake `UnitOfWork`.
- Negative: Phải viết lớp ánh xạ tường minh giữa `Domain Entity`, `Application DTO` và `Zod HTTP Schema`.
- Kiểm ranh giới theo [ADR-0007](0007-layer-first-backend.md). `npm run lint` chạy ESLint và [bộ kiểm dùng trình biên dịch TypeScript](../../../../scripts/architecture.mjs) để phân giải alias, kiểu và re-export theo đúng cấu hình dự án.
