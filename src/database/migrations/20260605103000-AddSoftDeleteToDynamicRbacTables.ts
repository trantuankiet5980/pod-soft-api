import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSoftDeleteToDynamicRbacTables20260605103000
  implements MigrationInterface
{
  name = "AddSoftDeleteToDynamicRbacTables20260605103000";

  private readonly tables = [
    "system_configs",
    "rbac_actions",
    "rbac_modules",
    "rbac_features",
    "rbac_feature_actions",
    "rbac_feature_aliases",
    "rbac_role_permissions",
    "rbac_audit_logs",
    "rbac_resolver_mismatches",
  ];

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of this.tables) {
      await queryRunner.query(
        `ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false`,
      );
      await queryRunner.query(
        `ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of [...this.tables].reverse()) {
      await queryRunner.query(
        `ALTER TABLE "${table}" DROP COLUMN IF EXISTS "deleted_at"`,
      );
      await queryRunner.query(
        `ALTER TABLE "${table}" DROP COLUMN IF EXISTS "is_deleted"`,
      );
    }
  }
}
