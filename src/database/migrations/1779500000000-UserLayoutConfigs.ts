import { MigrationInterface, QueryRunner } from "typeorm";

export class UserLayoutConfigs1779500000000 implements MigrationInterface {
  name = "UserLayoutConfigs1779500000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);
    await queryRunner.query(`
      CREATE TABLE "user_layout_configs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" integer NOT NULL,
        "screen_key" character varying(80) NOT NULL,
        "scope_key" character varying(80) NOT NULL DEFAULT 'default',
        "layout" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "meta" jsonb,
        "version" integer NOT NULL DEFAULT 1,
        "is_deleted" boolean NOT NULL DEFAULT false,
        "deleted_at" TIMESTAMP,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "pk_user_layout_configs" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "uq_user_layout_configs_user_screen_scope"
      ON "user_layout_configs" ("user_id", "screen_key", "scope_key")
      WHERE is_deleted = false
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_user_layout_configs_user_screen"
      ON "user_layout_configs" ("user_id", "screen_key")
    `);
    await queryRunner.query(`
      ALTER TABLE "user_layout_configs"
      ADD CONSTRAINT "fk_user_layout_configs_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);

    await queryRunner.query(`
      CREATE TABLE "user_layout_history" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" integer NOT NULL,
        "screen_key" character varying(80) NOT NULL,
        "scope_key" character varying(80) NOT NULL DEFAULT 'default',
        "layout_snapshot" jsonb NOT NULL,
        "changed_by" character varying(50) NOT NULL DEFAULT 'user',
        "is_deleted" boolean NOT NULL DEFAULT false,
        "deleted_at" TIMESTAMP,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "pk_user_layout_history" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_user_layout_history_user_screen_created"
      ON "user_layout_history" ("user_id", "screen_key", "created_at" DESC)
    `);
    await queryRunner.query(`
      ALTER TABLE "user_layout_history"
      ADD CONSTRAINT "fk_user_layout_history_user"
      FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "user_layout_history"
      DROP CONSTRAINT "fk_user_layout_history_user"
    `);
    await queryRunner.query(`
      ALTER TABLE "user_layout_configs"
      DROP CONSTRAINT "fk_user_layout_configs_user"
    `);
    await queryRunner.query(`
      DROP INDEX "idx_user_layout_history_user_screen_created"
    `);
    await queryRunner.query(`DROP TABLE "user_layout_history"`);
    await queryRunner.query(`
      DROP INDEX "uq_user_layout_configs_user_screen_scope"
    `);
    await queryRunner.query(`
      DROP INDEX "idx_user_layout_configs_user_screen"
    `);
    await queryRunner.query(`DROP TABLE "user_layout_configs"`);
  }
}
