import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTaskActivityFields20260609160000 implements MigrationInterface {
    name = 'AddTaskActivityFields20260609160000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "task_activities" ADD "field_name" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "task_activities" ADD "old_value" text`);
        await queryRunner.query(`ALTER TABLE "task_activities" ADD "new_value" text`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "task_activities" DROP COLUMN "new_value"`);
        await queryRunner.query(`ALTER TABLE "task_activities" DROP COLUMN "old_value"`);
        await queryRunner.query(`ALTER TABLE "task_activities" DROP COLUMN "field_name"`);
    }
}
