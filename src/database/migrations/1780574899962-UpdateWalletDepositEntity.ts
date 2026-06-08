import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateWalletDepositEntity1780574899962 implements MigrationInterface {
    name = 'UpdateWalletDepositEntity1780574899962'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "wallet_deposits" (
                "id" SERIAL NOT NULL,
                "printing_house_id" integer NOT NULL,
                "amount" numeric(15,2) NOT NULL DEFAULT 0,
                "notes" text,
                "created_by_id" integer,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "deposit_date" TIMESTAMP,
                "edit_reason" text,
                "updated_by_id" integer,
                "updated_at" TIMESTAMP DEFAULT now(),
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                CONSTRAINT "PK_wallet_deposits_id" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" DROP CONSTRAINT IF EXISTS "FK_wd_created_by"`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" DROP CONSTRAINT IF EXISTS "FK_wd_printing_house"`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "wallet_deposits" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`);
        await this.addForeignKeyIfMissing(
            queryRunner,
            "FK_de758333f0698f98a7e556850b7",
            `"printing_house_id"`,
            `"printing_houses"("id")`,
        );
        await this.addForeignKeyIfMissing(
            queryRunner,
            "FK_aa0c16c5ed101dbc2d197bcee1c",
            `"created_by_id"`,
            `"users"("id")`,
        );
        await this.addForeignKeyIfMissing(
            queryRunner,
            "FK_918ef071b703231956c969f5d6d",
            `"updated_by_id"`,
            `"users"("id")`,
        );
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

    private async addForeignKeyIfMissing(
        queryRunner: QueryRunner,
        constraintName: string,
        columnSql: string,
        referenceSql: string,
    ): Promise<void> {
        await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_constraint
                    WHERE conname = '${constraintName}'
                ) THEN
                    ALTER TABLE "wallet_deposits"
                    ADD CONSTRAINT "${constraintName}"
                    FOREIGN KEY (${columnSql})
                    REFERENCES ${referenceSql}
                    ON DELETE NO ACTION
                    ON UPDATE NO ACTION;
                END IF;
            END
            $$;
        `);
    }
}
