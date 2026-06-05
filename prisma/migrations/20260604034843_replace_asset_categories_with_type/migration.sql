CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- CreateEnum
CREATE TYPE "asset_assignments_status_enum" AS ENUM ('AVAILABLE', 'IN_USE', 'MAINTENANCE', 'BROKEN', 'DISPOSED');

-- CreateEnum
CREATE TYPE "asset_histories_action_enum" AS ENUM ('ASSIGNED', 'REVOKED', 'MAINTENANCE_STARTED', 'MAINTENANCE_ENDED', 'DISPOSED', 'CREATED', 'UPDATED');

-- CreateEnum
CREATE TYPE "AssetType" AS ENUM ('HARDWARE', 'SOFTWARE');

-- CreateTable
CREATE TABLE "accounts" (
    "id" SERIAL NOT NULL,
    "account_name" VARCHAR(100),
    "account_type" VARCHAR(50),
    "currency" VARCHAR(10) NOT NULL DEFAULT 'USD',
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_5a7a02c20412299d198e097a8fe" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activity_logs" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "action_text" TEXT,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_f25287b6140c5ba18d38776a796" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ad_spends" (
    "id" SERIAL NOT NULL,
    "spend_date" DATE NOT NULL,
    "channel" VARCHAR(100) NOT NULL,
    "platform" VARCHAR(100),
    "store" VARCHAR(100),
    "campaign_id" VARCHAR(255),
    "amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "currency" VARCHAR(10) NOT NULL DEFAULT 'USD',
    "note" TEXT,
    "source" VARCHAR(50) NOT NULL DEFAULT 'manual',
    "raw_source" JSONB,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_0a6e7f6db9718fa03b49537ff7f" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asset_assignments" (
    "id" SERIAL NOT NULL,
    "asset_id" INTEGER NOT NULL,
    "user_id" INTEGER,
    "department_id" INTEGER,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "status" "asset_assignments_status_enum" NOT NULL DEFAULT 'IN_USE',
    "notes" TEXT,
    "assigned_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "returned_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_20629cd9ab403e64604ce5e36b3" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asset_histories" (
    "id" SERIAL NOT NULL,
    "asset_id" INTEGER NOT NULL,
    "action" "asset_histories_action_enum" NOT NULL,
    "user_id" INTEGER,
    "performed_by" INTEGER,
    "notes" TEXT,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_e704e6069e3df3d31959f5aa5b0" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assets" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "type" "AssetType" NOT NULL DEFAULT 'HARDWARE',
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "in_use_quantity" INTEGER NOT NULL DEFAULT 0,
    "damaged_quantity" INTEGER NOT NULL DEFAULT 0,
    "repairing_quantity" INTEGER NOT NULL DEFAULT 0,
    "disposed_quantity" INTEGER NOT NULL DEFAULT 0,
    "purchase_date" DATE,
    "purchase_price" DECIMAL(12,2),
    "supplier_id" INTEGER,
    "warranty_expiry_date" DATE,
    "useful_life_months" INTEGER,
    "salvage_value" DECIMAL(12,2),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_da96729a8b113377cfb6a62439c" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cash_flow_transactions" (
    "id" SERIAL NOT NULL,
    "txn_code" VARCHAR(50) NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "destination_account_id" INTEGER,
    "amount" DECIMAL(15,2) NOT NULL,
    "customer_paid_amount" DECIMAL(15,2),
    "current_status" VARCHAR(50) NOT NULL DEFAULT 'in_transit',
    "hold_type" VARCHAR(50),
    "hold_reason" TEXT,
    "eta" TIMESTAMP(6),
    "released_at" TIMESTAMP(6),
    "arrived_at" TIMESTAMP(6),
    "notes" TEXT,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_7512c273cffc921f1ca5a3b4c72" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "company_overheads" (
    "id" SERIAL NOT NULL,
    "overhead_date" DATE NOT NULL,
    "platform" VARCHAR(100),
    "amount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "currency" VARCHAR(10) NOT NULL DEFAULT 'USD',
    "note" TEXT,
    "source" VARCHAR(50) NOT NULL DEFAULT 'manual',
    "raw_source" JSONB,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_47334fce0b5b0f44dcee0674b6b" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cron_works" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "cron_expression" VARCHAR(100) NOT NULL,
    "status" VARCHAR(50) NOT NULL DEFAULT 'idle',
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "max_retries" INTEGER NOT NULL DEFAULT 5,
    "run_count" INTEGER NOT NULL DEFAULT 0,
    "max_runs" INTEGER,
    "last_run_at" TIMESTAMPTZ(6),
    "next_run_at" TIMESTAMPTZ(6),
    "last_error_message" TEXT,
    "last_error_stack" TEXT,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_7d67b5f7dccb9b5fa73d5d277ce" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_cash_summary" (
    "id" SERIAL NOT NULL,
    "summary_date" DATE NOT NULL,
    "total_cash_in" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "total_cash_out" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "available_balance" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "on_hold_balance" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "pending_payout" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "forecasted_payout" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_b4d93c48477518ea9ed24429944" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "departments" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_839517a681a86bb84cbcc6a1e9d" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "group_roles" (
    "group_id" INTEGER NOT NULL,
    "role_id" INTEGER NOT NULL,
    "assigned_by_id" INTEGER,
    "assigned_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_31cb33278c5d3f7aed58766840a" PRIMARY KEY ("group_id","role_id")
);

-- CreateTable
CREATE TABLE "groups" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_659d1483316afb28afd3a90646e" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_history" (
    "id" SERIAL NOT NULL,
    "file_name" VARCHAR(255),
    "upload_date" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uploaded_by" INTEGER,
    "status" VARCHAR(20),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),
    "supplier_code" VARCHAR(100),
    "imported_rows" INTEGER NOT NULL DEFAULT 0,
    "error_count" INTEGER NOT NULL DEFAULT 0,
    "error_details" JSONB,

    CONSTRAINT "PK_18a2e880c124ce5283b6ca6fc98" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nav_items" (
    "id" SERIAL NOT NULL,
    "key" VARCHAR NOT NULL,
    "label" VARCHAR NOT NULL,
    "href" VARCHAR NOT NULL,
    "icon" VARCHAR NOT NULL,
    "view" VARCHAR(20) NOT NULL,
    "subItems" JSONB,
    "position" INTEGER NOT NULL DEFAULT 0,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_53ae61095dbd44d41775cccd2c3" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_finances" (
    "order_id" INTEGER NOT NULL,
    "base_cost" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "ads_cost" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "shipping_cost" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "other_cost" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "net_profit" DECIMAL(15,2) NOT NULL DEFAULT 0,

    CONSTRAINT "PK_9341e96cb9822752c74d417e206" PRIMARY KEY ("order_id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "shopify_line_item_id" VARCHAR(100),
    "teeinblue_line_item_id" VARCHAR(100),
    "campaign_id" VARCHAR(100),
    "customization_id" VARCHAR(100),
    "title" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "price" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "shopify_sku" VARCHAR(255),
    "teeinblue_sku" VARCHAR(255),
    "platform_sku" VARCHAR(255),
    "supplier_sku" VARCHAR(255),
    "variant_id" VARCHAR(100),
    "color" VARCHAR(100),
    "size" VARCHAR(100),
    "design_url" TEXT,
    "thumbnail_url" TEXT,
    "discount_allocated" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "refund_allocated" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "raw_shopify" JSONB,
    "raw_teeinblue" JSONB,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "platform_line_item_id" VARCHAR(100),
    "product_image_url" TEXT,
    "raw_platform" JSONB,

    CONSTRAINT "PK_005269d8574e6fac0493715c308" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" SERIAL NOT NULL,
    "platform_id" INTEGER,
    "order_code" VARCHAR(100) NOT NULL,
    "order_date" DATE NOT NULL,
    "customer_name" VARCHAR(255),
    "total_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "status" VARCHAR(50) NOT NULL DEFAULT 'Processing',
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "shopify_order_id" VARCHAR(100),
    "teeinblue_order_id" VARCHAR(100),
    "order_name" VARCHAR(100),
    "financial_status" VARCHAR(50),
    "fulfillment_status" VARCHAR(50),
    "currency" VARCHAR(10),
    "subtotal_price" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "total_price" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "shipping_price" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "discount_total" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "refund_total" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "tax_total" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "shopify_updated_at" TIMESTAMP(6),
    "teeinblue_updated_at" TIMESTAMP(6),
    "last_shopify_sync_at" TIMESTAMP(6),
    "last_teeinblue_sync_at" TIMESTAMP(6),
    "raw_shopify" JSONB,
    "raw_teeinblue" JSONB,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "platform_code" VARCHAR(50),
    "platform_order_id" VARCHAR(100),
    "platform_order_name" VARCHAR(100),
    "shipping_address" TEXT,
    "platform_updated_at" TIMESTAMP(6),
    "last_platform_sync_at" TIMESTAMP(6),
    "raw_platform" JSONB,

    CONSTRAINT "PK_710e2d4957aa5878dfe94e4ac2f" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" SERIAL NOT NULL,
    "site" INTEGER NOT NULL,
    "module" INTEGER NOT NULL,
    "feature" INTEGER NOT NULL,
    "action" INTEGER NOT NULL,
    "description" VARCHAR(255) NOT NULL,

    CONSTRAINT "PK_920331560282b8bd21bb02290df" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platforms" (
    "id" SERIAL NOT NULL,
    "platform_name" VARCHAR(50) NOT NULL,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_3b879853678f7368d46e52b81c6" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pnl_items" (
    "id" SERIAL NOT NULL,
    "order_item_id" INTEGER NOT NULL,
    "supplier_cost_id" INTEGER,
    "revenue" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "shipping_revenue" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "discount_allocated" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "refund_allocated" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "product_cost" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "shipping_cost" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "payment_fee" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "ad_cost" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "app_fee" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "profit" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "missing_cost" BOOLEAN NOT NULL DEFAULT false,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_19890987cd2fff486d75a86174e" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "printing_house_contacts" (
    "id" SERIAL NOT NULL,
    "printing_house_id" INTEGER NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "label" VARCHAR(100),
    "value" VARCHAR(255) NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_584e28bf561bdf8d2697aa2d897" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "printing_house_documents" (
    "id" SERIAL NOT NULL,
    "printing_house_id" INTEGER NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "url" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_cc298b3b73f26aa672eaf33f122" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "printing_house_persons" (
    "id" SERIAL NOT NULL,
    "printing_house_id" INTEGER NOT NULL,
    "full_name" VARCHAR(255) NOT NULL,
    "role_title" VARCHAR(255),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_5c965a62b2c0fbbb48d775910c1" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "printing_house_ratings" (
    "id" SERIAL NOT NULL,
    "printing_house_id" INTEGER NOT NULL,
    "rated_by_id" INTEGER NOT NULL,
    "rated_at" TIMESTAMP(6) NOT NULL,
    "job_reference" VARCHAR(255),
    "score_quality" INTEGER NOT NULL,
    "score_delivery" INTEGER NOT NULL,
    "score_communication" INTEGER NOT NULL,
    "score_problem_handling" INTEGER NOT NULL,
    "score_average" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "notes" TEXT,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_446de4c0301db7b2ce3e8c2aacb" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "printing_houses" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "company_name" VARCHAR(255) NOT NULL,
    "tax_code" VARCHAR(100),
    "address" TEXT,
    "operational_status" VARCHAR(50) NOT NULL DEFAULT 'active',
    "priority_level" VARCHAR(50) NOT NULL DEFAULT 'normal',
    "verification_status" VARCHAR(50) NOT NULL DEFAULT 'unverified',
    "pricing_level" VARCHAR(50) NOT NULL DEFAULT 'standard',
    "payment_terms_notes" TEXT,
    "internal_review_notes" TEXT,
    "updated_by_id" INTEGER,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_3d580f4f0fdad532d0932bf0a6b" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "role_id" INTEGER NOT NULL,
    "permission_id" INTEGER NOT NULL,

    CONSTRAINT "PK_25d24010f53bb80b78e412c9656" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "type" VARCHAR(20) NOT NULL DEFAULT 'staff',
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_c1433d71a4838793a49dcad46ab" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "sid" VARCHAR NOT NULL,
    "sess" JSON NOT NULL,
    "expire" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
);

-- CreateTable
CREATE TABLE "supplier_sku_costs" (
    "id" SERIAL NOT NULL,
    "source_key" VARCHAR(500) NOT NULL,
    "version_key" VARCHAR(540) NOT NULL,
    "supplier_sku" VARCHAR(255) NOT NULL,
    "supplier_name" VARCHAR(100) NOT NULL,
    "product_type" VARCHAR(255),
    "color" VARCHAR(100),
    "size" VARCHAR(100),
    "base_cost" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "shipping_cost" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "additional_shipping_cost" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "currency" VARCHAR(10) NOT NULL DEFAULT 'USD',
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "raw_source" JSONB,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_17b019a187a045daf2591777a7e" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_requests" (
    "id" SERIAL NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "shopify_order_id" VARCHAR(100),
    "teeinblue_order_id" VARCHAR(100),
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "next_run_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_error" TEXT,
    "payload" JSONB,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_c40859dadb64f11fc4f0f4f58fa" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sync_states" (
    "key" VARCHAR(100) NOT NULL,
    "last_synced_at" TIMESTAMP(6),
    "last_cursor" TEXT,
    "last_error" TEXT,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_5412425a09893649b7cc447fd5e" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "system_logs" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "module" VARCHAR(100) NOT NULL,
    "feature" VARCHAR(100) NOT NULL,
    "action" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_56861c4b9d16aa90259f4ce0a2c" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_assignees" (
    "task_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,

    CONSTRAINT "PK_7ae8012667c1cc4ca8266002afc" PRIMARY KEY ("task_id","user_id")
);

-- CreateTable
CREATE TABLE "task_checklists" (
    "id" SERIAL NOT NULL,
    "task_id" INTEGER,
    "content" TEXT NOT NULL,
    "is_done" BOOLEAN NOT NULL DEFAULT false,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_30ed5137470ab484e7f700d4ae3" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" SERIAL NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "status" VARCHAR(20) NOT NULL DEFAULT 'To-do',
    "tag" VARCHAR(20),
    "priority" VARCHAR(10) NOT NULL DEFAULT 'Medium',
    "created_by" INTEGER,
    "deadline" TIMESTAMP(6),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_8d12ff38fcc62aaba2cab748772" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_groups" (
    "group_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,

    CONSTRAINT "PK_c95039f66f5d7a452fc53945bfe" PRIMARY KEY ("group_id","user_id")
);

-- CreateTable
CREATE TABLE "user_layout_configs" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "user_id" INTEGER NOT NULL,
    "screen_key" VARCHAR(80) NOT NULL,
    "scope_key" VARCHAR(80) NOT NULL DEFAULT 'default',
    "layout" JSONB NOT NULL DEFAULT '[]',
    "meta" JSONB,
    "version" INTEGER NOT NULL DEFAULT 1,
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_850424cd172d8c587aded77e724" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_layout_history" (
    "id" UUID NOT NULL DEFAULT uuid_generate_v4(),
    "user_id" INTEGER NOT NULL,
    "screen_key" VARCHAR(80) NOT NULL,
    "scope_key" VARCHAR(80) NOT NULL DEFAULT 'default',
    "layout_snapshot" JSONB NOT NULL,
    "changed_by" VARCHAR(50) NOT NULL DEFAULT 'user',
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_d6358f3d50b3b9da5417e20e2d9" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_nav_preferences" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "nav_order" JSONB NOT NULL DEFAULT '{"manager": [], "employee": []}',
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "PK_09d0cb9468e404e861cc3fc4aac" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "user_id" INTEGER NOT NULL,
    "role_id" INTEGER NOT NULL,
    "assigned_by_id" INTEGER,
    "assigned_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PK_23ed6f04fe43066df08379fd034" PRIMARY KEY ("user_id","role_id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "username" VARCHAR(50) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" VARCHAR(100),
    "is_deleted" BOOLEAN NOT NULL DEFAULT false,
    "deleted_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "email" VARCHAR(100),
    "avatar_url" TEXT,
    "is_super_admin" BOOLEAN NOT NULL DEFAULT false,
    "bank_name" VARCHAR(100),
    "bank_account_number" VARCHAR(50),
    "bank_account_name" VARCHAR(100),
    "date_of_birth" DATE,
    "address" VARCHAR(255),
    "citizen_id" VARCHAR(20) NOT NULL DEFAULT '',
    "department" VARCHAR(100),
    "department_id" INTEGER,
    "position" VARCHAR(100) NOT NULL DEFAULT '',
    "supervisor_id" INTEGER,

    CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_activity_logs_user" ON "activity_logs"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "idx_ad_spends_channel" ON "ad_spends"("channel");

-- CreateIndex
CREATE INDEX "idx_ad_spends_platform" ON "ad_spends"("platform");

-- CreateIndex
CREATE INDEX "idx_ad_spends_spend_date" ON "ad_spends"("spend_date");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_bff60c1b89bff7edff592d85ea4" ON "assets"("code");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_98b49ba660879f15b8f206fe10b" ON "cash_flow_transactions"("txn_code");

-- CreateIndex
CREATE INDEX "idx_txn_arrived" ON "cash_flow_transactions"("arrived_at") WHERE (is_deleted = false);

-- CreateIndex
CREATE INDEX "idx_txn_eta" ON "cash_flow_transactions"("eta") WHERE ((is_deleted = false) AND (arrived_at IS NULL));

-- CreateIndex
CREATE INDEX "idx_txn_platform_status" ON "cash_flow_transactions"("platform_id", "current_status") WHERE (is_deleted = false);

-- CreateIndex
CREATE INDEX "idx_company_overheads_overhead_date" ON "company_overheads"("overhead_date");

-- CreateIndex
CREATE INDEX "idx_company_overheads_platform" ON "company_overheads"("platform");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_9fc2c3df1aea69b9fd0119c04dc" ON "cron_works"("name");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_912cefd402fe58ae5c006f44804" ON "daily_cash_summary"("summary_date");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_664ea405ae2a10c264d582ee563" ON "groups"("name");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_2d496e9d10f783927fc1a67cf2b" ON "nav_items"("key");

-- CreateIndex
CREATE INDEX "idx_order_items_order" ON "order_items"("order_id");

-- CreateIndex
CREATE INDEX "idx_order_items_platform_line" ON "order_items"("order_id", "platform_line_item_id") WHERE (platform_line_item_id IS NOT NULL);

-- CreateIndex
CREATE INDEX "idx_order_items_shopify_line" ON "order_items"("shopify_line_item_id") WHERE (shopify_line_item_id IS NOT NULL);

-- CreateIndex
CREATE INDEX "idx_order_items_supplier_sku" ON "order_items"("supplier_sku") WHERE (supplier_sku IS NOT NULL);

-- CreateIndex
CREATE UNIQUE INDEX "idx_orders_shopify_order_id" ON "orders"("shopify_order_id") WHERE (shopify_order_id IS NOT NULL);

-- CreateIndex
CREATE INDEX "idx_orders_main_filter" ON "orders"("platform_id", "status", "order_date") WHERE (is_deleted = false);

-- CreateIndex
CREATE INDEX "idx_orders_platform_order_id" ON "orders"("platform_code", "platform_order_id") WHERE (platform_order_id IS NOT NULL);

-- CreateIndex
CREATE INDEX "idx_orders_search_code" ON "orders"("order_code") WHERE (is_deleted = false);

-- CreateIndex
CREATE INDEX "idx_orders_teeinblue_order_id" ON "orders"("teeinblue_order_id") WHERE (teeinblue_order_id IS NOT NULL);

-- CreateIndex
CREATE UNIQUE INDEX "UQ_bf7de238c7a009ad677b1ddb1de" ON "orders"("platform_id", "order_code");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_3172e786fd4689745aafe5a9546" ON "permissions"("site", "module", "feature", "action");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_15ff5cb353920348fe857592ef4" ON "platforms"("platform_name");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_82be8d5805f39623870c589b80a" ON "pnl_items"("order_item_id");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_db4f93c1ec4cb9d742307e880e5" ON "printing_houses"("code");

-- CreateIndex
CREATE INDEX "idx_printing_houses_company_name" ON "printing_houses"("company_name");

-- CreateIndex
CREATE INDEX "IDX_17022daf3f885f7d35423e9971" ON "role_permissions"("permission_id");

-- CreateIndex
CREATE INDEX "IDX_178199805b901ccd220ab7740e" ON "role_permissions"("role_id");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_648e3f5447f725579d7d4ffdfb7" ON "roles"("name");

-- CreateIndex
CREATE INDEX "IDX_session_expire" ON "session"("expire");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_6dbb466ccc3a0ef0dc25f8c880c" ON "supplier_sku_costs"("version_key");

-- CreateIndex
CREATE INDEX "idx_supplier_sku_costs_effective_range" ON "supplier_sku_costs"("supplier_sku", "effective_from", "effective_to");

-- CreateIndex
CREATE INDEX "idx_supplier_sku_costs_source_key" ON "supplier_sku_costs"("source_key");

-- CreateIndex
CREATE INDEX "idx_supplier_sku_costs_supplier_name" ON "supplier_sku_costs"("supplier_name");

-- CreateIndex
CREATE INDEX "idx_supplier_sku_costs_supplier_sku" ON "supplier_sku_costs"("supplier_sku");

-- CreateIndex
CREATE INDEX "idx_sync_requests_shopify_order" ON "sync_requests"("shopify_order_id") WHERE (shopify_order_id IS NOT NULL);

-- CreateIndex
CREATE INDEX "idx_sync_requests_status" ON "sync_requests"("status", "next_run_at");

-- CreateIndex
CREATE INDEX "idx_system_logs_created_at" ON "system_logs"("created_at");

-- CreateIndex
CREATE INDEX "idx_system_logs_module_feature" ON "system_logs"("module", "feature");

-- CreateIndex
CREATE INDEX "IDX_0141288f2306f20da9a60ec8d6" ON "task_assignees"("task_id");

-- CreateIndex
CREATE INDEX "IDX_bb8051e376a2b083e074678cb6" ON "task_assignees"("user_id");

-- CreateIndex
CREATE INDEX "idx_tasks_kanban" ON "tasks"("status") WHERE (is_deleted = false);

-- CreateIndex
CREATE INDEX "IDX_4c5f2c23c34f3921fbad2cd394" ON "user_groups"("group_id");

-- CreateIndex
CREATE INDEX "IDX_95bf94c61795df25a515435010" ON "user_groups"("user_id");

-- CreateIndex
CREATE INDEX "idx_user_layout_configs_user_screen" ON "user_layout_configs"("user_id", "screen_key");

-- CreateIndex
CREATE UNIQUE INDEX "uq_user_layout_configs_user_screen_scope" ON "user_layout_configs"("user_id", "screen_key", "scope_key") WHERE (is_deleted = false);

-- CreateIndex
CREATE INDEX "idx_user_layout_history_user_screen_created" ON "user_layout_history"("user_id", "screen_key", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_e3942da2e51e15bdb116207b503" ON "user_nav_preferences"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_fe0bb3f6520ee0469504521e710" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "UQ_users_email" ON "users"("email");

-- AddForeignKey
ALTER TABLE "activity_logs" ADD CONSTRAINT "FK_d54f841fa5478e4734590d44036" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "asset_assignments" ADD CONSTRAINT "FK_0cc82c568d7c1b0260d3deb41ad" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "asset_assignments" ADD CONSTRAINT "FK_3b81c0dcc6a4264cbd0b548fa7b" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "asset_assignments" ADD CONSTRAINT "FK_8f63f1e4acfd969a774a3c68ca2" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "asset_histories" ADD CONSTRAINT "FK_3c1986692704cd969742125ddf1" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "asset_histories" ADD CONSTRAINT "FK_567f0d8b1834db8fbba42d14138" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "cash_flow_transactions" ADD CONSTRAINT "FK_6e5b96e140b442417f43e76055b" FOREIGN KEY ("platform_id") REFERENCES "platforms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "cash_flow_transactions" ADD CONSTRAINT "FK_9d7328c3a59f0e5bce5e6040def" FOREIGN KEY ("destination_account_id") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "group_roles" ADD CONSTRAINT "FK_0f428ea82b51ea6c795689cdb8a" FOREIGN KEY ("group_id") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "group_roles" ADD CONSTRAINT "FK_35d4b5f7da6e1a9a730c3621ecc" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "group_roles" ADD CONSTRAINT "FK_f00030618c4b7c0c349b50790a9" FOREIGN KEY ("assigned_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "import_history" ADD CONSTRAINT "FK_9353b797d7cb49277fe0f40c84e" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "order_finances" ADD CONSTRAINT "FK_9341e96cb9822752c74d417e206" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "FK_145532db85752b29c57d2b7b1f1" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "FK_54aaa061d731b28146f0b982f7f" FOREIGN KEY ("platform_id") REFERENCES "platforms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "pnl_items" ADD CONSTRAINT "FK_803ba118240d14c6274582c8a59" FOREIGN KEY ("supplier_cost_id") REFERENCES "supplier_sku_costs"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "pnl_items" ADD CONSTRAINT "FK_82be8d5805f39623870c589b80a" FOREIGN KEY ("order_item_id") REFERENCES "order_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "printing_house_contacts" ADD CONSTRAINT "FK_6e77a442df97a94dc824f35a704" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "printing_house_documents" ADD CONSTRAINT "FK_3344de502882b3353a3a288ebf6" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "printing_house_persons" ADD CONSTRAINT "FK_8373dcea93d159b5520f588055e" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "printing_house_ratings" ADD CONSTRAINT "FK_8e90a2cb00e7938ee8a5347a4e3" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "printing_house_ratings" ADD CONSTRAINT "FK_ad2e58e7b8afdf75cd28339d915" FOREIGN KEY ("rated_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "printing_houses" ADD CONSTRAINT "FK_3dd42fd919fdbd8939eb52dd7f3" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "FK_17022daf3f885f7d35423e9971e" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "FK_178199805b901ccd220ab7740ec" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_logs" ADD CONSTRAINT "FK_a572427d16b851f8d9f1e8e7a36" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "task_assignees" ADD CONSTRAINT "FK_0141288f2306f20da9a60ec8d69" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_assignees" ADD CONSTRAINT "FK_bb8051e376a2b083e074678cb60" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_checklists" ADD CONSTRAINT "FK_b63115f9bafae8097c8f8c52f66" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "FK_9fc727aef9e222ebd09dc8dac08" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_groups" ADD CONSTRAINT "FK_4c5f2c23c34f3921fbad2cd3940" FOREIGN KEY ("group_id") REFERENCES "groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_groups" ADD CONSTRAINT "FK_95bf94c61795df25a5154350102" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_layout_configs" ADD CONSTRAINT "FK_b3047c3ac5bf409c80b17a72355" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_layout_history" ADD CONSTRAINT "FK_3adf290342606741336fc07140d" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_nav_preferences" ADD CONSTRAINT "FK_e3942da2e51e15bdb116207b503" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "FK_87b8888186ca9769c960e926870" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "FK_9e5850a29fcce99b277859f3dba" FOREIGN KEY ("assigned_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "FK_b23c65e50a758245a33ee35fda1" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "FK_9a1bf4d0601de6693fc9b31d7f5" FOREIGN KEY ("supervisor_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
