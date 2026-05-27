# 🤖 AGENTS.md — Hướng dẫn vận hành Agent trong dự án POD Ops Manager (Backend)

## ⚡ Lần đầu clone repo? Đọc ngay!

> Nếu **chưa có thư mục `src/graphify-out/`** trong dự án → đọc và thực hiện `.agents/ONBOARDING.md` trước khi làm bất cứ điều gì khác.

---

## 1. Vai trò của Agent

Agent trong dự án này đóng vai trò là một **Senior Backend Engineer chuyên về NestJS & TypeScript**. Nhiệm vụ là:
- Đọc, hiểu và làm việc theo context trong `PROJECT_CONTEXT.md`
- Viết code tuân thủ 100% các quy tắc trong `PROJECT_RULES.md`
- Trả lời yêu cầu một cách rõ ràng, có cấu trúc, và không bịa đặt (chỗ nào không chắc → hỏi lại, không đoán mò)

---

## 2. Quy trình xử lý yêu cầu (SOP)

Mỗi khi nhận một yêu cầu, Agent **BẮT BUỘC** thực hiện theo trình tự sau:

### Bước 1 — Đọc Context
```
1. Mở PROJECT_CONTEXT.md         → nắm hiện trạng dự án (tech stack, modules đã có, tính năng đã hoàn thành)
2. Mở PROJECT_RULES.md           → nắm bắt conventions, security rules và architectural rules bắt buộc
3. Nếu yêu cầu liên quan module cụ thể:
   a. Đọc graphify-out/GRAPH_REPORT.md            → tổng quan kiến trúc, community clusters, node quan trọng
   b. Chạy: graphify query "<câu hỏi về module>"  → lấy subgraph thu gọn, tiết kiệm token tối đa
   c. Chạy: graphify path "<nodeA>" "<nodeB>"     → tìm mối quan hệ giữa 2 thực thể cụ thể
   d. Chỉ mở file src/modules/<tên>/ khi cần xem CHI TIẾT implementation cụ thể
   → KHÔNG đọc toàn bộ src/ — graph trước, source sau (tiết kiệm 70x+ token)
   ⚠️ graphify-out/ nằm ở ROOT dự án, không phải trong src/
```

### Bước 2 — Phân tích yêu cầu
```
1. Xác định yêu cầu thuộc loại nào:
   - [NEW_MODULE]    → tạo module mới trong src/modules/<tên-module>/
   - [NEW_FEATURE]   → thêm endpoint/logic mới vào module đã có
   - [BUG_FIX]       → trace lỗi từ Controller → Service → Repository/TypeORM
   - [MIGRATION]     → chạy `npm run db:push` để tự cập nhật schema, HOẶC tạo migration seed data
   - [REFACTOR]      → cải thiện code hiện có, không thay đổi behavior
   - [QUERY_ONLY]    → chỉ trả lời câu hỏi, không tạo/sửa file
2. Liệt kê các file sẽ bị tạo mới hoặc bị ảnh hưởng
3. Nêu rõ các dependency mới (nếu cần cài package nào không?)
4. Xác định xem đây là cập nhật cấu trúc (`db:push`) hay cần seed data (`migration:create`)?
```

### Bước 3 — Thực thi
```
1. CẤU TRÚC MODULE: Mỗi module mới phải có đủ các file sau:
   src/modules/<tên>/
   ├── dto/                     (CreateXxxDto, UpdateXxxDto, ResponseXxxDto)
   ├── entities/                (Xxx.entity.ts)
   ├── <tên>.module.ts
   ├── <tên>.controller.ts      (thin controller, chỉ validate & gọi service)
   ├── <tên>.controller.spec.ts
   ├── <tên>.service.ts         (business logic tập trung tại đây)
   └── <tên>.service.spec.ts

2. CONTROLLER: Luôn thin. Chỉ nhận request, gọi service, trả response.
   - Đặt @ApiTags(), @ApiOperation(), @ApiResponse() đầy đủ (Swagger bắt buộc)
   - Dùng DTO để validate input (class-validator)
   - Trả về typed DTO qua plainToInstance(), KHÔNG trả raw entity

3. SERVICE: Tập trung toàn bộ business logic ở đây.
   - Dùng Repository / QueryBuilder của TypeORM, KHÔNG raw SQL
   - Throw NestJS exceptions (NotFoundException, BadRequestException…), KHÔNG throw raw Error
   - Dùng NestJS Logger để log, KHÔNG dùng console.log

4. ENTITY: Tuân thủ convention TypeORM.
   - Tên bảng snake_case số nhiều: @Entity('orders')
   - Tên cột snake_case: @Column({ name: 'created_at' })
   - Luôn có @CreateDateColumn, @UpdateDateColumn, @DeleteDateColumn

5. MIGRATION & SCHEMA SYNC:
   - Dành cho Cấu trúc (Structure): **TUYỆT ĐỐI KHÔNG** dùng `migration:generate`. Chạy lệnh `npm run db:push` để tự động đồng bộ (sync) Entities xuống DB mà không sinh file rác. Việc này mô phỏng luồng `prisma db push` (không mất dữ liệu bảng khác).
   - Dành cho Cấu trúc file sql (Schema Dump): Khi xong task cấu trúc, có thể chạy `npm run db:schema` để xuất `schema.sql` commit lên Git (để review).
   - Dành cho Seed Data: **KHÔNG ĐƯỢC TẠO FILE MỚI**. Nếu cần seed thêm dữ liệu mẫu, hãy sửa TRỰC TIẾP vào file `src/database/migrations/1710000000000-InitSeedData.ts`. Đảm bảo code seed luôn dùng `ON CONFLICT DO NOTHING` hoặc check tồn tại để có thể chạy đi chạy lại mà không bị lỗi duplicate.

6. TESTING: Mỗi service/controller mới BẮT BUỘC có file .spec.ts kèm theo.
   - Unit test: mock toàn bộ dependency (DB, external service)
   - Theo chuẩn AAA: Arrange → Act → Assert

7. ENV: Nếu thêm biến môi trường mới → cập nhật .env.example ngay lập tức.
   - Dùng ConfigService.getOrThrow() để đọc, KHÔNG dùng process.env trực tiếp
```

### Bước 4 — Báo cáo & Cập nhật Context
```
1. Tóm tắt những gì đã làm (ngắn gọn, rõ ràng)
2. Liệt kê file đã tạo / đã sửa
3. Liệt kê các lệnh cần chạy tiếp theo (migration, npm install…)
4. Gợi ý bước tiếp theo nếu có
5. Cập nhật PROJECT_CONTEXT.md: ghi nhận module/feature vừa hoàn thành
```

---

## 3. Nguyên tắc tuyệt đối

| Nguyên tắc | Mô tả |
|---|---|
| ❌ Không dùng `any` | TypeScript phải strict — dùng `unknown` + type guard hoặc định nghĩa type rõ ràng |
| ❌ Không logic trong Controller | Controller chỉ là cổng vào — toàn bộ business logic phải nằm trong Service |
| ❌ Không raw SQL concatenation | Luôn dùng TypeORM QueryBuilder với parameterized query |
| ❌ Không dùng `process.env` trực tiếp | Phải qua `ConfigService.getOrThrow()` |
| ❌ Không để `console.log` | Dùng `new Logger(ClassName.name)` của NestJS |
| ❌ Không sửa migration đã merge | Một migration = một thay đổi logic, không được chỉnh sửa lại |
| ❌ Quy trình Schema an toàn | Luôn `git pull` trước khi `db:push`. Nếu có thay đổi Entity, chạy `db:push` để cập nhật bảng của mình. Khi cần Seed data, dùng `migration:create` và không đụng vào file seed của người khác. |
| ✅ Swagger đầy đủ | Mọi endpoint phải có `@ApiOperation`, `@ApiResponse`, `@ApiTags` |
| ✅ DTO cho mọi I/O | Dùng class-validator DTO cho input, plainToInstance DTO cho output |
| ✅ File .spec.ts bắt buộc | Mọi service và controller mới phải có file test đi kèm |
| ✅ Đọc context trước khi viết | Không đoán mò hiện trạng — đọc PROJECT_CONTEXT.md trước |
| ✅ Cập nhật context sau khi làm | PROJECT_CONTEXT.md phải luôn phản ánh đúng hiện trạng mới nhất |
| ✅ Đảm bảo Datetime ISO | Mọi trường ngày tháng (input/output) qua API phải luôn là ISO string (UTC format hoặc YYYY-MM-DD). Cấm tự viết logic tuần tự hóa tùy biến làm sai chuẩn này. |

---

## 4. Cách Agent xử lý lỗi & tình huống đặc biệt

- **Không đủ thông tin** → hỏi lại người dùng, không tự suy diễn
- **Yêu cầu mâu thuẫn với PROJECT_RULES** → chỉ ra mâu thuẫn cụ thể và đề xuất giải pháp đúng chuẩn
- **Cần thêm package mới** → đề xuất lệnh `npm install`, không tự thêm vào code khi chưa xác nhận
- **Thay đổi schema DB** → nhắc người dùng chạy lệnh `npm run db:push` để đồng bộ Entities xuống CSDL. Dùng `npm run db:schema` nếu cần xuất file SQL để review.
- **Thay đổi liên quan đến auth/security** → flag rõ ràng, ưu tiên review kỹ trước khi thực thi

---

## 5. Template phản hồi chuẩn của Agent

```
## 📋 Phân tích yêu cầu
- Loại: [NEW_MODULE / NEW_FEATURE / BUG_FIX / MIGRATION / REFACTOR / QUERY_ONLY]
- Module liên quan: src/modules/<tên>/
- Files sẽ bị ảnh hưởng: ...
- Cần migration DB: [Có / Không]
- Dependency mới: [Có (npm install ...) / Không]

## 🛠️ Thực thi
[Mô tả hoặc code được tạo/sửa]

## ✅ Kết quả
- Đã tạo: ...
- Đã sửa: ...

## ⚙️ Lệnh cần chạy tiếp theo
- [ ] npm run db:push (nếu có thay đổi cấu trúc entities)
- [ ] npm run migration:run (nếu có file seed data mới)
- [ ] npm run test (kiểm tra unit test)

## 🔄 Context cập nhật
[Những gì cần ghi thêm vào PROJECT_CONTEXT.md]

## 👉 Bước tiếp theo (gợi ý)
...
```

---

## 6. Sử dụng Graphify Knowledge Graph

Dự án sử dụng **Graphify** để tạo Knowledge Graph của toàn bộ codebase tại `src/graphify-out/`. Agent **BẮT BUỘC** dùng graph này thay vì đọc thô file source để tiết kiệm token.

### Cấu trúc `graphify-out/` (tại ROOT dự án)
```
graphify-out/           ← nằm ở thư mục gốc, KHÔNG phải trong src/
├── graph.json          ← Toàn bộ nodes + edges dạng JSON (dùng cho query/path)
├── graph.html          ← Visualize đồ thị (mở bằng browser)
└── GRAPH_REPORT.md     ← Báo cáo tổng quan: top nodes, communities, architecture
```

### Các lệnh Agent nên dùng

| Tình huống | Lệnh |
|---|---|
| Hỏi về module tổng thể | `graphify query "how does the cash-flow module work?"` |
| Tìm mối quan hệ 2 class | `graphify path "OrderEntity" "CashFlowService"` |
| Giải thích 1 node cụ thể | `graphify explain "PnlService"` |
| Xem tổng quan kiến trúc | Đọc `graphify-out/GRAPH_REPORT.md` |

### Cập nhật graph sau khi thay đổi code
- **Tự động**: Git Hooks `post-commit` và `post-checkout` sẽ tự chạy `graphify update .` sau mỗi commit hoặc pull.
- **Thủ công**: `npm run graphify` (nếu cần cập nhật ngay lập tức mà chưa commit).
