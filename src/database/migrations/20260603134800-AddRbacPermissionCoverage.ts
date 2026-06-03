import { MigrationInterface, QueryRunner } from "typeorm";
import {
  PERMISSION_COORDINATES,
  SystemAction,
  SystemSite,
} from "../../modules/authorization/entities/permission.entity";
import { ADMIN_ROLE_ID, STAFF_ROLE_ID } from "../../common/constants/roles.constant";

export class AddRbacPermissionCoverage20260603134800 implements MigrationInterface {
  name = "AddRbacPermissionCoverage20260603134800";

  public async up(queryRunner: QueryRunner): Promise<void> {
    const actions = [
      SystemAction.VIEW,
      SystemAction.CREATE,
      SystemAction.EDIT,
      SystemAction.DELETE,
    ];

    for (const coord of PERMISSION_COORDINATES) {
      for (const action of actions) {
        const actionName = this.getActionName(action);
        await queryRunner.query(
          `
            INSERT INTO "permissions" ("site", "module", "feature", "action", "description")
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT ("site", "module", "feature", "action") DO NOTHING
          `,
          [
            coord.site,
            coord.module,
            coord.feature,
            action,
            `${actionName} ${coord.baseDescription}`,
          ],
        );
      }
    }

    await queryRunner.query(
      `
        INSERT INTO "role_permissions" ("role_id", "permission_id")
        SELECT $1, p.id
        FROM "permissions" p
        ON CONFLICT ("role_id", "permission_id") DO NOTHING
      `,
      [ADMIN_ROLE_ID],
    );

    await queryRunner.query(
      `
        DELETE FROM "role_permissions" rp
        USING "permissions" p
        WHERE rp.permission_id = p.id
          AND rp.role_id = $1
          AND p.site <> $2
      `,
      [STAFF_ROLE_ID, SystemSite.STAFF],
    );

    await queryRunner.query(
      `
        INSERT INTO "role_permissions" ("role_id", "permission_id")
        SELECT $1, p.id
        FROM "permissions" p
        WHERE p.site = $2
        ON CONFLICT ("role_id", "permission_id") DO NOTHING
      `,
      [STAFF_ROLE_ID, SystemSite.STAFF],
    );
  }

  public async down(): Promise<void> {
    // Permission seed changes are intentionally not reverted in production.
  }

  private getActionName(action: SystemAction): string {
    switch (action) {
      case SystemAction.VIEW:
        return "View";
      case SystemAction.CREATE:
        return "Create";
      case SystemAction.EDIT:
        return "Edit";
      case SystemAction.DELETE:
        return "Delete";
      default:
        return "Use";
    }
  }
}
