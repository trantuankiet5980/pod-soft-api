import { MigrationInterface, QueryRunner } from "typeorm";

export class AddIsCoverToTaskAttachments1780908713999 implements MigrationInterface {
    name = 'AddIsCoverToTaskAttachments1780908713999'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "order_finances" DROP CONSTRAINT "FK_order_finances_order_id"`);
        await queryRunner.query(`ALTER TABLE "order_items" DROP CONSTRAINT "FK_order_items_order_id"`);
        await queryRunner.query(`ALTER TABLE "nav_items" DROP CONSTRAINT "FK_nav_items_section_key"`);
        await queryRunner.query(`ALTER TABLE "employee_change_history" DROP CONSTRAINT "FK_f1916f2fe679d2d749053d82d6e"`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" DROP CONSTRAINT "FK_asset_assignments_department_id"`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" DROP CONSTRAINT "FK_asset_assignments_user_id"`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" DROP CONSTRAINT "FK_asset_assignments_asset_item_id"`);
        await queryRunner.query(`ALTER TABLE "asset_histories" DROP CONSTRAINT "FK_asset_histories_user_id"`);
        await queryRunner.query(`ALTER TABLE "asset_histories" DROP CONSTRAINT "FK_asset_histories_asset_item_id"`);
        await queryRunner.query(`ALTER TABLE "asset_items" DROP CONSTRAINT "FK_asset_items_asset_id"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP CONSTRAINT "FK_assets_subcategory_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_system_logs_entity"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_nav_items_section_key"`);
        await queryRunner.query(`ALTER TABLE "employee_change_history" DROP COLUMN "reason"`);
        await queryRunner.query(`ALTER TABLE "task_attachments" ADD "is_cover" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" ALTER COLUMN "nav_order" SET DEFAULT '{"manager":[],"employee":[],"global":[]}'`);
        await queryRunner.query(`ALTER TABLE "supplier_sku_costs" ALTER COLUMN "image_url" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "user_layout_configs" ALTER COLUMN "layout" SET DEFAULT '[]'::jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_layout_configs" ALTER COLUMN "layout" SET DEFAULT '[]'`);
        await queryRunner.query(`ALTER TABLE "supplier_sku_costs" ALTER COLUMN "image_url" SET DEFAULT NULL`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" ALTER COLUMN "nav_order" SET DEFAULT '{"manager": [], "employee": []}'`);
        await queryRunner.query(`ALTER TABLE "task_attachments" DROP COLUMN "is_cover"`);
        await queryRunner.query(`ALTER TABLE "employee_change_history" ADD "reason" text`);
        await queryRunner.query(`CREATE INDEX "IDX_nav_items_section_key" ON "nav_items" ("section_key") `);
        await queryRunner.query(`CREATE INDEX "idx_system_logs_entity" ON "system_logs" ("entity", "entity_id") `);
        await queryRunner.query(`ALTER TABLE "assets" ADD CONSTRAINT "FK_assets_subcategory_id" FOREIGN KEY ("subcategory_id") REFERENCES "asset_subcategories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "asset_items" ADD CONSTRAINT "FK_asset_items_asset_id" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "asset_histories" ADD CONSTRAINT "FK_asset_histories_asset_item_id" FOREIGN KEY ("asset_item_id") REFERENCES "asset_items"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "asset_histories" ADD CONSTRAINT "FK_asset_histories_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" ADD CONSTRAINT "FK_asset_assignments_asset_item_id" FOREIGN KEY ("asset_item_id") REFERENCES "asset_items"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" ADD CONSTRAINT "FK_asset_assignments_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" ADD CONSTRAINT "FK_asset_assignments_department_id" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "employee_change_history" ADD CONSTRAINT "FK_f1916f2fe679d2d749053d82d6e" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "nav_items" ADD CONSTRAINT "FK_nav_items_section_key" FOREIGN KEY ("section_key") REFERENCES "nav_sections"("key") ON DELETE SET NULL ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "order_items" ADD CONSTRAINT "FK_order_items_order_id" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "order_finances" ADD CONSTRAINT "FK_order_finances_order_id" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
