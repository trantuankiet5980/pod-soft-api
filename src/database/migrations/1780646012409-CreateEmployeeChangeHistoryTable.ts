import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateEmployeeChangeHistoryTable1780646012409 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "employee_change_history" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "employee_id" uuid NOT NULL,
        "action" character varying(20) NOT NULL DEFAULT 'UPDATE',
        "field_name" character varying(100) NOT NULL,
        "old_value" text,
        "new_value" text,
        "reason" text,
        "changed_by" integer,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "is_deleted" boolean NOT NULL DEFAULT false,
        "deleted_at" TIMESTAMP,
        CONSTRAINT "PK_employee_change_history_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`ALTER TABLE "employee_change_history" ADD COLUMN IF NOT EXISTS "action" character varying(20) NOT NULL DEFAULT 'UPDATE'`);
    await queryRunner.query(`ALTER TABLE "employee_change_history" ADD COLUMN IF NOT EXISTS "reason" text`);
    await queryRunner.query(`ALTER TABLE "employee_change_history" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false`);
    await queryRunner.query(`ALTER TABLE "employee_change_history" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);

    await this.addConstraintIfMissing(
      queryRunner,
      "FK_employee_change_history_employee_id",
      `ALTER TABLE "employee_change_history" ADD CONSTRAINT "FK_employee_change_history_employee_id" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await this.addConstraintIfMissing(
      queryRunner,
      "FK_employee_change_history_changed_by",
      `ALTER TABLE "employee_change_history" ADD CONSTRAINT "FK_employee_change_history_changed_by" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "employee_change_history" DROP CONSTRAINT IF EXISTS "FK_employee_change_history_changed_by"`);
    await queryRunner.query(`ALTER TABLE "employee_change_history" DROP CONSTRAINT IF EXISTS "FK_employee_change_history_employee_id"`);
    await queryRunner.query(`ALTER TABLE "employee_change_history" DROP COLUMN IF EXISTS "action"`);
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
