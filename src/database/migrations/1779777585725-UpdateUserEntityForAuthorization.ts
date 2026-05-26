import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateUserEntityForAuthorization1779777585725 implements MigrationInterface {
    name = 'UpdateUserEntityForAuthorization1779777585725'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Use IF EXISTS guards because UpdateSystemLogEntity (runs before this) may have already dropped some of these
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "FK_0921d1972cf861d568f5271cd85"`);
        await queryRunner.query(`ALTER TABLE "user_layout_history" DROP CONSTRAINT IF EXISTS "fk_user_layout_history_user"`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" DROP CONSTRAINT IF EXISTS "fk_user_layout_configs_user"`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" DROP CONSTRAINT IF EXISTS "uq_user_layout_configs_user_screen_scope"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "department_id"`);
        await queryRunner.query(`ALTER TABLE "user_layout_history" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "user_layout_history" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "permissions" ALTER COLUMN "description" DROP DEFAULT`);
        // department may have already been dropped (as enum) by UpdateSystemLogEntity — add varchar version if missing
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "department"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."users_department_enum"`);
        await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "department" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" ALTER COLUMN "layout" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`
            DO $$ BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_indexes
                    WHERE indexname = 'uq_user_layout_configs_user_screen_scope'
                ) THEN
                    CREATE UNIQUE INDEX "uq_user_layout_configs_user_screen_scope" ON "user_layout_configs" ("user_id", "screen_key", "scope_key") WHERE is_deleted = false;
                END IF;
            END $$;
        `);
        await queryRunner.query(`
            DO $$ BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint WHERE conname = 'FK_3adf290342606741336fc07140d'
                ) THEN
                    ALTER TABLE "user_layout_history" ADD CONSTRAINT "FK_3adf290342606741336fc07140d" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
                END IF;
            END $$;
        `);
        await queryRunner.query(`
            DO $$ BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint WHERE conname = 'FK_b3047c3ac5bf409c80b17a72355'
                ) THEN
                    ALTER TABLE "user_layout_configs" ADD CONSTRAINT "FK_b3047c3ac5bf409c80b17a72355" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
                END IF;
            END $$;
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_layout_configs" DROP CONSTRAINT "FK_b3047c3ac5bf409c80b17a72355"`);
        await queryRunner.query(`ALTER TABLE "user_layout_history" DROP CONSTRAINT "FK_3adf290342606741336fc07140d"`);
        await queryRunner.query(`DROP INDEX "public"."uq_user_layout_configs_user_screen_scope"`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" ALTER COLUMN "layout" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "department"`);
        await queryRunner.query(`CREATE TYPE "public"."users_department_enum" AS ENUM('MartketPlaces', 'Store', 'IT', 'Design')`);
        await queryRunner.query(`ALTER TABLE "users" ADD "department" "public"."users_department_enum" NOT NULL DEFAULT 'IT'`);
        await queryRunner.query(`ALTER TABLE "permissions" ALTER COLUMN "description" SET DEFAULT ''`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" DROP COLUMN "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" DROP COLUMN "is_deleted"`);
        await queryRunner.query(`ALTER TABLE "user_layout_history" DROP COLUMN "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "user_layout_history" DROP COLUMN "is_deleted"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "department_id" integer`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" ADD CONSTRAINT "uq_user_layout_configs_user_screen_scope" UNIQUE ("user_id", "screen_key", "scope_key")`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" ADD CONSTRAINT "fk_user_layout_configs_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_layout_history" ADD CONSTRAINT "fk_user_layout_history_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "FK_0921d1972cf861d568f5271cd85" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
