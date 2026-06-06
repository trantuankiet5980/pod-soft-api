import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateEmployeeAndPositions1780634107592 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "positions" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "code" character varying(50) NOT NULL, "department_id" integer, "description" text, "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "is_deleted" boolean NOT NULL DEFAULT false, "deleted_at" TIMESTAMP, CONSTRAINT "UQ_positions_code" UNIQUE ("code"), CONSTRAINT "PK_positions_id" PRIMARY KEY ("id"))`);
        
        await queryRunner.query(`ALTER TABLE "employees" ADD "tax_code_old" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "employees" ADD "vehicle_plate" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "employees" ADD "school" character varying(200)`);
        await queryRunner.query(`ALTER TABLE "employees" ADD "major" character varying(200)`);
        await queryRunner.query(`ALTER TABLE "employees" ADD "resign_decision_no" character varying(100)`);

        await queryRunner.query(`ALTER TABLE "positions" ADD CONSTRAINT "FK_positions_department_id" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "employees" ADD CONSTRAINT "FK_employees_department_id" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "employees" ADD CONSTRAINT "FK_employees_position_id" FOREIGN KEY ("position_id") REFERENCES "positions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "employees" ADD CONSTRAINT "FK_employees_team_manager_id" FOREIGN KEY ("team_manager_id") REFERENCES "employees"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "employees" DROP CONSTRAINT "FK_employees_team_manager_id"`);
        await queryRunner.query(`ALTER TABLE "employees" DROP CONSTRAINT "FK_employees_position_id"`);
        await queryRunner.query(`ALTER TABLE "employees" DROP CONSTRAINT "FK_employees_department_id"`);
        await queryRunner.query(`ALTER TABLE "positions" DROP CONSTRAINT "FK_positions_department_id"`);

        await queryRunner.query(`ALTER TABLE "employees" DROP COLUMN "resign_decision_no"`);
        await queryRunner.query(`ALTER TABLE "employees" DROP COLUMN "major"`);
        await queryRunner.query(`ALTER TABLE "employees" DROP COLUMN "school"`);
        await queryRunner.query(`ALTER TABLE "employees" DROP COLUMN "vehicle_plate"`);
        await queryRunner.query(`ALTER TABLE "employees" DROP COLUMN "tax_code_old"`);

        await queryRunner.query(`DROP TABLE "positions"`);
    }
}
