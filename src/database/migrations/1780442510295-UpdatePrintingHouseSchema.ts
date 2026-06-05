import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdatePrintingHouseSchema1780442510295 implements MigrationInterface {
    name = 'UpdatePrintingHouseSchema1780442510295'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "printing_houses" ADD "logo_url" text`);
        await queryRunner.query(`ALTER TABLE "printing_houses" ADD "quality_rating" character varying(50) NOT NULL DEFAULT 'Medium'`);
        await queryRunner.query(`ALTER TABLE "printing_houses" ADD "shipping_countries" text`);
        await queryRunner.query(`ALTER TABLE "printing_houses" ADD "description" text`);
        await queryRunner.query(`ALTER TABLE "printing_houses" ADD "wallet_balance" numeric(15,2) NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" ALTER COLUMN "layout" SET DEFAULT '[]'::jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_layout_configs" ALTER COLUMN "layout" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "printing_houses" DROP COLUMN "wallet_balance"`);
        await queryRunner.query(`ALTER TABLE "printing_houses" DROP COLUMN "description"`);
        await queryRunner.query(`ALTER TABLE "printing_houses" DROP COLUMN "shipping_countries"`);
        await queryRunner.query(`ALTER TABLE "printing_houses" DROP COLUMN "quality_rating"`);
        await queryRunner.query(`ALTER TABLE "printing_houses" DROP COLUMN "logo_url"`);
    }

}
