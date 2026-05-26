import { MigrationInterface, QueryRunner } from "typeorm";

export class AlterSupervisorToRelation1779685054903 implements MigrationInterface {
    name = 'AlterSupervisorToRelation1779685054903'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" RENAME COLUMN "supervisor" TO "supervisor_id"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "supervisor_id"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "supervisor_id" integer`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "FK_9a1bf4d0601de6693fc9b31d7f5" FOREIGN KEY ("supervisor_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_9a1bf4d0601de6693fc9b31d7f5"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "supervisor_id"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "supervisor_id" character varying(100) NOT NULL DEFAULT ''`);
        await queryRunner.query(`ALTER TABLE "users" RENAME COLUMN "supervisor_id" TO "supervisor"`);
    }

}
