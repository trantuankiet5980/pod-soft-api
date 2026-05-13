# POD Ops Manager

A robust NestJS REST API backend for managing a Kanban-style To-do task board, order tracking, and P&L (Profit & Loss) / Cash Flow management system. 

## 🏗 Tech Stack

- **Framework**: NestJS 10
- **Language**: TypeScript (Strict mode)
- **Database**: PostgreSQL
- **ORM**: TypeORM
- **Authentication**: JWT & Passport.js (Access & Refresh Tokens)
- **API Documentation**: Swagger / OpenAPI
- **Validation**: `class-validator` & `class-transformer`

## 📁 Modules

This project follows a modular, domain-driven design structure:
- **`auth`**: JWT Authentication and RBAC (Role-Based Access Control).
- **`users`**: User management & activity logging.
- **`tasks`**: Kanban board tasks and checklists.
- **`platforms`**: Management of Sales Platforms (Admin only).
- **`orders`**: Order tracking and associated financial details (P&L).
- **`accounts`**: Bank / Destination accounts management.
- **`cash-flow`**: Tracking of cash flows and hold reasons across orders.
- **`import-history`**: Logs for batch file uploads.

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- PostgreSQL database (running locally or remotely)

### Installation

1. Install dependencies:
```bash
npm install
```

2. Environment configuration:
Copy the example environment file and fill in your details (especially `DATABASE_URL`, `JWT_SECRET`, and `JWT_REFRESH_SECRET`):
```bash
cp .env.example .env
```

3. Database Setup:
Thư mục `src/database/migrations` đã chứa sẵn các file migration để khởi tạo cấu trúc các bảng. Chạy lệnh sau để migrate schema vào database:
```bash
npm run migration:run
```

### Running the App

```bash
# development
npm run start

# watch mode
npm run start:dev

# production mode
npm run start:prod
```

## 📖 API Documentation (Swagger)

Once the application is running, the Swagger UI documentation is available at:
👉 **`http://localhost:3000/v1/docs`**

Tất cả các route đều được bảo mật JWT mặc định (ngoại trừ route login/refresh). Hãy sử dụng JWT Access Token ở nút **Authorize** trong Swagger UI để test các endpoint.

## 🔐 Roles & Permissions
Hệ thống phân quyền theo 3 cấp độ:
- `Admin`: Full access, quản trị Users, quản lý Platforms.
- `Manager`: Quản lý chung.
- `Employee`: Xử lý task và đơn hàng thông thường.
Mọi route đều có thể giới hạn role thông qua decorator `@Roles(UserRole.ADMIN)` tại Controller.
