import { MigrationInterface, QueryRunner } from "typeorm";

export class GenericPlatformOrderFields1715600000006 implements MigrationInterface {
  name = "GenericPlatformOrderFields1715600000006";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "platform_code" varchar(50)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "platform_order_id" varchar(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "platform_order_name" varchar(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "shipping_address" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "platform_updated_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "last_platform_sync_at" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "raw_platform" jsonb`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "platform_line_item_id" varchar(100)`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "product_image_url" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "raw_platform" jsonb`,
    );

    await queryRunner.query(`
      UPDATE "orders"
      SET
        "platform_code" = COALESCE("platform_code", CASE
          WHEN "shopify_order_id" IS NOT NULL THEN 'shopify'
          WHEN "teeinblue_order_id" IS NOT NULL THEN 'teeinblue'
          ELSE NULL
        END),
        "platform_order_id" = COALESCE("platform_order_id", "shopify_order_id", "teeinblue_order_id"),
        "platform_order_name" = COALESCE("platform_order_name", "order_name", "order_code"),
        "platform_updated_at" = COALESCE("platform_updated_at", "shopify_updated_at", "teeinblue_updated_at"),
        "last_platform_sync_at" = COALESCE("last_platform_sync_at", "last_shopify_sync_at", "last_teeinblue_sync_at"),
        "raw_platform" = COALESCE("raw_platform", "raw_shopify", "raw_teeinblue")
    `);
    await queryRunner.query(`
      UPDATE "order_items"
      SET
        "platform_line_item_id" = COALESCE("platform_line_item_id", "shopify_line_item_id", "teeinblue_line_item_id"),
        "product_image_url" = COALESCE("product_image_url", "thumbnail_url", "design_url"),
        "raw_platform" = COALESCE("raw_platform", "raw_shopify", "raw_teeinblue")
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_orders_platform_order_id" ON "orders" ("platform_code", "platform_order_id") WHERE platform_order_id IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_order_items_platform_line" ON "order_items" ("order_id", "platform_line_item_id") WHERE platform_line_item_id IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_order_items_platform_line"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_orders_platform_order_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP COLUMN IF EXISTS "raw_platform"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP COLUMN IF EXISTS "product_image_url"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP COLUMN IF EXISTS "platform_line_item_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "raw_platform"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "last_platform_sync_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "platform_updated_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "shipping_address"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "platform_order_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "platform_order_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN IF EXISTS "platform_code"`,
    );
  }
}
