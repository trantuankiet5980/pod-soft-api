import { MigrationInterface, QueryRunner } from "typeorm";

export class SeedWalmartPlatform20260527153000 implements MigrationInterface {
  name = "SeedWalmartPlatform20260527153000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "platforms" ("platform_name", "is_deleted", "deleted_at")
      VALUES ('Walmart', false, NULL)
      ON CONFLICT ("platform_name") DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM "platforms" AS "platform"
      WHERE "platform"."platform_name" = 'Walmart'
        AND NOT EXISTS (
          SELECT 1 FROM "orders" AS "order"
          WHERE "order"."platform_id" = "platform"."id"
        )
        AND NOT EXISTS (
          SELECT 1 FROM "cash_flow_transactions" AS "transaction"
          WHERE "transaction"."platform_id" = "platform"."id"
        )
        AND NOT EXISTS (
          SELECT 1 FROM "cash_flow_status" AS "status"
          WHERE "status"."platform_id" = "platform"."id"
        )
    `);
  }
}
