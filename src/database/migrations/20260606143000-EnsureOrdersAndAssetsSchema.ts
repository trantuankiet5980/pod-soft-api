import { MigrationInterface, QueryRunner } from "typeorm";

export class EnsureOrdersAndAssetsSchema20260606143000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.ensureOrdersSchema(queryRunner);
    await this.ensureAssetsSchema(queryRunner);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "orders" DROP COLUMN IF EXISTS "shipment_status"`);
  }

  private async ensureOrdersSchema(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "orders" (
        "id" SERIAL NOT NULL,
        "platform_id" integer,
        "platform_code" character varying(50),
        "platform_order_id" character varying(100),
        "platform_order_name" character varying(100),
        "order_code" character varying(100) NOT NULL,
        "shopify_order_id" character varying(100),
        "teeinblue_order_id" character varying(100),
        "order_name" character varying(100),
        "financial_status" character varying(50),
        "fulfillment_status" character varying(50),
        "shipment_status" character varying(50),
        "currency" character varying(10),
        "order_date" date NOT NULL DEFAULT CURRENT_DATE,
        "customer_name" character varying(255),
        "shipping_address" text,
        "total_revenue" numeric(15,2) NOT NULL DEFAULT 0,
        "subtotal_price" numeric(15,2) NOT NULL DEFAULT 0,
        "total_price" numeric(15,2) NOT NULL DEFAULT 0,
        "shipping_price" numeric(15,2) NOT NULL DEFAULT 0,
        "discount_total" numeric(15,2) NOT NULL DEFAULT 0,
        "refund_total" numeric(15,2) NOT NULL DEFAULT 0,
        "tax_total" numeric(15,2) NOT NULL DEFAULT 0,
        "status" character varying(50) NOT NULL DEFAULT 'Processing',
        "shopify_updated_at" TIMESTAMP,
        "teeinblue_updated_at" TIMESTAMP,
        "last_shopify_sync_at" TIMESTAMP,
        "last_teeinblue_sync_at" TIMESTAMP,
        "platform_updated_at" TIMESTAMP,
        "last_platform_sync_at" TIMESTAMP,
        "raw_platform" jsonb,
        "raw_shopify" jsonb,
        "raw_teeinblue" jsonb,
        "is_deleted" boolean NOT NULL DEFAULT false,
        "deleted_at" TIMESTAMP,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_orders_id" PRIMARY KEY ("id")
      )
    `);

    await this.addColumnIfMissing(queryRunner, "orders", `"platform_id" integer`);
    await this.addColumnIfMissing(queryRunner, "orders", `"platform_code" character varying(50)`);
    await this.addColumnIfMissing(queryRunner, "orders", `"platform_order_id" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "orders", `"platform_order_name" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "orders", `"shopify_order_id" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "orders", `"teeinblue_order_id" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "orders", `"order_name" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "orders", `"financial_status" character varying(50)`);
    await this.addColumnIfMissing(queryRunner, "orders", `"fulfillment_status" character varying(50)`);
    await this.addColumnIfMissing(queryRunner, "orders", `"shipment_status" character varying(50)`);
    await this.addColumnIfMissing(queryRunner, "orders", `"currency" character varying(10)`);
    await this.addColumnIfMissing(queryRunner, "orders", `"customer_name" character varying(255)`);
    await this.addColumnIfMissing(queryRunner, "orders", `"shipping_address" text`);
    await this.addColumnIfMissing(queryRunner, "orders", `"subtotal_price" numeric(15,2) NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "orders", `"total_price" numeric(15,2) NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "orders", `"shipping_price" numeric(15,2) NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "orders", `"discount_total" numeric(15,2) NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "orders", `"refund_total" numeric(15,2) NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "orders", `"tax_total" numeric(15,2) NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "orders", `"shopify_updated_at" TIMESTAMP`);
    await this.addColumnIfMissing(queryRunner, "orders", `"teeinblue_updated_at" TIMESTAMP`);
    await this.addColumnIfMissing(queryRunner, "orders", `"last_shopify_sync_at" TIMESTAMP`);
    await this.addColumnIfMissing(queryRunner, "orders", `"last_teeinblue_sync_at" TIMESTAMP`);
    await this.addColumnIfMissing(queryRunner, "orders", `"platform_updated_at" TIMESTAMP`);
    await this.addColumnIfMissing(queryRunner, "orders", `"last_platform_sync_at" TIMESTAMP`);
    await this.addColumnIfMissing(queryRunner, "orders", `"raw_platform" jsonb`);
    await this.addColumnIfMissing(queryRunner, "orders", `"raw_shopify" jsonb`);
    await this.addColumnIfMissing(queryRunner, "orders", `"raw_teeinblue" jsonb`);
    await this.addColumnIfMissing(queryRunner, "orders", `"is_deleted" boolean NOT NULL DEFAULT false`);
    await this.addColumnIfMissing(queryRunner, "orders", `"deleted_at" TIMESTAMP`);
    await this.addColumnIfMissing(queryRunner, "orders", `"created_at" TIMESTAMP NOT NULL DEFAULT now()`);
    await this.addColumnIfMissing(queryRunner, "orders", `"updated_at" TIMESTAMP NOT NULL DEFAULT now()`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "order_items" (
        "id" SERIAL NOT NULL,
        "order_id" integer NOT NULL,
        "shopify_line_item_id" character varying(100),
        "platform_line_item_id" character varying(100),
        "teeinblue_line_item_id" character varying(100),
        "campaign_id" character varying(100),
        "customization_id" character varying(100),
        "title" text,
        "quantity" integer NOT NULL DEFAULT 0,
        "price" numeric(15,2) NOT NULL DEFAULT 0,
        "shopify_sku" character varying(255),
        "teeinblue_sku" character varying(255),
        "platform_sku" character varying(255),
        "supplier_sku" character varying(255),
        "variant_id" character varying(100),
        "color" character varying(100),
        "size" character varying(100),
        "design_url" text,
        "thumbnail_url" text,
        "product_image_url" text,
        "discount_allocated" numeric(15,2) NOT NULL DEFAULT 0,
        "refund_allocated" numeric(15,2) NOT NULL DEFAULT 0,
        "raw_shopify" jsonb,
        "raw_teeinblue" jsonb,
        "raw_platform" jsonb,
        "is_deleted" boolean NOT NULL DEFAULT false,
        "deleted_at" TIMESTAMP,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_order_items_id" PRIMARY KEY ("id")
      )
    `);

    await this.addColumnIfMissing(queryRunner, "order_items", `"order_id" integer`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"shopify_line_item_id" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"platform_line_item_id" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"teeinblue_line_item_id" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"campaign_id" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"customization_id" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"title" text`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"quantity" integer NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"price" numeric(15,2) NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"shopify_sku" character varying(255)`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"teeinblue_sku" character varying(255)`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"platform_sku" character varying(255)`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"supplier_sku" character varying(255)`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"variant_id" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"color" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"size" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"design_url" text`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"thumbnail_url" text`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"product_image_url" text`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"discount_allocated" numeric(15,2) NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"refund_allocated" numeric(15,2) NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"raw_shopify" jsonb`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"raw_teeinblue" jsonb`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"raw_platform" jsonb`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"is_deleted" boolean NOT NULL DEFAULT false`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"deleted_at" TIMESTAMP`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"created_at" TIMESTAMP NOT NULL DEFAULT now()`);
    await this.addColumnIfMissing(queryRunner, "order_items", `"updated_at" TIMESTAMP NOT NULL DEFAULT now()`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "order_finances" (
        "order_id" integer NOT NULL,
        "base_cost" numeric(15,2) NOT NULL DEFAULT 0,
        "ads_cost" numeric(15,2) NOT NULL DEFAULT 0,
        "shipping_cost" numeric(15,2) NOT NULL DEFAULT 0,
        "other_cost" numeric(15,2) NOT NULL DEFAULT 0,
        "net_profit" numeric(15,2) NOT NULL DEFAULT 0,
        CONSTRAINT "PK_order_finances_order_id" PRIMARY KEY ("order_id")
      )
    `);

    await this.addConstraintIfMissing(
      queryRunner,
      "FK_order_items_order_id",
      `ALTER TABLE "order_items" ADD CONSTRAINT "FK_order_items_order_id" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await this.addConstraintIfMissing(
      queryRunner,
      "FK_order_finances_order_id",
      `ALTER TABLE "order_finances" ADD CONSTRAINT "FK_order_finances_order_id" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  private async ensureAssetsSchema(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "asset_subcategories" (
        "id" SERIAL NOT NULL,
        "name" character varying(100) NOT NULL,
        "type" character varying(30) NOT NULL DEFAULT 'HARDWARE',
        "icon" character varying(50),
        "description" text,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "is_deleted" boolean NOT NULL DEFAULT false,
        "deleted_at" TIMESTAMP,
        CONSTRAINT "PK_asset_subcategories_id" PRIMARY KEY ("id")
      )
    `);

    await this.addColumnIfMissing(queryRunner, "asset_subcategories", `"name" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "asset_subcategories", `"type" character varying(30) DEFAULT 'HARDWARE'`);
    await this.addColumnIfMissing(queryRunner, "asset_subcategories", `"icon" character varying(50)`);
    await this.addColumnIfMissing(queryRunner, "asset_subcategories", `"description" text`);
    await this.addColumnIfMissing(queryRunner, "asset_subcategories", `"created_at" TIMESTAMP NOT NULL DEFAULT now()`);
    await this.addColumnIfMissing(queryRunner, "asset_subcategories", `"updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
    await this.addColumnIfMissing(queryRunner, "asset_subcategories", `"is_deleted" boolean NOT NULL DEFAULT false`);
    await this.addColumnIfMissing(queryRunner, "asset_subcategories", `"deleted_at" TIMESTAMP`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "assets" (
        "id" SERIAL NOT NULL,
        "code" character varying(50) NOT NULL,
        "name" character varying(200) NOT NULL,
        "type" character varying(30) NOT NULL DEFAULT 'HARDWARE',
        "subcategory_id" integer,
        "priority" character varying(30) NOT NULL DEFAULT 'MEDIUM',
        "description" text,
        "quantity" integer NOT NULL DEFAULT 1,
        "purchase_date" date,
        "purchase_price" numeric(12,2),
        "supplier_id" integer,
        "warranty_expiry_date" date,
        "useful_life_months" integer,
        "salvage_value" numeric(12,2),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        CONSTRAINT "PK_assets_id" PRIMARY KEY ("id")
      )
    `);

    await this.addColumnIfMissing(queryRunner, "assets", `"code" character varying(50)`);
    await this.addColumnIfMissing(queryRunner, "assets", `"name" character varying(200)`);
    await this.addColumnIfMissing(queryRunner, "assets", `"type" character varying(30) DEFAULT 'HARDWARE'`);
    await this.addColumnIfMissing(queryRunner, "assets", `"subcategory_id" integer`);
    await this.addColumnIfMissing(queryRunner, "assets", `"priority" character varying(30) NOT NULL DEFAULT 'MEDIUM'`);
    await this.addColumnIfMissing(queryRunner, "assets", `"description" text`);
    await this.addColumnIfMissing(queryRunner, "assets", `"quantity" integer NOT NULL DEFAULT 1`);
    await this.addColumnIfMissing(queryRunner, "assets", `"purchase_date" date`);
    await this.addColumnIfMissing(queryRunner, "assets", `"purchase_price" numeric(12,2)`);
    await this.addColumnIfMissing(queryRunner, "assets", `"supplier_id" integer`);
    await this.addColumnIfMissing(queryRunner, "assets", `"warranty_expiry_date" date`);
    await this.addColumnIfMissing(queryRunner, "assets", `"useful_life_months" integer`);
    await this.addColumnIfMissing(queryRunner, "assets", `"salvage_value" numeric(12,2)`);
    await this.addColumnIfMissing(queryRunner, "assets", `"created_at" TIMESTAMP NOT NULL DEFAULT now()`);
    await this.addColumnIfMissing(queryRunner, "assets", `"updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
    await this.addColumnIfMissing(queryRunner, "assets", `"deleted_at" TIMESTAMP`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "asset_items" (
        "id" SERIAL NOT NULL,
        "asset_id" integer NOT NULL,
        "code" character varying(50) NOT NULL,
        "name" character varying(200) NOT NULL,
        "status" character varying(30) NOT NULL DEFAULT 'AVAILABLE',
        "assigned_user_id" integer,
        "assigned_department_id" integer,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        CONSTRAINT "PK_asset_items_id" PRIMARY KEY ("id")
      )
    `);

    await this.addColumnIfMissing(queryRunner, "order_finances", `"base_cost" numeric(15,2) NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "order_finances", `"ads_cost" numeric(15,2) NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "order_finances", `"shipping_cost" numeric(15,2) NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "order_finances", `"other_cost" numeric(15,2) NOT NULL DEFAULT 0`);
    await this.addColumnIfMissing(queryRunner, "order_finances", `"net_profit" numeric(15,2) NOT NULL DEFAULT 0`);

    await this.addColumnIfMissing(queryRunner, "asset_items", `"asset_id" integer`);
    await this.addColumnIfMissing(queryRunner, "asset_items", `"code" character varying(50)`);
    await this.addColumnIfMissing(queryRunner, "asset_items", `"name" character varying(200)`);
    await this.addColumnIfMissing(queryRunner, "asset_items", `"status" character varying(30) DEFAULT 'AVAILABLE'`);
    await this.addColumnIfMissing(queryRunner, "asset_items", `"assigned_user_id" integer`);
    await this.addColumnIfMissing(queryRunner, "asset_items", `"assigned_department_id" integer`);
    await this.addColumnIfMissing(queryRunner, "asset_items", `"created_at" TIMESTAMP NOT NULL DEFAULT now()`);
    await this.addColumnIfMissing(queryRunner, "asset_items", `"updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
    await this.addColumnIfMissing(queryRunner, "asset_items", `"deleted_at" TIMESTAMP`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "asset_assignments" (
        "id" SERIAL NOT NULL,
        "asset_item_id" integer NOT NULL,
        "user_id" integer,
        "department_id" integer,
        "status" character varying(30) NOT NULL DEFAULT 'IN_USE',
        "notes" text,
        "assigned_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "returned_at" TIMESTAMP,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "is_deleted" boolean NOT NULL DEFAULT false,
        "deleted_at" TIMESTAMP,
        CONSTRAINT "PK_asset_assignments_id" PRIMARY KEY ("id")
      )
    `);

    await this.addColumnIfMissing(queryRunner, "asset_assignments", `"asset_item_id" integer`);
    await this.addColumnIfMissing(queryRunner, "asset_assignments", `"user_id" integer`);
    await this.addColumnIfMissing(queryRunner, "asset_assignments", `"department_id" integer`);
    await this.addColumnIfMissing(queryRunner, "asset_assignments", `"status" character varying(30) DEFAULT 'IN_USE'`);
    await this.addColumnIfMissing(queryRunner, "asset_assignments", `"notes" text`);
    await this.addColumnIfMissing(queryRunner, "asset_assignments", `"assigned_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP`);
    await this.addColumnIfMissing(queryRunner, "asset_assignments", `"returned_at" TIMESTAMP`);
    await this.addColumnIfMissing(queryRunner, "asset_assignments", `"created_at" TIMESTAMP NOT NULL DEFAULT now()`);
    await this.addColumnIfMissing(queryRunner, "asset_assignments", `"updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
    await this.addColumnIfMissing(queryRunner, "asset_assignments", `"is_deleted" boolean NOT NULL DEFAULT false`);
    await this.addColumnIfMissing(queryRunner, "asset_assignments", `"deleted_at" TIMESTAMP`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "asset_histories" (
        "id" SERIAL NOT NULL,
        "asset_item_id" integer NOT NULL,
        "action" character varying(50) NOT NULL,
        "user_id" integer,
        "performed_by" integer,
        "notes" text,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_asset_histories_id" PRIMARY KEY ("id")
      )
    `);

    await this.addColumnIfMissing(queryRunner, "asset_histories", `"asset_item_id" integer`);
    await this.addColumnIfMissing(queryRunner, "asset_histories", `"action" character varying(50)`);
    await this.addColumnIfMissing(queryRunner, "asset_histories", `"user_id" integer`);
    await this.addColumnIfMissing(queryRunner, "asset_histories", `"performed_by" integer`);
    await this.addColumnIfMissing(queryRunner, "asset_histories", `"notes" text`);
    await this.addColumnIfMissing(queryRunner, "asset_histories", `"created_at" TIMESTAMP NOT NULL DEFAULT now()`);

    await this.addConstraintIfMissing(
      queryRunner,
      "FK_assets_subcategory_id",
      `ALTER TABLE "assets" ADD CONSTRAINT "FK_assets_subcategory_id" FOREIGN KEY ("subcategory_id") REFERENCES "asset_subcategories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await this.addConstraintIfMissing(
      queryRunner,
      "FK_asset_items_asset_id",
      `ALTER TABLE "asset_items" ADD CONSTRAINT "FK_asset_items_asset_id" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await this.addConstraintIfMissing(
      queryRunner,
      "FK_asset_assignments_asset_item_id",
      `ALTER TABLE "asset_assignments" ADD CONSTRAINT "FK_asset_assignments_asset_item_id" FOREIGN KEY ("asset_item_id") REFERENCES "asset_items"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await this.addConstraintIfMissing(
      queryRunner,
      "FK_asset_assignments_user_id",
      `ALTER TABLE "asset_assignments" ADD CONSTRAINT "FK_asset_assignments_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await this.addConstraintIfMissing(
      queryRunner,
      "FK_asset_assignments_department_id",
      `ALTER TABLE "asset_assignments" ADD CONSTRAINT "FK_asset_assignments_department_id" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await this.addConstraintIfMissing(
      queryRunner,
      "FK_asset_histories_asset_item_id",
      `ALTER TABLE "asset_histories" ADD CONSTRAINT "FK_asset_histories_asset_item_id" FOREIGN KEY ("asset_item_id") REFERENCES "asset_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await this.addConstraintIfMissing(
      queryRunner,
      "FK_asset_histories_user_id",
      `ALTER TABLE "asset_histories" ADD CONSTRAINT "FK_asset_histories_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );

  }

  private async addColumnIfMissing(
    queryRunner: QueryRunner,
    tableName: string,
    columnDefinition: string,
  ): Promise<void> {
    await queryRunner.query(`ALTER TABLE "${tableName}" ADD COLUMN IF NOT EXISTS ${columnDefinition}`);
  }

  private async addConstraintIfMissing(
    queryRunner: QueryRunner,
    constraintName: string,
    alterSql: string,
  ): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint
          WHERE conname = '${constraintName}'
        ) THEN
          ${alterSql};
        END IF;
      END
      $$;
    `);
  }

}
