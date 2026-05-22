import { MigrationInterface, QueryRunner } from "typeorm";

export class FixAddEmailAvatarColumns1779419015164 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check and add email column if it doesn't exist
        const emailExists = await queryRunner.query(`
            SELECT column_name FROM information_schema.columns
            WHERE table_name = 'users' AND column_name = 'email'
        `);
        if (!emailExists || emailExists.length === 0) {
            await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "email" varchar(100)`);
            await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "UQ_users_email" UNIQUE ("email")`);
        }

        // Check and add avatar_url column if it doesn't exist
        const avatarExists = await queryRunner.query(`
            SELECT column_name FROM information_schema.columns
            WHERE table_name = 'users' AND column_name = 'avatar_url'
        `);
        if (!avatarExists || avatarExists.length === 0) {
            await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "avatar_url" text`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "avatar_url"`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "UQ_users_email"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "email"`);
    }
}
