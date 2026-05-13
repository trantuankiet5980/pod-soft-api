-- =============================================================
-- 1. NHÓM QUẢN TRỊ NGƯỜI DÙNG & HỆ THỐNG
-- =============================================================

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(100),
    role VARCHAR(20) CHECK (role IN ('Admin', 'Manager', 'Employee')),
    is_deleted BOOLEAN DEFAULT FALSE, -- Cột xóa mềm
    deleted_at TIMESTAMP, -- Lưu thời điểm xóa
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id), 
    action_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================================
-- 2. NHÓM QUẢN LÝ CÔNG VIỆC (KANBAN)
-- =============================================================

CREATE TABLE tasks (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(20) DEFAULT 'To-do' CHECK (status IN ('To-do', 'In Progress', 'Waiting', 'Done')),
    tag VARCHAR(20) CHECK (tag IN ('IT', 'Design', 'Fulfill')),
    priority VARCHAR(10) DEFAULT 'Medium',
    assignee_id INT REFERENCES users(id),
    created_by INT REFERENCES users(id),
    deadline TIMESTAMP,
    is_deleted BOOLEAN DEFAULT FALSE, -- Cột xóa mềm
    deleted_at TIMESTAMP, -- Lưu thời điểm xóa task
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE task_checklists (
    id SERIAL PRIMARY KEY,
    task_id INT REFERENCES tasks(id),
    content TEXT NOT NULL,
    is_done BOOLEAN DEFAULT FALSE,
    is_deleted BOOLEAN DEFAULT FALSE, -- Cột xóa mềm
    deleted_at TIMESTAMP
);

-- =============================================================
-- 3. NHÓM ĐƠN HÀNG & TÀI CHÍNH (P&L)
-- =============================================================

CREATE TABLE platforms (
    id SERIAL PRIMARY KEY,
    platform_name VARCHAR(50) UNIQUE NOT NULL,
    is_deleted BOOLEAN DEFAULT FALSE,
    deleted_at TIMESTAMP
);

CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    platform_id INT REFERENCES platforms(id),
    order_code VARCHAR(100) NOT NULL, 
    order_date DATE NOT NULL,
    customer_name VARCHAR(255),
    total_revenue DECIMAL(15, 2) DEFAULT 0,
    status VARCHAR(50) DEFAULT 'Processing',
    is_deleted BOOLEAN DEFAULT FALSE, -- Cột xóa mềm
    deleted_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_platform_order UNIQUE(platform_id, order_code)
);

CREATE TABLE order_finances (
    order_id INT PRIMARY KEY REFERENCES orders(id),
    base_cost DECIMAL(15, 2) DEFAULT 0,
    ads_cost DECIMAL(15, 2) DEFAULT 0,
    shipping_cost DECIMAL(15, 2) DEFAULT 0,
    other_cost DECIMAL(15, 2) DEFAULT 0,
    net_profit DECIMAL(15, 2) DEFAULT 0
);

-- =============================================================
-- 4. NHÓM DÒNG TIỀN (CASH FLOW) & ĐỐI SOÁT
-- =============================================================

CREATE TABLE accounts (
    id SERIAL PRIMARY KEY,
    account_name VARCHAR(100),
    account_type VARCHAR(50),
    is_deleted BOOLEAN DEFAULT FALSE,
    deleted_at TIMESTAMP
);

CREATE TABLE cash_flow_status (
    id SERIAL PRIMARY KEY,
    order_id INT REFERENCES orders(id),
    platform_id INT REFERENCES platforms(id),
    destination_account_id INT REFERENCES accounts(id),
    amount_expected DECIMAL(15, 2),
    current_status VARCHAR(50), 
    hold_reason TEXT,
    expected_payout_date DATE,
    is_deleted BOOLEAN DEFAULT FALSE, -- Cột xóa mềm
    deleted_at TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE import_history (
    id SERIAL PRIMARY KEY,
    file_name VARCHAR(255),
    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    uploaded_by INT REFERENCES users(id),
    status VARCHAR(20),
    is_deleted BOOLEAN DEFAULT FALSE,
    deleted_at TIMESTAMP
);

-- =============================================================
-- 5. TỐI ƯU HÓA & CHỈ MỤC
-- =============================================================

-- Nhóm Nhân sự & Task
CREATE INDEX idx_tasks_kanban ON tasks(assignee_id, status) WHERE is_deleted = false;

-- Nhóm Đơn hàng (Dùng cho Master Table & Dashboard)
CREATE INDEX idx_orders_main_filter ON orders(platform_id, status, order_date) WHERE is_deleted = false;
CREATE INDEX idx_orders_search_code ON orders(order_code) WHERE is_deleted = false;

-- Nhóm Tài chính (Dùng cho Cash Flow Status)
CREATE INDEX idx_cash_flow_current_status ON cash_flow_status(current_status, platform_id) WHERE is_deleted = false;
CREATE INDEX idx_cash_flow_destination ON cash_flow_status(destination_account_id) WHERE is_deleted = false;

-- Nhóm Logs (Lọc theo user để xem Activity Log)
CREATE INDEX idx_activity_logs_user ON activity_logs(user_id, created_at);