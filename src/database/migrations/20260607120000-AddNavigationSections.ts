import { MigrationInterface, QueryRunner } from "typeorm";

export class AddNavigationSections20260607120000 implements MigrationInterface {
  name = "AddNavigationSections20260607120000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "nav_sections" (
        "id" SERIAL NOT NULL,
        "key" character varying(80) NOT NULL,
        "label" character varying(120) NOT NULL,
        "view" character varying(20) NOT NULL DEFAULT 'global',
        "accent_color" character varying(32) NOT NULL DEFAULT '#f59e0b',
        "position" integer NOT NULL DEFAULT 0,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_nav_sections_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_nav_sections_key" UNIQUE ("key")
      )
    `);

    await queryRunner.query(`
      ALTER TABLE "nav_items"
      ADD COLUMN IF NOT EXISTS "section_key" character varying(80)
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_nav_items_section_key"
      ON "nav_items" ("section_key")
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM information_schema.table_constraints
          WHERE constraint_name = 'FK_nav_items_section_key'
        ) THEN
          ALTER TABLE "nav_items"
          ADD CONSTRAINT "FK_nav_items_section_key"
          FOREIGN KEY ("section_key") REFERENCES "nav_sections"("key")
          ON UPDATE CASCADE ON DELETE SET NULL;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      INSERT INTO "nav_sections" ("key", "label", "view", "accent_color", "position", "is_active")
      VALUES
        ('overview', 'OVERVIEW', 'global', '#f59e0b', 0, true),
        ('business', 'BUSINESS', 'global', '#f59e0b', 1, true),
        ('management', 'MANAGEMENT', 'global', '#f59e0b', 2, true),
        ('security', 'SECURITY', 'global', '#f59e0b', 3, true)
      ON CONFLICT ("key") DO UPDATE
      SET
        "label" = EXCLUDED."label",
        "view" = EXCLUDED."view",
        "accent_color" = EXCLUDED."accent_color",
        "position" = EXCLUDED."position",
        "is_active" = EXCLUDED."is_active",
        "updated_at" = now()
    `);

    await queryRunner.query(`
      UPDATE "nav_items"
      SET "section_key" = CASE
        WHEN "key" IN ('dashboard', 'orders-config', 'operations', 'cost-center') THEN 'overview'
        WHEN "key" IN ('orders', 'pnl-config', 'pnl', 'transactions', 'cashflow') THEN 'business'
        WHEN "key" IN ('printing-houses', 'printing-house-manager', 'assets', 'assets-type', 'my-account', 'employee-manager', 'hrm') THEN 'management'
        WHEN "key" IN ('authorization', 'settings') THEN 'security'
        ELSE COALESCE(NULLIF("section_key", ''), 'management')
      END
      WHERE "section_key" IS NULL OR "section_key" = ''
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "nav_items" DROP CONSTRAINT IF EXISTS "FK_nav_items_section_key"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_nav_items_section_key"`);
    await queryRunner.query(`ALTER TABLE "nav_items" DROP COLUMN IF EXISTS "section_key"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "nav_sections"`);
  }
}
