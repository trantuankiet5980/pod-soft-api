import { MigrationInterface, QueryRunner } from "typeorm";

export class AdSpends1715600000007 implements MigrationInterface {
  name = "AdSpends1715600000007";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "ad_spends" (
        "id" SERIAL NOT NULL,
        "spend_date" date NOT NULL,
        "channel" varchar(100) NOT NULL,
        "platform" varchar(100),
        "store" varchar(100),
        "campaign_id" varchar(255),
        "amount" numeric(15,2) NOT NULL DEFAULT '0',
        "currency" varchar(10) NOT NULL DEFAULT 'USD',
        "note" text,
        "source" varchar(50) NOT NULL DEFAULT 'manual',
        "raw_source" jsonb,
        "is_deleted" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        CONSTRAINT "PK_ad_spends" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `ALTER TABLE "ad_spends" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false`,
    );

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_ad_spends_spend_date" ON "ad_spends" ("spend_date")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_ad_spends_channel" ON "ad_spends" ("channel")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_ad_spends_platform" ON "ad_spends" ("platform")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_ad_spends_platform"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_ad_spends_channel"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_ad_spends_spend_date"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "ad_spends"`);
  }
}
