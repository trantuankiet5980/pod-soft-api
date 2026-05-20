import { MigrationInterface, QueryRunner } from "typeorm";

export class SupplierCostEffectiveDates1715600000006 implements MigrationInterface {
  name = "SupplierCostEffectiveDates1715600000006";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "supplier_sku_costs" ADD COLUMN IF NOT EXISTS "effective_from" date`,
    );
    await queryRunner.query(
      `ALTER TABLE "supplier_sku_costs" ADD COLUMN IF NOT EXISTS "effective_to" date`,
    );
    await queryRunner.query(
      `ALTER TABLE "supplier_sku_costs" ADD COLUMN IF NOT EXISTS "version_key" varchar(540)`,
    );

    await queryRunner.query(
      `UPDATE "supplier_sku_costs" SET "effective_from" = DATE '1970-01-01' WHERE "effective_from" IS NULL`,
    );
    await queryRunner.query(
      `UPDATE "supplier_sku_costs" SET "version_key" = "source_key" || '|' || "effective_from"::text WHERE "version_key" IS NULL`,
    );

    await queryRunner.query(
      `ALTER TABLE "supplier_sku_costs" ALTER COLUMN "effective_from" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "supplier_sku_costs" ALTER COLUMN "effective_from" SET DEFAULT CURRENT_DATE`,
    );
    await queryRunner.query(
      `ALTER TABLE "supplier_sku_costs" ALTER COLUMN "version_key" SET NOT NULL`,
    );

    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_supplier_sku_costs_source_key"`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_supplier_sku_costs_source_key" ON "supplier_sku_costs" ("source_key")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "idx_supplier_sku_costs_version_key" ON "supplier_sku_costs" ("version_key")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_supplier_sku_costs_effective_range" ON "supplier_sku_costs" ("supplier_sku", "effective_from", "effective_to")`,
    );

    await queryRunner.query(
      `ALTER TABLE "pnl_items" ADD COLUMN IF NOT EXISTS "supplier_cost_id" integer`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_pnl_items_supplier_cost" ON "pnl_items" ("supplier_cost_id") WHERE supplier_cost_id IS NOT NULL`,
    );
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'FK_pnl_items_supplier_cost'
        ) THEN
          ALTER TABLE "pnl_items"
          ADD CONSTRAINT "FK_pnl_items_supplier_cost"
          FOREIGN KEY ("supplier_cost_id") REFERENCES "supplier_sku_costs"("id")
          ON DELETE SET NULL ON UPDATE NO ACTION;
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "pnl_items" DROP CONSTRAINT IF EXISTS "FK_pnl_items_supplier_cost"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_pnl_items_supplier_cost"`,
    );
    await queryRunner.query(
      `ALTER TABLE "pnl_items" DROP COLUMN IF EXISTS "supplier_cost_id"`,
    );

    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_supplier_sku_costs_effective_range"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_supplier_sku_costs_version_key"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_supplier_sku_costs_source_key"`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_supplier_sku_costs_source_key" ON "supplier_sku_costs" ("source_key")`,
    );

    await queryRunner.query(
      `ALTER TABLE "supplier_sku_costs" DROP COLUMN IF EXISTS "version_key"`,
    );
    await queryRunner.query(
      `ALTER TABLE "supplier_sku_costs" DROP COLUMN IF EXISTS "effective_to"`,
    );
    await queryRunner.query(
      `ALTER TABLE "supplier_sku_costs" DROP COLUMN IF EXISTS "effective_from"`,
    );
  }
}
