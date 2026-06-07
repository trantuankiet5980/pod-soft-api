import { MigrationInterface, QueryRunner } from "typeorm";

export class ConsolidateAuditLogsIntoSystemLogs1780810000000
  implements MigrationInterface
{
  name = "ConsolidateAuditLogsIntoSystemLogs1780810000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "system_logs" ADD COLUMN IF NOT EXISTS "entity" character varying(100)`);
    await queryRunner.query(`ALTER TABLE "system_logs" ADD COLUMN IF NOT EXISTS "entity_id" character varying(100)`);
    await queryRunner.query(`ALTER TABLE "system_logs" ADD COLUMN IF NOT EXISTS "old_data" jsonb`);
    await queryRunner.query(`ALTER TABLE "system_logs" ADD COLUMN IF NOT EXISTS "new_data" jsonb`);
    await queryRunner.query(`ALTER TABLE "system_logs" ADD COLUMN IF NOT EXISTS "metadata" jsonb`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_system_logs_entity" ON "system_logs" ("entity", "entity_id")`);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF to_regclass('public.audit_logs') IS NOT NULL THEN
          INSERT INTO "system_logs" (
            "user_id",
            "module",
            "feature",
            "action",
            "entity",
            "entity_id",
            "old_data",
            "new_data",
            "metadata",
            "ip_address",
            "user_agent",
            "created_at"
          )
          SELECT
            "user_id",
            CASE
              WHEN "entity" = 'AttendanceRecord' THEN 'Employees'
              WHEN "entity" = 'Contract' THEN 'Employees'
              WHEN "entity" IN ('EmployeeAccessRole', 'EmployeeAccessGroup') THEN 'Users & Roles'
              ELSE 'Audit'
            END,
            CASE
              WHEN "entity" = 'AttendanceRecord' THEN 'Attendance'
              WHEN "entity" = 'Contract' THEN 'Contracts'
              WHEN "entity" = 'EmployeeAccessRole' THEN 'Employee Roles'
              WHEN "entity" = 'EmployeeAccessGroup' THEN 'Employee Groups'
              ELSE "entity"
            END,
            CONCAT("action", ' ', "entity"),
            "entity",
            "entity_id",
            "old_data",
            "new_data",
            jsonb_strip_nulls(jsonb_build_object(
              'source', 'audit_logs',
              'employeeId', "employee_id",
              'actorName', "actor_name"
            )),
            "ip_address",
            LEFT("user_agent", 255),
            "created_at"
          FROM "audit_logs";
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF to_regclass('public.rbac_audit_logs') IS NOT NULL THEN
          INSERT INTO "system_logs" (
            "user_id",
            "module",
            "feature",
            "action",
            "entity",
            "entity_id",
            "old_data",
            "new_data",
            "metadata",
            "ip_address",
            "user_agent",
            "created_at"
          )
          SELECT
            "user_id",
            'Users & Roles',
            'RBAC',
            "action",
            "entity_type",
            "entity_id",
            "old_value",
            "new_value",
            jsonb_strip_nulls(jsonb_build_object(
              'source', 'rbac_audit_logs',
              'reason', "reason"
            )),
            "ip_address",
            "user_agent",
            "created_at"
          FROM "rbac_audit_logs";
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF to_regclass('public.activity_logs') IS NOT NULL THEN
          INSERT INTO "system_logs" (
            "user_id",
            "module",
            "feature",
            "action",
            "entity",
            "entity_id",
            "metadata",
            "created_at"
          )
          SELECT
            "user_id",
            'Users & Roles',
            'Users',
            COALESCE("action_text", 'User activity'),
            'User',
            "user_id"::text,
            jsonb_build_object('source', 'activity_logs'),
            "created_at"
          FROM "activity_logs";
        END IF;
      END $$;
    `);

    await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rbac_audit_logs" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "activity_logs" CASCADE`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "activity_logs" (
        "id" SERIAL PRIMARY KEY,
        "user_id" integer,
        "action_text" text,
        "created_at" TIMESTAMP NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "rbac_audit_logs" (
        "id" SERIAL PRIMARY KEY,
        "user_id" integer,
        "action" character varying(80) NOT NULL,
        "entity_type" character varying(80) NOT NULL,
        "entity_id" character varying(80),
        "old_value" jsonb,
        "new_value" jsonb,
        "reason" character varying(500) NOT NULL DEFAULT '',
        "ip_address" character varying(45),
        "user_agent" character varying(255),
        "is_deleted" boolean NOT NULL DEFAULT false,
        "deleted_at" TIMESTAMP,
        "created_at" TIMESTAMP NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "audit_logs" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "user_id" integer,
        "employee_id" uuid,
        "action" character varying NOT NULL,
        "entity" character varying(100) NOT NULL,
        "entity_id" character varying(100),
        "old_data" jsonb,
        "new_data" jsonb,
        "ip_address" character varying(50),
        "user_agent" text,
        "actor_name" character varying(100),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "is_deleted" boolean NOT NULL DEFAULT false,
        "deleted_at" TIMESTAMP
      )
    `);
  }
}
