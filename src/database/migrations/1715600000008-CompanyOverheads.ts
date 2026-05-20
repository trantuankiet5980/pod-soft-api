import { MigrationInterface, QueryRunner } from "typeorm";

export class CompanyOverheads1715600000008 implements MigrationInterface {
  name = "CompanyOverheads1715600000008";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "company_overheads" (
        "id" SERIAL NOT NULL,
        "overhead_date" date NOT NULL,
        "platform" varchar(100),
        "amount" numeric(15,2) NOT NULL DEFAULT '0',
        "currency" varchar(10) NOT NULL DEFAULT 'USD',
        "note" text,
        "source" varchar(50) NOT NULL DEFAULT 'manual',
        "raw_source" jsonb,
        "is_deleted" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        CONSTRAINT "PK_company_overheads" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_company_overheads_overhead_date" ON "company_overheads" ("overhead_date")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_company_overheads_platform" ON "company_overheads" ("platform")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_company_overheads_platform"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "idx_company_overheads_overhead_date"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "company_overheads"`);
  }
}
