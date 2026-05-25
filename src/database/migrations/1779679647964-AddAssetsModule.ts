import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAssetsModule1779679647964 implements MigrationInterface {
    name = 'AddAssetsModule1779679647964'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "assets" DROP CONSTRAINT "FK_bfdc3fe63eb7269f4a286252641"`);
        await queryRunner.query(`ALTER TABLE "asset_categories" DROP CONSTRAINT "PK_d21442187e7b0237566389805a8"`);
        await queryRunner.query(`ALTER TABLE "asset_categories" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "asset_categories" ADD "id" SERIAL NOT NULL`);
        await queryRunner.query(`ALTER TABLE "asset_categories" ADD CONSTRAINT "PK_d21442187e7b0237566389805a8" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "asset_histories" DROP CONSTRAINT "FK_3c1986692704cd969742125ddf1"`);
        await queryRunner.query(`ALTER TABLE "asset_histories" DROP CONSTRAINT "PK_e704e6069e3df3d31959f5aa5b0"`);
        await queryRunner.query(`ALTER TABLE "asset_histories" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "asset_histories" ADD "id" SERIAL NOT NULL`);
        await queryRunner.query(`ALTER TABLE "asset_histories" ADD CONSTRAINT "PK_e704e6069e3df3d31959f5aa5b0" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "asset_histories" DROP COLUMN "asset_id"`);
        await queryRunner.query(`ALTER TABLE "asset_histories" ADD "asset_id" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "assets" DROP CONSTRAINT "PK_da96729a8b113377cfb6a62439c"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "assets" ADD "id" SERIAL NOT NULL`);
        await queryRunner.query(`ALTER TABLE "assets" ADD CONSTRAINT "PK_da96729a8b113377cfb6a62439c" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "assets" DROP COLUMN "category_id"`);
        await queryRunner.query(`ALTER TABLE "assets" ADD "category_id" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "asset_histories" ADD CONSTRAINT "FK_3c1986692704cd969742125ddf1" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "assets" ADD CONSTRAINT "FK_bfdc3fe63eb7269f4a286252641" FOREIGN KEY ("category_id") REFERENCES "asset_categories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "assets" DROP CONSTRAINT "FK_bfdc3fe63eb7269f4a286252641"`);
        await queryRunner.query(`ALTER TABLE "asset_histories" DROP CONSTRAINT "FK_3c1986692704cd969742125ddf1"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP COLUMN "category_id"`);
        await queryRunner.query(`ALTER TABLE "assets" ADD "category_id" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "assets" DROP CONSTRAINT "PK_da96729a8b113377cfb6a62439c"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "assets" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "assets" ADD CONSTRAINT "PK_da96729a8b113377cfb6a62439c" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "asset_histories" DROP COLUMN "asset_id"`);
        await queryRunner.query(`ALTER TABLE "asset_histories" ADD "asset_id" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "asset_histories" DROP CONSTRAINT "PK_e704e6069e3df3d31959f5aa5b0"`);
        await queryRunner.query(`ALTER TABLE "asset_histories" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "asset_histories" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "asset_histories" ADD CONSTRAINT "PK_e704e6069e3df3d31959f5aa5b0" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "asset_histories" ADD CONSTRAINT "FK_3c1986692704cd969742125ddf1" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "asset_categories" DROP CONSTRAINT "PK_d21442187e7b0237566389805a8"`);
        await queryRunner.query(`ALTER TABLE "asset_categories" DROP COLUMN "id"`);
        await queryRunner.query(`ALTER TABLE "asset_categories" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "asset_categories" ADD CONSTRAINT "PK_d21442187e7b0237566389805a8" PRIMARY KEY ("id")`);
        await queryRunner.query(`ALTER TABLE "assets" ADD CONSTRAINT "FK_bfdc3fe63eb7269f4a286252641" FOREIGN KEY ("category_id") REFERENCES "asset_categories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
