import { MigrationInterface, QueryRunner } from "typeorm";

export class AddEmailAvatarToUsers1779354899177 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users"
            ADD COLUMN IF NOT EXISTS "email" varchar(100) UNIQUE,
            ADD COLUMN IF NOT EXISTS "avatar_url" text
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "users"
            DROP COLUMN IF EXISTS "email",
            DROP COLUMN IF EXISTS "avatar_url"
        `);
    }
}
