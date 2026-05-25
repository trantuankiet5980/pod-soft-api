import { MigrationInterface, QueryRunner } from "typeorm";
import {
  PERMISSION_COORDINATES,
  SystemAction,
} from "../../modules/authorization/entities/permission.entity";

/**
 * Replaces the brute-force permission seed from the initial RbacSystem migration
 * with only semantically valid (site, module, feature) coordinates as defined
 * in PERMISSION_COORDINATES. Each coordinate gets one row per SystemAction bit.
 *
 * To add new permissions in the future:
 * 1. Add a new entry to PERMISSION_COORDINATES in permission.entity.ts
 * 2. Run a new migration that adds the rows (with ON CONFLICT DO NOTHING so it
 *    is safe to re-run).
 */
export class ReseedPermissions1779678554224 implements MigrationInterface {
  name = "ReseedPermissions1779678554224";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Remove every old permission record (cascade clears role_permissions too)
    await queryRunner.query(`TRUNCATE TABLE "permissions" RESTART IDENTITY CASCADE`);

    // 2. Seed only the valid (site, module, feature, action) combinations
    const actions = [
      SystemAction.VIEW,
      SystemAction.CREATE,
      SystemAction.EDIT,
      SystemAction.DELETE,
    ];

    const rows: string[] = [];
    for (const coord of PERMISSION_COORDINATES) {
      for (const action of actions) {
        rows.push(`(${coord.site}, ${coord.module}, ${coord.feature}, ${action})`);
      }
    }

    await queryRunner.query(
      `INSERT INTO "permissions" ("site", "module", "feature", "action") VALUES ${rows.join(", ")} ON CONFLICT DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert to empty table — restore from the previous migration's seed if needed
    await queryRunner.query(`TRUNCATE TABLE "role_permissions"`);
    await queryRunner.query(`TRUNCATE TABLE "permissions" RESTART IDENTITY`);
  }
}
