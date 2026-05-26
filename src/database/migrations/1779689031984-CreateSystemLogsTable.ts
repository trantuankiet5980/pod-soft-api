import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateSystemLogsTable1779689031984 implements MigrationInterface {
    name = 'CreateSystemLogsTable1779689031984'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "system_logs" ("id" SERIAL NOT NULL, "user_id" integer, "module" character varying(100) NOT NULL, "feature" character varying(100) NOT NULL, "action" character varying(255) NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_56861c4b9d16aa90259f4ce0a2c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_system_logs_created_at" ON "system_logs" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "idx_system_logs_module_feature" ON "system_logs" ("module", "feature") `);
        await queryRunner.query(`ALTER TABLE "system_logs" ADD CONSTRAINT "FK_a572427d16b851f8d9f1e8e7a36" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "system_logs" DROP CONSTRAINT "FK_a572427d16b851f8d9f1e8e7a36"`);
        await queryRunner.query(`DROP INDEX "public"."idx_system_logs_module_feature"`);
        await queryRunner.query(`DROP INDEX "public"."idx_system_logs_created_at"`);
        await queryRunner.query(`DROP TABLE "system_logs"`);
    }

}
