import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSoftDeleteToUserNavPreferences20260523132801 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" DROP COLUMN IF EXISTS "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" DROP COLUMN IF EXISTS "created_at"`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" DROP COLUMN IF EXISTS "is_deleted"`);
    }
}
