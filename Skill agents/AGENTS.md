# AGENTS.md — NestJS Backend Project Constitution

> This file is read by AI coding agents (Claude Code, Antigravity, Copilot, Cursor, etc.)
> on every session. It defines architecture, conventions, and constraints for this project.

---

## 🏗️ Tech Stack

| Layer        | Technology                          |
|--------------|-------------------------------------|
| Framework    | NestJS (latest)                     |
| Language     | TypeScript (strict mode)            |
| API Style    | REST (OpenAPI / Swagger)            |
| Database     | PostgreSQL                          |
| ORM          | TypeORM **or** Prisma (see `/docs`) |
| Auth         | JWT + Passport.js                   |
| Validation   | class-validator + class-transformer |
| Testing      | Jest + Supertest                    |
| Docs         | Swagger (@nestjs/swagger)           |

---

## 📁 Project Structure

```
src/
├── modules/           # Feature modules (one folder per domain)
│   └── [feature]/
│       ├── dto/           # Request/Response DTOs
│       ├── entities/      # TypeORM entities OR Prisma types
│       ├── [feature].controller.ts
│       ├── [feature].service.ts
│       ├── [feature].module.ts
│       └── [feature].repository.ts   # optional repo layer
├── common/
│   ├── decorators/    # Custom decorators
│   ├── filters/       # Exception filters
│   ├── guards/        # Auth guards
│   ├── interceptors/  # Response interceptors
│   ├── pipes/         # Validation pipes
│   └── utils/         # Helper functions
├── config/            # ConfigModule setup
├── database/
│   └── migrations/    # DB migrations
└── main.ts
```

---

## 🤖 Agent Instructions

### Before Writing Any Code
1. Read relevant skill files in `.cursor/rules/` or `docs/skills/`
2. Check existing patterns in `src/modules/` before creating new ones
3. Follow the architecture — **never skip layers**
4. If a task is ambiguous, ask before proceeding

### Non-Negotiable Rules
- `any` type is **forbidden** — use `unknown` + type guards or define proper types
- All DTOs must use `class-validator` decorators
- All endpoints must have `@ApiOperation`, `@ApiResponse` Swagger decorators
- All public routes must be explicitly marked `@Public()`
- No business logic in controllers — only in services
- No raw SQL unless in a dedicated repository method with a comment explaining why
- Migrations must be generated via CLI, **never** manual edits to migration files

### Naming Conventions
- Files: `kebab-case.type.ts` (e.g. `create-user.dto.ts`)
- Classes: `PascalCase`
- Variables/functions: `camelCase`
- Constants: `UPPER_SNAKE_CASE`
- Database tables: `snake_case` (plural)
- Database columns: `snake_case`

---

## 📋 Skill Files

| File                              | When to read                                 |
|-----------------------------------|----------------------------------------------|
| `.cursor/rules/nestjs.mdc`        | Any NestJS module, service, controller work  |
| `.cursor/rules/rest-api.mdc`      | Creating/modifying endpoints or DTOs         |
| `.cursor/rules/database.mdc`      | Entity/schema changes, migrations, queries   |
| `.cursor/rules/auth.mdc`          | Auth guards, JWT, protected routes           |
| `.cursor/rules/testing.mdc`       | Writing unit or e2e tests                    |

---

## ⚠️ Common Mistakes to Avoid

- Returning entities directly from controllers (use DTOs/response classes)
- Forgetting `@IsOptional()` on partial update DTOs
- Using `delete` on objects instead of Reflect.deleteProperty
- Forgetting to handle `Promise` rejections
- Creating circular module dependencies
- Storing secrets in code (use `ConfigService`)
