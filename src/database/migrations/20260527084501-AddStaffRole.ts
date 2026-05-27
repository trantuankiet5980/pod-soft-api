import { MigrationInterface, QueryRunner } from "typeorm";
import { STAFF_ROLE_ID } from "../../common/constants/roles.constant";
import { SystemSite } from "../../modules/authorization/entities/permission.entity";
import { RoleType } from "../../modules/authorization/entities/role.entity";

export class AddStaffRole20260527084501 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Insert the Staff role
    await queryRunner.query(
      `INSERT INTO "roles" (id, name, type, description) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING`,
      [STAFF_ROLE_ID, "Staff", RoleType.STAFF, "Default role for all employees"]
    );

    // 2. Get all permissions for staff site
    const permissions = await queryRunner.query(
      `SELECT id FROM "permissions" WHERE site = $1`,
      [SystemSite.STAFF]
    );

    // 3. Map them to the Staff role
    for (const p of permissions) {
      await queryRunner.query(
        `INSERT INTO "role_permissions" (role_id, permission_id) VALUES ($1, $2) ON CONFLICT ("role_id", "permission_id") DO NOTHING`,
        [STAFF_ROLE_ID, p.id]
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "role_permissions" WHERE role_id = $1`, [STAFF_ROLE_ID]);
    await queryRunner.query(`DELETE FROM "roles" WHERE id = $1`, [STAFF_ROLE_ID]);
  }
}
