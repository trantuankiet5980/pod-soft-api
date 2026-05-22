import { MigrationInterface, QueryRunner } from "typeorm";

export class ForceAddEmailAvatarToPublicUsers1779420512208 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check specifically in public schema
        const emailExists = await queryRunner.query(`
            SELECT column_name 
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'users' 
              AND column_name = 'email'
        `);

        if (!emailExists || emailExists.length === 0) {
            await queryRunner.query(`ALTER TABLE "public"."users" ADD COLUMN "email" varchar(100)`);
        }

        // Add UNIQUE constraint if not exists
        const uniqueExists = await queryRunner.query(`
            SELECT constraint_name
            FROM information_schema.table_constraints
            WHERE table_schema = 'public'
              AND table_name = 'users'
              AND constraint_name = 'UQ_users_email'
        `);
        if (!uniqueExists || uniqueExists.length === 0) {
            await queryRunner.query(`ALTER TABLE "public"."users" ADD CONSTRAINT "UQ_users_email" UNIQUE ("email")`);
        }

        // avatar_url column
        const avatarExists = await queryRunner.query(`
            SELECT column_name 
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'users' 
              AND column_name = 'avatar_url'
        `);
        if (!avatarExists || avatarExists.length === 0) {
            await queryRunner.query(`ALTER TABLE "public"."users" ADD COLUMN "avatar_url" text`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "public"."users" DROP CONSTRAINT IF EXISTS "UQ_users_email"`);
        await queryRunner.query(`ALTER TABLE "public"."users" DROP COLUMN IF EXISTS "email"`);
        await queryRunner.query(`ALTER TABLE "public"."users" DROP COLUMN IF EXISTS "avatar_url"`);
    }
}
