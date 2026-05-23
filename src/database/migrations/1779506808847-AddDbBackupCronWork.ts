import { MigrationInterface, QueryRunner } from "typeorm";

export class AddDbBackupCronWork1779506808847 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            INSERT INTO "cron_works" ("name", "cron_expression", "next_run_at")
            VALUES ('db-backup', '0 */12 * * *', NOW())
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DELETE FROM "cron_works" WHERE "name" = 'db-backup'
        `);
    }

}
