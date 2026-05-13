# 📦 NestJS AI Agent Rules

Bộ file hướng dẫn AI coding agents (Antigravity, Claude Code, Cursor, Copilot...)
làm việc đúng với dự án NestJS + REST API + PostgreSQL của bạn.

---

## 📁 Cấu trúc

```
nestjs-ai-rules/
├── AGENTS.md                      ← Project constitution (bắt buộc đọc trước)
└── .cursor/rules/
    ├── planning.mdc               ← Protocol lập kế hoạch trước khi code
    ├── nestjs.mdc                 ← Quy tắc NestJS (module, service, controller)
    ├── rest-api.mdc               ← Quy tắc REST API + Swagger
    ├── database.mdc               ← TypeORM / Prisma + PostgreSQL + Migration
    ├── auth.mdc                   ← JWT + Guards + RBAC
    └── testing.mdc                ← Jest unit test + Supertest e2e
```

---

## 🚀 Cách cài vào dự án

### Bước 1 — Copy vào root dự án

```bash
# Copy AGENTS.md vào root
cp AGENTS.md /your-project/AGENTS.md

# Copy thư mục .cursor/rules
cp -r .cursor /your-project/.cursor
```

### Bước 2 — Cập nhật AGENTS.md

Mở `AGENTS.md` và chỉnh:
- **ORM**: ghi rõ bạn dùng TypeORM hay Prisma
- **Tech Stack**: bổ sung thêm Redis, Bull queue, S3... nếu có
- **Project Structure**: điều chỉnh nếu cấu trúc thư mục khác

### Bước 3 — Commit vào git

```bash
git add AGENTS.md .cursor/
git commit -m "chore: add AI agent rules for NestJS project"
```

---

## 🤖 Cách AI đọc các file này

| Tool         | File được đọc                        |
|--------------|--------------------------------------|
| **Antigravity**  | `AGENTS.md` + `.cursor/rules/*.mdc`  |
| **Claude Code**  | `CLAUDE.md` (rename `AGENTS.md`)     |
| **Cursor**       | `.cursor/rules/*.mdc`                |
| **GitHub Copilot** | `.github/copilot-instructions.md`  |
| **Windsurf**     | `.windsurfrules`                     |

> Nếu bạn dùng **Claude Code**, đổi tên `AGENTS.md` → `CLAUDE.md`

---

## ✏️ Tuỳ chỉnh theo dự án

### Thêm ORM cụ thể

Trong `database.mdc`, xoá phần ORM bạn không dùng để AI không bị nhầm lẫn.

### Thêm module đặc thù

Ví dụ project có upload file S3, thêm file `.cursor/rules/storage.mdc` với rules riêng.

### Điều chỉnh strictness

Trong `planning.mdc` → Step 7, thêm hoặc bỏ checklist items tuỳ team.

---

## 📝 Ghi chú

- `planning.mdc` có `alwaysApply: true` — AI sẽ đọc với **mọi task**
- Các file còn lại có `globs` — tự động active khi AI làm việc với file liên quan
- Commit bộ file này vào git để toàn team dùng chung
