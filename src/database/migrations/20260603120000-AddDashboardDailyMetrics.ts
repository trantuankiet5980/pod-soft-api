import { MigrationInterface, QueryRunner } from "typeorm";

export class AddDashboardDailyMetrics20260603120000
  implements MigrationInterface
{
  name = "AddDashboardDailyMetrics20260603120000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "dashboard_daily_metrics" (
        "id" SERIAL NOT NULL,
        "metric_date" date NOT NULL,
        "platform_key" varchar(80) NOT NULL,
        "platform_name" varchar(120) NOT NULL,
        "order_count" integer NOT NULL DEFAULT 0,
        "revenue" numeric(15,2) NOT NULL DEFAULT 0,
        "refund_amount" numeric(15,2) NOT NULL DEFAULT 0,
        "product_cost" numeric(15,2) NOT NULL DEFAULT 0,
        "shipping_cost" numeric(15,2) NOT NULL DEFAULT 0,
        "allocated_ad_cost" numeric(15,2) NOT NULL DEFAULT 0,
        "recorded_ad_spend" numeric(15,2) NOT NULL DEFAULT 0,
        "payment_fee" numeric(15,2) NOT NULL DEFAULT 0,
        "app_fee" numeric(15,2) NOT NULL DEFAULT 0,
        "gross_profit" numeric(15,2) NOT NULL DEFAULT 0,
        "net_profit" numeric(15,2) NOT NULL DEFAULT 0,
        "refunded_orders" integer NOT NULL DEFAULT 0,
        "processing_orders" integer NOT NULL DEFAULT 0,
        "fulfilled_orders" integer NOT NULL DEFAULT 0,
        "issue_orders" integer NOT NULL DEFAULT 0,
        "qc_pending_orders" integer NOT NULL DEFAULT 0,
        "qc_failed_orders" integer NOT NULL DEFAULT 0,
        "last_calculated_at" timestamp with time zone NOT NULL DEFAULT now(),
        CONSTRAINT "PK_dashboard_daily_metrics_id" PRIMARY KEY ("id"),
        CONSTRAINT "uq_dashboard_daily_metrics_date_platform" UNIQUE ("metric_date", "platform_key")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_dashboard_daily_metrics_date"
      ON "dashboard_daily_metrics" ("metric_date")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_dashboard_daily_metrics_platform"
      ON "dashboard_daily_metrics" ("platform_key")
    `);

    await queryRunner.query(`
      INSERT INTO "cron_works" ("name", "cron_expression", "next_run_at")
      VALUES ('dashboard-daily-metrics', '*/15 * * * *', NOW())
      ON CONFLICT ("name") DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM "cron_works"
      WHERE "name" = 'dashboard-daily-metrics'
    `);

    await queryRunner.query(`
      DROP TABLE IF EXISTS "dashboard_daily_metrics"
    `);
  }
}
