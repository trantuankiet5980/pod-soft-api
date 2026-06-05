import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateEmployeeChangeHistoryTable1780646012409 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "employee_change_history" ADD "action" varchar(20) DEFAULT 'UPDATE' NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "employee_change_history" DROP COLUMN "action"`);
    }

}
