import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSoftDeleteFields1779760574045 implements MigrationInterface {
    name = 'AddSoftDeleteFields1779760574045'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "departments" ADD "is_deleted" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "departments" ADD "deleted_at" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" ADD "is_deleted" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" ADD "deleted_at" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "asset_assignments" DROP COLUMN "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" DROP COLUMN "is_deleted"`);
        await queryRunner.query(`ALTER TABLE "departments" DROP COLUMN "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "departments" DROP COLUMN "is_deleted"`);
    }

}
