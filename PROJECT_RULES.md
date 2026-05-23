# PROJECT RULES

This document contains all coding standards, rules, and security guidelines for the POD Ops Manager backend project.

## 1. Security Rules (CRITICAL)

### 1.1. XSS (Cross-Site Scripting) Prevention
- **Helmet**: The application MUST use `helmet()` in `main.ts` to automatically set secure HTTP headers (XSS Filter, HSTS, no-sniff, etc.).
- **Data Sanitization**: Never trust user input. All input MUST be validated using `class-validator` DTOs.
- **Response**: Never return raw HTML or unsanitized strings directly to clients.

### 1.2. SQL Injection Prevention
- **ORM Exclusivity**: ALWAYS use TypeORM Repository methods or `QueryBuilder` with parameterized queries.
- **No Raw SQL Concatenation**: NEVER concatenate strings to form SQL queries.
  *Bad:* `.query("SELECT * FROM users WHERE id = " + userId)`
  *Good:* `.createQueryBuilder("user").where("user.id = :id", { id: userId })`

### 1.3. DDOS & Rate Limiting
- **Throttler**: The application uses `@nestjs/throttler` globally to prevent brute-force and DDOS attacks (e.g., 100 requests per minute).
- **Pagination**: All list endpoints MUST implement pagination with a reasonable maximum `limit` (e.g., max 100). Never return an entire table's contents.

### 1.4. Authentication & Authorization
- **JWT TTL**: Access tokens live for 15 minutes, refresh tokens for 7 days.
- **Passwords**: Always hash with bcrypt (minimum 12 rounds) in a service hook before saving.
- **Global Guard**: `JwtAuthGuard` is globally applied. Use `@Public()` decorator to bypass auth.
- **Secrets**: Use `ConfigService.getOrThrow()` for secrets. NEVER use `process.env` directly in application logic. NEVER commit `.env`.

---

## 2. NestJS Architecture & Conventions

### 2.1. Modular Design
- Use **modular architecture** — one NestJS module per domain/feature.
- Follow **Dependency Injection** strictly; never instantiate services manually.
- Keep controllers **thin**: validate input, call service, return response.
- Keep services **focused**: one service = one domain's business logic.

### 2.2. Controllers & REST API
- Return typed DTOs, never raw entities. Use `plainToInstance`.
- URL Naming: Use **plural nouns** (`/users`), **kebab-case**, and never use verbs.
- HTTP Methods: GET (list/one), POST (create), PUT (full update), PATCH (partial update), DELETE (remove).
- Versioning: Use URI versioning (e.g., `/v1/users`).
- Swagger: Every endpoint MUST have `@ApiOperation()`, `@ApiResponse()`, and `@ApiTags()`. DTO properties MUST use `@ApiProperty()`.
- **Datetime Serialization**: All API input and output datetime fields MUST always be standardized to ISO 8601 strings (UTC format `YYYY-MM-DDTHH:mm:ss.sssZ` or `YYYY-MM-DD` for daily date metrics). Input DTOs MUST enforce this via `@IsDateString()` or `@Type(() => Date) @IsDate()`. Output DTOs/Entities MUST guarantee that JS `Date` objects are serialized into standard ISO strings, preventing custom formats that bypass standard serialization.

### 2.3. Services
- Throw NestJS built-in exceptions (`NotFoundException`, `BadRequestException`, etc.). Never throw raw `Error`.
- For single item retrieval, use a `findOneOrFail` pattern that throws `NotFoundException` if the item is missing.

---

## 3. Database Rules (TypeORM & PostgreSQL)

### 3.1. Entity Design
- Explicitly name tables using snake_case plural (`@Entity('users')`).
- Explicitly name columns using snake_case (`@Column({ name: 'first_name' })`).
- Always use `uuid` or standard `id` auto-increment.
- Soft Deletes: Use `@DeleteDateColumn({ name: 'deleted_at' })` and `@Column({ name: 'is_deleted', default: false })`.
- Metadata: Always include `@CreateDateColumn` and `@UpdateDateColumn`.

### 3.2. Migrations
- **Never write migrations manually**. Use the CLI: `npm run migration:generate -- src/database/migrations/Name`.
- Run migrations with `npm run migration:run`.
- **One migration = one logical change**. Never modify an already-merged migration.

### 3.3. Performance
- Add `@Index` for columns frequently used in WHERE, JOIN, or ORDER BY clauses.
- Avoid `SELECT *` on large tables if only specific fields are needed.

---

## 4. Testing Rules (Jest + Supertest)

- **Locations**: Unit tests (`.spec.ts`) sit next to source files. E2E tests (`.e2e-spec.ts`) sit in the `test/` folder.
- **AAA Pattern**: Follow Arrange, Act, Assert pattern in all tests.
- **Mocking**: Mock all external dependencies (DB, HTTP, Services) in unit tests. Use Factory functions for test data (no hardcoding).
- **Coverage**: Maintain adequate coverage (aim for 70%+ branches, 80%+ lines). Test happy paths, edge cases, and error cases.

---

## 5. General Best Practices
- `any` type is **forbidden** — use `unknown` + type guards or define proper types.
- Never leave `console.log` in production code. Use NestJS `Logger`.
- Update `package-lock.json` when modifying `package.json`.
- When adding new env variables, always document them in `.env.example`.
