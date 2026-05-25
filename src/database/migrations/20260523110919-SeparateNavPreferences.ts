import { MigrationInterface, QueryRunner } from "typeorm";

export class SeparateNavPreferences20260523110919 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" ALTER COLUMN "nav_order" SET DEFAULT '{"manager": [], "employee": []}'::jsonb`);
        await queryRunner.query(`UPDATE "user_nav_preferences" SET "nav_order" = jsonb_build_object('manager', "nav_order", 'employee', '[]'::jsonb) WHERE jsonb_typeof("nav_order") = 'array'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" ALTER COLUMN "nav_order" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`UPDATE "user_nav_preferences" SET "nav_order" = "nav_order"->'manager' WHERE jsonb_typeof("nav_order") = 'object'`);
    }
}

