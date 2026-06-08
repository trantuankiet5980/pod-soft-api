import { MigrationInterface, QueryRunner } from "typeorm";

export class AddImageUrlToSupplierSkuCosts1717656000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "supplier_sku_costs" ADD COLUMN IF NOT EXISTS "image_url" varchar(500) DEFAULT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "supplier_sku_costs" DROP COLUMN IF EXISTS "image_url"`,
    );
  }
}
