# PROJECT CONTEXT

## Project Overview
**POD Ops Manager** is a robust NestJS REST API backend for managing a Kanban-style To-do task board, order tracking, and P&L (Profit & Loss) / Cash Flow management system.

## 🏗 Tech Stack
- **Framework**: NestJS 10
- **Language**: TypeScript (Strict mode, upgraded to TS v6.0.3)
- **Database**: PostgreSQL
- **ORM**: TypeORM (with `strictPropertyInitialization` compiler setting configured for entity standards)
- **Authentication**: JWT & Passport.js (Access & Refresh Tokens)
- **API Documentation**: Swagger / OpenAPI
- **Validation**: `class-validator` & `class-transformer`
- **Security**: Helmet (XSS, headers), Throttler (DDOS, Rate Limiting), TypeORM (SQL Injection prevention)

## 📁 Modules Architecture
This project follows a modular, domain-driven design structure:
- **`auth`**: JWT Authentication and RBAC (Role-Based Access Control).
- **`users`**: User management & activity logging.
- **`tasks`**: Kanban board tasks and checklists.
- **`platforms`**: Management of Sales Platforms (Admin only) with Swagger-documented CRUD.
- **`orders`**: Order tracking and associated financial details (P&L).
- **`accounts`**: Bank / Destination accounts management.
- **`assets`**: Physical asset and resource management, including depreciation tracking and assignment history.
- **`cash-flow`**: Multi-dimensional cash flow tracking, ledger records, holding reason management, and automated daily cash summarization services.
- **`pnl`**: Core Profit & Loss aggregation engine computing net profits, dynamic product costs, gate transactions, currency exchange, and sales platform fee metrics.
- **`ad-spends`**: Track and record daily ad spends across multiple channels and campaigns, feeding directly into the P&L engine.
- **`suppliers`**: Vendor registry and supplier cost management for specific base product SKUs.
- **`supplier-import`**: CSV/Excel parsing pipelines for batch importing base production/shipping cost catalogs.
- **`integrations`**: Platform connector module containing custom normalizers and services for syncing external shop orders (specifically Shopify & Teeinblue).
- **`sync`**: Event-driven and scheduled order synchronization with integrations, webhooks reception (Shopify/Teeinblue), and manual sync controller triggers.
- **`import-history`**: Logs for batch file uploads.
- **`cron-jobs`**: Database-driven Unified Scheduler executing dynamic cron tasks, with Pessimistic Locking (SKIP LOCKED) to prevent race conditions in horizontal scaling, dynamic execution mapping, retry backoff, and execution limits.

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

## 🚀 Recent Achievements & Completed Features
We have successfully implemented and finalized the core business logic, automated jobs, and DevOps guardrails:
1. **Financial & P&L Engine**: Created the dynamic P&L calculator aggregating ad-spends, supplier costs, transaction fees, and exchange rates.
2. **Third-Party E-Commerce Sync**: Built automated cron jobs and webhooks to synchronize order details from Shopify and Teeinblue platforms, normalizing data structures.
3. **Automated Cash Flow Dashboarding**: Programmed daily cron schedules to calculate daily cash summaries, ledger tracking, and transactional insights.
4. **CI/CD Review Automation (Danger JS)**: Consolidated pipeline checks into a strict Danger JS setup, providing immediate feedback in GitLab Merge Requests.
5. **Technical Refactoring**: Upgraded TypeScript compiler to version 6.0.3 and standardized Entity initialization settings.
6. **Database-Driven Unified Scheduler**: Replaced static, file-based cron schedules with a dynamic `cron_works` database queue, running through a single 5-minute orchestrator. Built with enterprise-grade PostgreSQL concurrency protection (`FOR UPDATE SKIP LOCKED`), dynamic error tracing, custom retry backoff (`retry_count * 5` minutes), and execution limits (`max_runs`).
