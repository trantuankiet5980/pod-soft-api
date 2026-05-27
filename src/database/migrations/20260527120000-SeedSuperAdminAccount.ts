import { MigrationInterface, QueryRunner } from "typeorm";
import { Logger } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { SUPER_ADMIN_ID, ADMIN_ROLE_ID } from "../../common/constants/roles.constant";
import { RoleType } from "../../modules/authorization/entities/role.entity";

export class SeedSuperAdminAccount20260527120000 implements MigrationInterface {
  private readonly logger = new Logger(SeedSuperAdminAccount20260527120000.name);
  public async up(queryRunner: QueryRunner): Promise<void> {
    const plainPassword = "S#p3r_@dm1n_P@ss_2026!*"; // Extremely strong password
    const passwordHash = await bcrypt.hash(plainPassword, 12);

    this.logger.log("==========================================");
    this.logger.log("SUPER ADMIN ACCOUNT CREATED!");
    this.logger.log("Username: superadmin");
    this.logger.log(`Password: ${plainPassword}`);
    this.logger.log("==========================================");

    // 1. Create the superadmin user, setting 'role' enum to null (as requested: "không cần admin role cho acc đó")
    // Use the fixed SUPER_ADMIN_ID
    await queryRunner.query(
      `INSERT INTO "users" (id, username, password_hash, full_name, role, is_super_admin, created_at, is_deleted, citizen_id, position) 
       VALUES ($1, $2, $3, $4, NULL, $5, now(), false, '', '')
       ON CONFLICT (id) DO NOTHING`,
      [SUPER_ADMIN_ID, 'superadmin', passwordHash, 'System Super Admin', true]
    );

    // 2. Create the Admin role in "roles" table if not exists
    await queryRunner.query(
      `INSERT INTO "roles" (id, name, type, description) 
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      [ADMIN_ROLE_ID, "Admin", RoleType.ADMIN, "Super Admin role with all permissions"]
    );

    // 3. Get all permissions from the system
    const permissions = await queryRunner.query(`SELECT id FROM "permissions"`);

    // 4. Map ALL permissions to the Admin role
    for (const p of permissions) {
      await queryRunner.query(
        `INSERT INTO "role_permissions" (role_id, permission_id) VALUES ($1, $2) ON CONFLICT ("role_id", "permission_id") DO NOTHING`,
        [ADMIN_ROLE_ID, p.id]
      );
    }

    // 5. Assign the Admin role to the superadmin user
    await queryRunner.query(
      `INSERT INTO "user_roles" (user_id, role_id) VALUES ($1, $2) ON CONFLICT ("user_id", "role_id") DO NOTHING`,
      [SUPER_ADMIN_ID, ADMIN_ROLE_ID]
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "user_roles" WHERE user_id = $1 AND role_id = $2`, [SUPER_ADMIN_ID, ADMIN_ROLE_ID]);
    await queryRunner.query(`DELETE FROM "role_permissions" WHERE role_id = $1`, [ADMIN_ROLE_ID]);
    await queryRunner.query(`DELETE FROM "roles" WHERE id = $1`, [ADMIN_ROLE_ID]);
    await queryRunner.query(`DELETE FROM "users" WHERE id = $1`, [SUPER_ADMIN_ID]);
  }
}
