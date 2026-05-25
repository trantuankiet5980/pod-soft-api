import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSoftDeleteToNavItems20260523132800 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "nav_items" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "nav_items" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "nav_items" DROP COLUMN IF EXISTS "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "nav_items" DROP COLUMN IF EXISTS "is_deleted"`);
    }
}
