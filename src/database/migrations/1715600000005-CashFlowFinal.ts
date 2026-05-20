import { MigrationInterface, QueryRunner } from "typeorm";

export class CashFlowFinal1715600000005 implements MigrationInterface {
  name = "CashFlowFinal1715600000005";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop old cash flow table and constraints
    await queryRunner.query(
      `ALTER TABLE "cash_flow_status" DROP CONSTRAINT "FK_d40fec7d18721516e8644558509"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cash_flow_status" DROP CONSTRAINT "FK_260dd04eefd20ecfcebc4d04847"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cash_flow_status" DROP CONSTRAINT "FK_cc1d17d59012aab7d988db25785"`,
    );
    await queryRunner.query(`DROP INDEX "idx_cash_flow_destination"`);
    await queryRunner.query(`DROP INDEX "idx_cash_flow_current_status"`);
    await queryRunner.query(`DROP TABLE "cash_flow_status"`);

    // Add currency column to accounts
    await queryRunner.query(`
        ALTER TABLE "accounts" ADD "currency" character varying(10) NOT NULL DEFAULT 'USD'
    `);

    // Create cash_flow_transactions table
    await queryRunner.query(`
        CREATE TABLE "cash_flow_transactions" (
            "id" SERIAL NOT NULL,
            "txn_code" character varying(50) NOT NULL,
            "platform_id" integer NOT NULL,
            "destination_account_id" integer,
            "amount" numeric(15,2) NOT NULL,
            "current_status" character varying(50) NOT NULL DEFAULT 'in_transit',
            "hold_type" character varying(50),
            "hold_reason" text,
            "eta" TIMESTAMP,
            "released_at" TIMESTAMP,
            "arrived_at" TIMESTAMP,
            "notes" text,
            "is_deleted" boolean NOT NULL DEFAULT false,
            "deleted_at" TIMESTAMP,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "UQ_12abc123" UNIQUE ("txn_code"),
            CONSTRAINT "PK_12xyz123" PRIMARY KEY ("id")
        )
    `);

    // Create daily_cash_summary table
    await queryRunner.query(`
        CREATE TABLE "daily_cash_summary" (
            "id" SERIAL NOT NULL,
            "summary_date" date NOT NULL,
            "total_cash_in" numeric(15,2) NOT NULL DEFAULT '0',
            "total_cash_out" numeric(15,2) NOT NULL DEFAULT '0',
            "available_balance" numeric(15,2) NOT NULL DEFAULT '0',
            "on_hold_balance" numeric(15,2) NOT NULL DEFAULT '0',
            "pending_payout" numeric(15,2) NOT NULL DEFAULT '0',
            "forecasted_payout" numeric(15,2) NOT NULL DEFAULT '0',
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "UQ_34def345" UNIQUE ("summary_date"),
            CONSTRAINT "PK_34uvw345" PRIMARY KEY ("id")
        )
    `);

    // Add Foreign Keys for cash_flow_transactions
    await queryRunner.query(`
        ALTER TABLE "cash_flow_transactions" ADD CONSTRAINT "FK_cft_platform" FOREIGN KEY ("platform_id") REFERENCES "platforms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
        ALTER TABLE "cash_flow_transactions" ADD CONSTRAINT "FK_cft_account" FOREIGN KEY ("destination_account_id") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    `);

    // Create Indexes
    await queryRunner.query(`
        CREATE INDEX "idx_txn_platform_status" ON "cash_flow_transactions" ("platform_id", "current_status") WHERE is_deleted = false
    `);
    await queryRunner.query(`
        CREATE INDEX "idx_txn_eta" ON "cash_flow_transactions" ("eta") WHERE is_deleted = false AND arrived_at IS NULL
    `);
    await queryRunner.query(`
        CREATE INDEX "idx_txn_arrived" ON "cash_flow_transactions" ("arrived_at") WHERE is_deleted = false
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes and constraints
    await queryRunner.query(`DROP INDEX "idx_txn_arrived"`);
    await queryRunner.query(`DROP INDEX "idx_txn_eta"`);
    await queryRunner.query(`DROP INDEX "idx_txn_platform_status"`);
    await queryRunner.query(
      `ALTER TABLE "cash_flow_transactions" DROP CONSTRAINT "FK_cft_account"`,
    );
    await queryRunner.query(
      `ALTER TABLE "cash_flow_transactions" DROP CONSTRAINT "FK_cft_platform"`,
    );

    // Drop tables
    await queryRunner.query(`DROP TABLE "daily_cash_summary"`);
    await queryRunner.query(`DROP TABLE "cash_flow_transactions"`);

    // Drop currency column
    await queryRunner.query(`ALTER TABLE "accounts" DROP COLUMN "currency"`);

    // Re-create old cash_flow_status
    await queryRunner.query(`
        CREATE TABLE "cash_flow_status" (
            "id" SERIAL NOT NULL,
            "order_id" integer,
            "platform_id" integer,
            "destination_account_id" integer,
            "amount_expected" numeric(15,2),
            "current_status" character varying(50),
            "hold_reason" text,
            "expected_payout_date" date,
            "is_deleted" boolean NOT NULL DEFAULT false,
            "deleted_at" TIMESTAMP,
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_7b309f4d76296fc9fbd8e08d132" PRIMARY KEY ("id")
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
        CREATE INDEX "idx_cash_flow_current_status" ON "cash_flow_status" ("current_status", "platform_id") WHERE is_deleted = false
    `);
    await queryRunner.query(`
        CREATE INDEX "idx_cash_flow_destination" ON "cash_flow_status" ("destination_account_id") WHERE is_deleted = false
    `);
  }
}
