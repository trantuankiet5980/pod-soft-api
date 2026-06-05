import { MigrationInterface, QueryRunner } from "typeorm";

export class SetDynamicRbacResolverMode20260604124000 implements MigrationInterface {
  name = "SetDynamicRbacResolverMode20260604124000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `
        INSERT INTO "system_configs" ("key", "value", "description")
        VALUES ('rbac_resolver_mode', 'dynamic', 'RBAC resolver mode; dynamic is the primary production mode')
        ON CONFLICT ("key") DO UPDATE SET
          "value" = EXCLUDED."value",
          "description" = EXCLUDED."description",
          "updated_at" = now()
      `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `
        UPDATE "system_configs"
        SET
          "value" = 'legacy',
          "description" = 'RBAC resolver mode: legacy, dual, or dynamic',
          "updated_at" = now()
        WHERE "key" = 'rbac_resolver_mode'
      `,
    );
  }
}
