import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateEmployeeAndPositions1780634107592 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "positions" (
        "id" SERIAL NOT NULL,
        "name" character varying(100) NOT NULL,
        "code" character varying(50) NOT NULL,
        "department_id" integer,
        "description" text,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "is_deleted" boolean NOT NULL DEFAULT false,
        "deleted_at" TIMESTAMP,
        CONSTRAINT "UQ_positions_code" UNIQUE ("code"),
        CONSTRAINT "PK_positions_id" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "employees" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "employee_code" character varying(50) NOT NULL,
        "user_id" integer,
        "full_name" character varying(100) NOT NULL,
        "name_no_accent" character varying(100),
        "gender" character varying(20) NOT NULL DEFAULT 'OTHER',
        "date_of_birth" date,
        "permanent_address" text,
        "current_address" text,
        "phone" character varying(20),
        "national_id" character varying(20),
        "national_id_date" date,
        "national_id_place" character varying(100),
        "department_id" integer,
        "position_id" integer,
        "team_manager_id" uuid,
        "job_description" text,
        "start_date" date,
        "resign_date" date,
        "status" character varying(30) NOT NULL DEFAULT 'PROBATION',
        "bank_account" character varying(50),
        "bank_branch" character varying(100),
        "tax_code" character varying(50),
        "insurance_code" character varying(50),
        "company_email" character varying(100),
        "personal_email" character varying(100),
        "hr_docs_submitted" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "tax_code_old" character varying(50),
        "vehicle_plate" character varying(20),
        "school" character varying(200),
        "major" character varying(200),
        "resign_decision_no" character varying(100),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "is_deleted" boolean NOT NULL DEFAULT false,
        "deleted_at" TIMESTAMP,
        CONSTRAINT "UQ_employees_employee_code" UNIQUE ("employee_code"),
        CONSTRAINT "PK_employees_id" PRIMARY KEY ("id")
      )
    `);

    await this.addColumnIfMissing(queryRunner, "employees", "tax_code_old", `"tax_code_old" character varying(50)`);
    await this.addColumnIfMissing(queryRunner, "employees", "vehicle_plate", `"vehicle_plate" character varying(20)`);
    await this.addColumnIfMissing(queryRunner, "employees", "school", `"school" character varying(200)`);
    await this.addColumnIfMissing(queryRunner, "employees", "major", `"major" character varying(200)`);
    await this.addColumnIfMissing(queryRunner, "employees", "resign_decision_no", `"resign_decision_no" character varying(100)`);
    await this.addColumnIfMissing(queryRunner, "employees", "is_deleted", `"is_deleted" boolean NOT NULL DEFAULT false`);
    await this.addColumnIfMissing(queryRunner, "employees", "deleted_at", `"deleted_at" TIMESTAMP`);

    await this.addConstraintIfMissing(
      queryRunner,
      "FK_positions_department_id",
      `ALTER TABLE "positions" ADD CONSTRAINT "FK_positions_department_id" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await this.addConstraintIfMissing(
      queryRunner,
      "FK_employees_user_id",
      `ALTER TABLE "employees" ADD CONSTRAINT "FK_employees_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
    await this.addConstraintIfMissing(
      queryRunner,
      "FK_employees_department_id",
      `ALTER TABLE "employees" ADD CONSTRAINT "FK_employees_department_id" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await this.addConstraintIfMissing(
      queryRunner,
      "FK_employees_position_id",
      `ALTER TABLE "employees" ADD CONSTRAINT "FK_employees_position_id" FOREIGN KEY ("position_id") REFERENCES "positions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await this.addConstraintIfMissing(
      queryRunner,
      "FK_employees_team_manager_id",
      `ALTER TABLE "employees" ADD CONSTRAINT "FK_employees_team_manager_id" FOREIGN KEY ("team_manager_id") REFERENCES "employees"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "employees" DROP CONSTRAINT IF EXISTS "FK_employees_team_manager_id"`);
    await queryRunner.query(`ALTER TABLE "employees" DROP CONSTRAINT IF EXISTS "FK_employees_position_id"`);
    await queryRunner.query(`ALTER TABLE "employees" DROP CONSTRAINT IF EXISTS "FK_employees_department_id"`);
    await queryRunner.query(`ALTER TABLE "employees" DROP CONSTRAINT IF EXISTS "FK_employees_user_id"`);
    await queryRunner.query(`ALTER TABLE "positions" DROP CONSTRAINT IF EXISTS "FK_positions_department_id"`);

    await queryRunner.query(`ALTER TABLE "employees" DROP COLUMN IF EXISTS "resign_decision_no"`);
    await queryRunner.query(`ALTER TABLE "employees" DROP COLUMN IF EXISTS "major"`);
    await queryRunner.query(`ALTER TABLE "employees" DROP COLUMN IF EXISTS "school"`);
    await queryRunner.query(`ALTER TABLE "employees" DROP COLUMN IF EXISTS "vehicle_plate"`);
    await queryRunner.query(`ALTER TABLE "employees" DROP COLUMN IF EXISTS "tax_code_old"`);

    await queryRunner.query(`DROP TABLE IF EXISTS "positions"`);
  }

  private async addColumnIfMissing(
    queryRunner: QueryRunner,
    tableName: string,
    columnName: string,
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
