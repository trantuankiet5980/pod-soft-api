import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPermissionDescription1779680599082 implements MigrationInterface {
    name = 'AddPermissionDescription1779680599082'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" DROP CONSTRAINT "user_nav_preferences_user_id_fkey"`);
        // Temporarily add column with default so we don't fail on existing rows
        await queryRunner.query(`ALTER TABLE "permissions" ADD "description" character varying(255) NOT NULL DEFAULT ''`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" ADD "created_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" ADD "updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "nav_items" DROP COLUMN "view"`);
        await queryRunner.query(`ALTER TABLE "nav_items" ADD "view" character varying(20) NOT NULL DEFAULT 'STAFF'`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" ADD CONSTRAINT "FK_e3942da2e51e15bdb116207b503" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);

        // Populate the correct descriptions for all existing permissions
        const actions = [
            { id: 1, name: "View" },
            { id: 2, name: "Create" },
            { id: 4, name: "Edit" },
            { id: 8, name: "Delete" },
        ];

        // Need to import the array from the entity
        const { PERMISSION_COORDINATES } = await import("../../modules/authorization/entities/permission.entity");

        for (const coord of PERMISSION_COORDINATES) {
            for (const action of actions) {
                const desc = `${action.name} ${coord.baseDescription}`;
                await queryRunner.query(
                    `UPDATE "permissions" SET "description" = $1 WHERE "site" = $2 AND "module" = $3 AND "feature" = $4 AND "action" = $5`,
                    [desc, coord.site, coord.module, coord.feature, action.id]
                );
            }
        }
        
        // Remove the default now that all rows are populated
        await queryRunner.query(`ALTER TABLE "permissions" ALTER COLUMN "description" DROP DEFAULT`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" DROP CONSTRAINT "FK_e3942da2e51e15bdb116207b503"`);
        await queryRunner.query(`ALTER TABLE "nav_items" DROP COLUMN "view"`);
        await queryRunner.query(`ALTER TABLE "nav_items" ADD "view" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" ADD "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" DROP COLUMN "created_at"`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" ADD "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "permissions" DROP COLUMN "description"`);
        await queryRunner.query(`ALTER TABLE "user_nav_preferences" ADD CONSTRAINT "user_nav_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
