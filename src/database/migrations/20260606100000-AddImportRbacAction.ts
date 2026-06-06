import { MigrationInterface, QueryRunner } from "typeorm";

export class AddImportRbacAction20260606100000 implements MigrationInterface {
  name = "AddImportRbacAction20260606100000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `
        INSERT INTO "rbac_actions" ("key", "label", "bit_value", "type", "is_active")
        VALUES ('import', 'Import data', 128, 'CUSTOM', true)
        ON CONFLICT ("key") DO UPDATE
        SET "label" = EXCLUDED."label",
            "bit_value" = EXCLUDED."bit_value",
            "type" = EXCLUDED."type",
            "is_active" = true,
            "updated_at" = now()
      `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "rbac_actions" WHERE "key" = 'import'`);
  }
}
