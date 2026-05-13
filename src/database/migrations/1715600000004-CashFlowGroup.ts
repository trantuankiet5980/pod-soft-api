import { MigrationInterface, QueryRunner } from "typeorm";

export class CashFlowGroup1715600000004 implements MigrationInterface {
    name = 'CashFlowGroup1715600000004'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "cash_flow_status" (
                "id" SERIAL NOT NULL,
                "order_id" integer,
                "platform_id" integer,
                "destination_account_id" integer,
                "amount_expected" numeric(15,2),
                "current_status" varchar(50),
                "hold_reason" text,
                "expected_payout_date" date,
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_7b309f4d76296fc9fbd8e08d132" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "import_history" (
                "id" SERIAL NOT NULL,
                "file_name" varchar(255),
                "upload_date" TIMESTAMP NOT NULL DEFAULT now(),
                "uploaded_by" integer,
                "status" varchar(20),
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                CONSTRAINT "PK_df0a5e2f5e3ce4eb78913b71c22" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "cash_flow_status" ADD CONSTRAINT "FK_cc1d17d59012aab7d988db25785" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "cash_flow_status" ADD CONSTRAINT "FK_260dd04eefd20ecfcebc4d04847" FOREIGN KEY ("platform_id") REFERENCES "platforms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "cash_flow_status" ADD CONSTRAINT "FK_d40fec7d18721516e8644558509" FOREIGN KEY ("destination_account_id") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "import_history" ADD CONSTRAINT "FK_dcd8fb1e8ff60d267fba0b9685a" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_cash_flow_current_status" ON "cash_flow_status" ("current_status", "platform_id") WHERE is_deleted = false
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_cash_flow_destination" ON "cash_flow_status" ("destination_account_id") WHERE is_deleted = false
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "import_history" DROP CONSTRAINT "FK_dcd8fb1e8ff60d267fba0b9685a"`);
        await queryRunner.query(`ALTER TABLE "cash_flow_status" DROP CONSTRAINT "FK_d40fec7d18721516e8644558509"`);
        await queryRunner.query(`ALTER TABLE "cash_flow_status" DROP CONSTRAINT "FK_260dd04eefd20ecfcebc4d04847"`);
        await queryRunner.query(`ALTER TABLE "cash_flow_status" DROP CONSTRAINT "FK_cc1d17d59012aab7d988db25785"`);
        await queryRunner.query(`DROP INDEX "idx_cash_flow_destination"`);
        await queryRunner.query(`DROP INDEX "idx_cash_flow_current_status"`);
        await queryRunner.query(`DROP TABLE "import_history"`);
        await queryRunner.query(`DROP TABLE "cash_flow_status"`);
    }
}
