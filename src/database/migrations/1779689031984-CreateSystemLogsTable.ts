import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateSystemLogsTable1779689031984 implements MigrationInterface {
    name = 'CreateSystemLogsTable1779689031984'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_9a1bf4d0601de6693fc9b31d7f5"`);
        await queryRunner.query(`CREATE TABLE "system_logs" ("id" SERIAL NOT NULL, "user_id" integer, "module" character varying(100) NOT NULL, "feature" character varying(100) NOT NULL, "action" character varying(255) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_56861c4b9d16aa90259f4ce0a2c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_system_logs_created_at" ON "system_logs" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "idx_system_logs_module_feature" ON "system_logs" ("module", "feature") `);
        await queryRunner.query(`ALTER TABLE "permissions" DROP COLUMN "description"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "date_of_birth"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "department"`);
        await queryRunner.query(`DROP TYPE "public"."users_department_enum"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "supervisor_id"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "address"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "citizen_id"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "position"`);
        await queryRunner.query(`ALTER TABLE "system_logs" ADD CONSTRAINT "FK_a572427d16b851f8d9f1e8e7a36" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "system_logs" DROP CONSTRAINT "FK_a572427d16b851f8d9f1e8e7a36"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "position" character varying(100) NOT NULL DEFAULT ''`);
        await queryRunner.query(`ALTER TABLE "users" ADD "citizen_id" character varying(20) NOT NULL DEFAULT ''`);
        await queryRunner.query(`ALTER TABLE "users" ADD "address" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" ADD "supervisor_id" integer`);
        await queryRunner.query(`CREATE TYPE "public"."users_department_enum" AS ENUM('MartketPlaces', 'Store', 'IT', 'Design')`);
        await queryRunner.query(`ALTER TABLE "users" ADD "department" "public"."users_department_enum" NOT NULL DEFAULT 'IT'`);
        await queryRunner.query(`ALTER TABLE "users" ADD "date_of_birth" date`);
        await queryRunner.query(`ALTER TABLE "permissions" ADD "description" character varying(255) NOT NULL`);
        await queryRunner.query(`DROP INDEX "public"."idx_system_logs_module_feature"`);
        await queryRunner.query(`DROP INDEX "public"."idx_system_logs_created_at"`);
        await queryRunner.query(`DROP TABLE "system_logs"`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "FK_9a1bf4d0601de6693fc9b31d7f5" FOREIGN KEY ("supervisor_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
