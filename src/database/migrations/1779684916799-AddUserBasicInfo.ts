import { MigrationInterface, QueryRunner } from "typeorm";

export class AddUserBasicInfo1779684916799 implements MigrationInterface {
    name = 'AddUserBasicInfo1779684916799'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "date_of_birth" date`);
        await queryRunner.query(`ALTER TABLE "users" ADD "address" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" ADD "citizen_id" character varying(20) NOT NULL DEFAULT ''`);
        await queryRunner.query(`CREATE TYPE "public"."users_department_enum" AS ENUM('MartketPlaces', 'Store', 'IT', 'Design')`);
        await queryRunner.query(`ALTER TABLE "users" ADD "department" "public"."users_department_enum" NOT NULL DEFAULT 'IT'`);
        await queryRunner.query(`ALTER TABLE "users" ADD "position" character varying(100) NOT NULL DEFAULT ''`);
        await queryRunner.query(`ALTER TABLE "users" ADD "supervisor" character varying(100) NOT NULL DEFAULT ''`);
        await queryRunner.query(`ALTER TABLE "nav_items" ALTER COLUMN "view" DROP DEFAULT`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "nav_items" ALTER COLUMN "view" SET DEFAULT 'STAFF'`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "supervisor"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "position"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "department"`);
        await queryRunner.query(`DROP TYPE "public"."users_department_enum"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "citizen_id"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "address"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "date_of_birth"`);
    }

}
