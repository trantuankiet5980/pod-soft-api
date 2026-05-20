import { MigrationInterface, QueryRunner } from "typeorm";

export class SyncPnlSupplierSchema1715600000005 implements MigrationInterface {
  name = "SyncPnlSupplierSchema1715600000005";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shopify_order_id" varchar(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "teeinblue_order_id" varchar(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "order_name" varchar(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "financial_status" varchar(50)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "fulfillment_status" varchar(50)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "currency" varchar(10)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "subtotal_price" numeric(15,2) NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "total_price" numeric(15,2) NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shipping_price" numeric(15,2) NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "discount_total" numeric(15,2) NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "refund_total" numeric(15,2) NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "tax_total" numeric(15,2) NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shopify_updated_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "teeinblue_updated_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "last_shopify_sync_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "last_teeinblue_sync_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "raw_shopify" jsonb`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "raw_teeinblue" jsonb`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "import_history" ADD COLUMN IF NOT EXISTS "supplier_code" varchar(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "import_history" ADD COLUMN IF NOT EXISTS "imported_rows" integer NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE "import_history" ADD COLUMN IF NOT EXISTS "error_count" integer NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE "import_history" ADD COLUMN IF NOT EXISTS "error_details" jsonb`,
    );

    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "order_items" (
                "id" SERIAL NOT NULL,
                "order_id" integer NOT NULL,
                "shopify_line_item_id" varchar(100),
                "teeinblue_line_item_id" varchar(100),
                "campaign_id" varchar(100),
                "customization_id" varchar(100),
                "title" text,
                "quantity" integer NOT NULL DEFAULT 0,
                "price" numeric(15,2) NOT NULL DEFAULT '0',
                "shopify_sku" varchar(255),
                "teeinblue_sku" varchar(255),
                "platform_sku" varchar(255),
                "supplier_sku" varchar(255),
                "variant_id" varchar(100),
                "color" varchar(100),
                "size" varchar(100),
                "design_url" text,
                "thumbnail_url" text,
                "discount_allocated" numeric(15,2) NOT NULL DEFAULT '0',
                "refund_allocated" numeric(15,2) NOT NULL DEFAULT '0',
                "raw_shopify" jsonb,
                "raw_teeinblue" jsonb,
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_order_items" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );

    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "supplier_sku_costs" (
                "id" SERIAL NOT NULL,
                "source_key" varchar(500) NOT NULL,
                "supplier_sku" varchar(255) NOT NULL,
                "supplier_name" varchar(100) NOT NULL,
                "product_type" varchar(255),
                "color" varchar(100),
                "size" varchar(100),
                "base_cost" numeric(15,2) NOT NULL DEFAULT '0',
                "shipping_cost" numeric(15,2) NOT NULL DEFAULT '0',
                "additional_shipping_cost" numeric(15,2) NOT NULL DEFAULT '0',
                "currency" varchar(10) NOT NULL DEFAULT 'USD',
                "active" boolean NOT NULL DEFAULT true,
                "raw_source" jsonb,
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_supplier_sku_costs" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(
      `ALTER TABLE "supplier_sku_costs" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "supplier_sku_costs" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`,
    );

    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "pnl_items" (
                "id" SERIAL NOT NULL,
                "order_item_id" integer NOT NULL,
                "revenue" numeric(15,2) NOT NULL DEFAULT '0',
                "shipping_revenue" numeric(15,2) NOT NULL DEFAULT '0',
                "discount_allocated" numeric(15,2) NOT NULL DEFAULT '0',
                "refund_allocated" numeric(15,2) NOT NULL DEFAULT '0',
                "product_cost" numeric(15,2) NOT NULL DEFAULT '0',
                "shipping_cost" numeric(15,2) NOT NULL DEFAULT '0',
                "payment_fee" numeric(15,2) NOT NULL DEFAULT '0',
                "ad_cost" numeric(15,2) NOT NULL DEFAULT '0',
                "app_fee" numeric(15,2) NOT NULL DEFAULT '0',
                "profit" numeric(15,2) NOT NULL DEFAULT '0',
                "missing_cost" boolean NOT NULL DEFAULT false,
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_pnl_items" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(
      `ALTER TABLE "pnl_items" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "pnl_items" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`,
    );

    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "sync_states" (
                "key" varchar(100) NOT NULL,
                "last_synced_at" TIMESTAMP,
                "last_cursor" text,
                "last_error" text,
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_sync_states" PRIMARY KEY ("key")
            )
        `);
    await queryRunner.query(
      `ALTER TABLE "sync_states" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "sync_states" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "sync_states" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
    );

    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "sync_requests" (
                "id" SERIAL NOT NULL,
                "type" varchar(50) NOT NULL,
                "shopify_order_id" varchar(100),
                "teeinblue_order_id" varchar(100),
                "status" varchar(20) NOT NULL DEFAULT 'pending',
                "retry_count" integer NOT NULL DEFAULT 0,
                "next_run_at" TIMESTAMP NOT NULL DEFAULT now(),
                "last_error" text,
                "payload" jsonb,
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_sync_requests" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(
      `ALTER TABLE "sync_requests" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "sync_requests" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`,
    );

    await queryRunner.query(
      `ALTER TABLE "order_items" ADD CONSTRAINT "FK_order_items_order" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "pnl_items" ADD CONSTRAINT "FK_pnl_items_order_item" FOREIGN KEY ("order_item_id") REFERENCES "order_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_orders_shopify_order_id" ON "orders" ("shopify_order_id") WHERE shopify_order_id IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_orders_teeinblue_order_id" ON "orders" ("teeinblue_order_id") WHERE teeinblue_order_id IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_order_items_order" ON "order_items" ("order_id")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_order_items_shopify_line_unique" ON "order_items" ("shopify_line_item_id") WHERE shopify_line_item_id IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_order_items_supplier_sku" ON "order_items" ("supplier_sku") WHERE supplier_sku IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_supplier_sku_costs_source_key" ON "supplier_sku_costs" ("source_key")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_supplier_sku_costs_supplier_sku" ON "supplier_sku_costs" ("supplier_sku")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_supplier_sku_costs_supplier_name" ON "supplier_sku_costs" ("supplier_name")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_pnl_items_order_item" ON "pnl_items" ("order_item_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_sync_requests_status" ON "sync_requests" ("status", "next_run_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_sync_requests_shopify_order" ON "sync_requests" ("shopify_order_id") WHERE shopify_order_id IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_sync_requests_shopify_order"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_sync_requests_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_pnl_items_order_item"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_supplier_sku_costs_supplier_name"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_supplier_sku_costs_supplier_sku"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_supplier_sku_costs_source_key"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_order_items_supplier_sku"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_order_items_shopify_line_unique"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_order_items_order"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_orders_teeinblue_order_id"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_orders_shopify_order_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pnl_items" DROP CONSTRAINT IF EXISTS "FK_pnl_items_order_item"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP CONSTRAINT IF EXISTS "FK_order_items_order"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "sync_requests"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "sync_states"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "pnl_items"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "supplier_sku_costs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "order_items"`);
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "updated_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "raw_teeinblue"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "raw_shopify"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "last_teeinblue_sync_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "last_shopify_sync_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "teeinblue_updated_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "shopify_updated_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "tax_total"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "refund_total"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "discount_total"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "shipping_price"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "total_price"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "subtotal_price"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "currency"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "fulfillment_status"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "financial_status"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "order_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "teeinblue_order_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "shopify_order_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "import_history" DROP COLUMN IF EXISTS "error_details"`,
    );
    await queryRunner.query(
      `ALTER TABLE "import_history" DROP COLUMN IF EXISTS "error_count"`,
    );
    await queryRunner.query(
      `ALTER TABLE "import_history" DROP COLUMN IF EXISTS "imported_rows"`,
    );
    await queryRunner.query(
      `ALTER TABLE "import_history" DROP COLUMN IF EXISTS "supplier_code"`,
    );
  }
}
