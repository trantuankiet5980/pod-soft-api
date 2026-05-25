import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateCronWorksTable1779505821017 implements MigrationInterface {
    name = 'CreateCronWorksTable1779505821017'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create table
        await queryRunner.query(`CREATE TABLE "cron_works" ("id" SERIAL NOT NULL, "name" character varying(255) NOT NULL, "cron_expression" character varying(100) NOT NULL, "status" character varying(50) NOT NULL DEFAULT 'idle', "retry_count" integer NOT NULL DEFAULT '0', "max_retries" integer NOT NULL DEFAULT '5', "run_count" integer NOT NULL DEFAULT '0', "max_runs" integer, "last_run_at" TIMESTAMP WITH TIME ZONE, "next_run_at" TIMESTAMP WITH TIME ZONE, "last_error_message" text, "last_error_stack" text, "deleted_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_9fc2c3df1aea69b9fd0119c04dc" UNIQUE ("name"), CONSTRAINT "PK_7d67b5f7dccb9b5fa73d5d277ce" PRIMARY KEY ("id"))`);
        
        // Create optimization index
        await queryRunner.query(`CREATE INDEX "idx_cron_works_next_run_status" ON "cron_works" ("next_run_at", "status") WHERE "deleted_at" IS NULL`);

        // Seed 4 core cron works with active initial scheduling (set next_run_at to NOW())
        await queryRunner.query(`
            INSERT INTO "cron_works" ("name", "cron_expression", "next_run_at") VALUES
            ('sync-teeinblue', '*/10 * * * *', NOW()),
            ('sync-shopify', '*/45 * * * *', NOW()),
            ('reconcile-daily', '0 2 * * *', NOW()),
            ('cash-flow-summary', '0 */2 * * *', NOW())
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "idx_cron_works_next_run_status"`);
        await queryRunner.query(`DROP TABLE "cron_works"`);
    }

}
