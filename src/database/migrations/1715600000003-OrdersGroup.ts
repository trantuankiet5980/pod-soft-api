import { MigrationInterface, QueryRunner } from "typeorm";

export class OrdersGroup1715600000003 implements MigrationInterface {
    name = 'OrdersGroup1715600000003'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "platforms" (
                "id" SERIAL NOT NULL,
                "platform_name" varchar(50) NOT NULL,
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                CONSTRAINT "UQ_2a43924376b6de5238202d62bf8" UNIQUE ("platform_name"),
                CONSTRAINT "PK_6a3013b9468926955a507f3ea72" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "orders" (
                "id" SERIAL NOT NULL,
                "platform_id" integer,
                "order_code" varchar(100) NOT NULL,
                "order_date" date NOT NULL,
                "customer_name" varchar(255),
                "total_revenue" numeric(15,2) NOT NULL DEFAULT '0',
                "status" varchar(50) NOT NULL DEFAULT 'Processing',
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_platform_order" UNIQUE ("platform_id", "order_code"),
                CONSTRAINT "PK_710e2d4957aa5878dfe94e4ac2f" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "order_finances" (
                "order_id" integer NOT NULL,
                "base_cost" numeric(15,2) NOT NULL DEFAULT '0',
                "ads_cost" numeric(15,2) NOT NULL DEFAULT '0',
                "shipping_cost" numeric(15,2) NOT NULL DEFAULT '0',
                "other_cost" numeric(15,2) NOT NULL DEFAULT '0',
                "net_profit" numeric(15,2) NOT NULL DEFAULT '0',
                CONSTRAINT "PK_226b48db4b830d507d819d45468" PRIMARY KEY ("order_id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "accounts" (
                "id" SERIAL NOT NULL,
                "account_name" varchar(100),
                "account_type" varchar(50),
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                CONSTRAINT "PK_5a7a02c20412299d198e097a8fe" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "orders" ADD CONSTRAINT "FK_2862d2e1c0c6606a4b16259ce36" FOREIGN KEY ("platform_id") REFERENCES "platforms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "order_finances" ADD CONSTRAINT "FK_989808ed628dc86e74b8fb1b0a8" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_orders_main_filter" ON "orders" ("platform_id", "status", "order_date") WHERE is_deleted = false
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_orders_search_code" ON "orders" ("order_code") WHERE is_deleted = false
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_finances" DROP CONSTRAINT "FK_989808ed628dc86e74b8fb1b0a8"`);
        await queryRunner.query(`ALTER TABLE "orders" DROP CONSTRAINT "FK_2862d2e1c0c6606a4b16259ce36"`);
        await queryRunner.query(`DROP INDEX "idx_orders_search_code"`);
        await queryRunner.query(`DROP INDEX "idx_orders_main_filter"`);
        await queryRunner.query(`DROP TABLE "accounts"`);
        await queryRunner.query(`DROP TABLE "order_finances"`);
        await queryRunner.query(`DROP TABLE "orders"`);
        await queryRunner.query(`DROP TABLE "platforms"`);
    }
}
