# PROJECT CONTEXT

## Project Overview
**POD Ops Manager** is a robust NestJS REST API backend for managing a Kanban-style To-do task board, order tracking, and P&L (Profit & Loss) / Cash Flow management system.

## 🏗 Tech Stack
- **Framework**: NestJS 10
- **Language**: TypeScript (Strict mode)
- **Database**: PostgreSQL
- **ORM**: TypeORM
- **Authentication**: JWT & Passport.js (Access & Refresh Tokens)
- **API Documentation**: Swagger / OpenAPI
- **Validation**: `class-validator` & `class-transformer`
- **Security**: Helmet (XSS, headers), Throttler (DDOS, Rate Limiting), TypeORM (SQL Injection prevention)

## 📁 Modules Architecture
This project follows a modular, domain-driven design structure:
- **`auth`**: JWT Authentication and RBAC (Role-Based Access Control).
- **`users`**: User management & activity logging.
- **`tasks`**: Kanban board tasks and checklists.
- **`platforms`**: Management of Sales Platforms (Admin only).
- **`orders`**: Order tracking and associated financial details (P&L).
- **`accounts`**: Bank / Destination accounts management.
- **`cash-flow`**: Tracking of cash flows and hold reasons across orders.
- **`import-history`**: Logs for batch file uploads.

## 🔐 Roles & Permissions
The system uses a 3-level Role-Based Access Control (RBAC):
- **`Admin`**: Full access, manage Users, manage Platforms.
- **`Manager`**: General management.
- **`Employee`**: Handle standard tasks and orders.
All routes are protected by default and can be restricted using the `@Roles(UserRole.ADMIN)` decorator.

## Environments & Running
- Requires Node.js (v18+) and PostgreSQL.
- Setup involves copying `.env.example` to `.env` and configuring credentials.
- Migrations must be run via `npm run migration:run` before starting.
- Standard start commands: `npm run start:dev` (dev) / `npm run start:prod` (production).
- Swagger UI available at `http://localhost:<PORT>/v1/docs` (default PORT=3000 or 8080 depending on env).

## Automation & CI
- **GitLab CI**: Integrated with stages for build, test, review (Danger JS), and deploy.
- **Danger JS**: Automated MR reviews enforcing rules like MR size, PR description, class-validator usage, .spec file creation, and environment variable updates.
