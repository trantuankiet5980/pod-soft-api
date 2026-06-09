import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSoftDeleteToTaskActivity1781013535291 implements MigrationInterface {
    name = 'AddSoftDeleteToTaskActivity1781013535291'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "supplier_sku_costs" DROP CONSTRAINT "fk_44c0c56909d4b45741502afe6b0"`);
        await queryRunner.query(`ALTER TABLE "import_history" DROP CONSTRAINT "fk_1c26cbc4da062b1b4783c166e5d"`);
        await queryRunner.query(`DROP INDEX "public"."idx_supplier_sku_costs_printing_house_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_import_history_printing_house_id"`);
        await queryRunner.query(`ALTER TABLE "supplier_sku_costs" DROP COLUMN "printing_house_id"`);
        await queryRunner.query(`ALTER TABLE "platforms" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "platforms" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "platforms" DROP COLUMN "is_active"`);
        await queryRunner.query(`ALTER TABLE "platforms" DROP COLUMN "name"`);
        await queryRunner.query(`ALTER TABLE "platforms" DROP COLUMN "code"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "image_source"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "teeinblue_design_url"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "teeinblue_customization_image_url"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "shopify_variant_image_url"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "display_image_url"`);
        await queryRunner.query(`ALTER TABLE "import_history" DROP COLUMN "printing_house_id"`);
        await queryRunner.query(`ALTER TABLE "cron_works" DROP COLUMN "last_success_at"`);
        await queryRunner.query(`ALTER TABLE "cron_works" DROP COLUMN "last_heartbeat_at"`);
        await queryRunner.query(`ALTER TABLE "task_activities" ADD "is_deleted" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "task_activities" ADD "deleted_at" TIMESTAMP`);
        await queryRunner.query(`DROP INDEX "public"."idx_order_items_platform_line"`);
        await queryRunner.query(`DROP INDEX "public"."idx_order_items_shopify_line"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "shopify_line_item_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "shopify_line_item_id" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "platform_line_item_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "platform_line_item_id" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "teeinblue_line_item_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "teeinblue_line_item_id" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "campaign_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "campaign_id" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "customization_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "customization_id" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "variant_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "variant_id" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "color"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "color" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "size"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "size" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" ALTER COLUMN "layout" SET DEFAULT '[]'::jsonb`);
        await queryRunner.query(`CREATE INDEX "idx_order_items_platform_line" ON "order_items" ("order_id", "platform_line_item_id") WHERE platform_line_item_id IS NOT NULL`);
        await queryRunner.query(`CREATE INDEX "idx_order_items_shopify_line" ON "order_items" ("shopify_line_item_id") WHERE shopify_line_item_id IS NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_order_items_shopify_line"`);
        await queryRunner.query(`DROP INDEX "public"."idx_order_items_platform_line"`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" ALTER COLUMN "layout" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "size"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "size" text`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "color"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "color" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "variant_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "variant_id" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "customization_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "customization_id" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "campaign_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "campaign_id" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "teeinblue_line_item_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "teeinblue_line_item_id" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "platform_line_item_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "platform_line_item_id" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP COLUMN "shopify_line_item_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "shopify_line_item_id" character varying(255)`);
        await queryRunner.query(`CREATE INDEX "idx_order_items_shopify_line" ON "order_items" ("shopify_line_item_id") WHERE (shopify_line_item_id IS NOT NULL)`);
        await queryRunner.query(`CREATE INDEX "idx_order_items_platform_line" ON "order_items" ("order_id", "platform_line_item_id") WHERE (platform_line_item_id IS NOT NULL)`);
        await queryRunner.query(`ALTER TABLE "task_activities" DROP COLUMN "deleted_at"`);
        await queryRunner.query(`ALTER TABLE "task_activities" DROP COLUMN "is_deleted"`);
        await queryRunner.query(`ALTER TABLE "cron_works" ADD "last_heartbeat_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "cron_works" ADD "last_success_at" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "import_history" ADD "printing_house_id" integer`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "display_image_url" text`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "shopify_variant_image_url" text`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "teeinblue_customization_image_url" text`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "teeinblue_design_url" text`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD "image_source" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "platforms" ADD "code" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "platforms" ADD "name" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "platforms" ADD "is_active" boolean NOT NULL DEFAULT true`);
        await queryRunner.query(`ALTER TABLE "platforms" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "platforms" ADD "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "supplier_sku_costs" ADD "printing_house_id" integer`);
        await queryRunner.query(`CREATE INDEX "idx_import_history_printing_house_id" ON "import_history" ("printing_house_id") `);
        await queryRunner.query(`CREATE INDEX "idx_supplier_sku_costs_printing_house_id" ON "supplier_sku_costs" ("printing_house_id") `);
        await queryRunner.query(`ALTER TABLE "import_history" ADD CONSTRAINT "fk_1c26cbc4da062b1b4783c166e5d" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "supplier_sku_costs" ADD CONSTRAINT "fk_44c0c56909d4b45741502afe6b0" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

}
