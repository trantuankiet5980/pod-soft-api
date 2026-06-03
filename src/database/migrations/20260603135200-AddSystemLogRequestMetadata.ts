import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSystemLogRequestMetadata20260603135200 implements MigrationInterface {
  name = "AddSystemLogRequestMetadata20260603135200";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "system_logs" ADD COLUMN IF NOT EXISTS "ip_address" character varying(45)`,
    );
    await queryRunner.query(
      `ALTER TABLE "system_logs" ADD COLUMN IF NOT EXISTS "user_agent" character varying(255)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "system_logs" DROP COLUMN IF EXISTS "user_agent"`);
    await queryRunner.query(`ALTER TABLE "system_logs" DROP COLUMN IF EXISTS "ip_address"`);
  }
}
