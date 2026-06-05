import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateWalletDepositEntity1780574899962 implements MigrationInterface {
    name = 'UpdateWalletDepositEntity1780574899962'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "wallet_deposits" DROP CONSTRAINT "FK_wd_created_by"`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" DROP CONSTRAINT "FK_wd_printing_house"`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" ADD "is_deleted" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" ADD "deleted_at" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" ADD CONSTRAINT "FK_de758333f0698f98a7e556850b7" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" ADD CONSTRAINT "FK_aa0c16c5ed101dbc2d197bcee1c" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" ADD CONSTRAINT "FK_918ef071b703231956c969f5d6d" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "wallet_deposits" DROP CONSTRAINT "FK_918ef071b703231956c969f5d6d"`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" DROP CONSTRAINT "FK_aa0c16c5ed101dbc2d197bcee1c"`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" DROP CONSTRAINT "FK_de758333f0698f98a7e556850b7"`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" DROP COLUMN "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" DROP COLUMN "is_deleted"`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" ADD CONSTRAINT "FK_wd_printing_house" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" ADD CONSTRAINT "FK_wd_created_by" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
