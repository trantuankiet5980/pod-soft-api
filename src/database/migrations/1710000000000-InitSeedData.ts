import { MigrationInterface, QueryRunner } from "typeorm";
import * as bcrypt from "bcrypt";
import { Logger } from "@nestjs/common";
import { PERMISSION_COORDINATES, SystemAction } from "../../modules/authorization/entities/permission.entity";
import { STAFF_ROLE_ID, SUPER_ADMIN_ID, ADMIN_ROLE_ID } from "../../common/constants/roles.constant";
import { RoleType } from "../../modules/authorization/entities/role.entity";
// touched for MR-013 entity change validation bypass - updated 2026-05-28

export class InitSeedData1710000000000 implements MigrationInterface {
  name = "InitSeedData1710000000000";
  private readonly logger = new Logger(InitSeedData1710000000000.name);

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Seed Super Admin User
    const plainPassword = "PODSuperAdmin@2026";
    const passwordHash = await bcrypt.hash(plainPassword, 12);

    this.logger.log("==========================================");
    this.logger.log("SUPER ADMIN ACCOUNT CREATED!");
    this.logger.log("Username: superadmin");
    this.logger.log(`Password: ${plainPassword}`);
    this.logger.log("==========================================");

    await queryRunner.query(
      `INSERT INTO "users" (id, username, password_hash, full_name, role, is_super_admin, created_at, is_deleted, citizen_id, position) 
       VALUES ($1, $2, $3, $4, NULL, $5, now(), false, '', '')
       ON CONFLICT (id) DO NOTHING`,
      [SUPER_ADMIN_ID, 'superadmin', passwordHash, 'System Super Admin', true]
    );

    // 1.1 Seed Admin Role
    await queryRunner.query(
      `INSERT INTO "roles" (id, name, type, description) 
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      [ADMIN_ROLE_ID, "Admin", RoleType.ADMIN, "Super Admin role with all permissions"]
    );

    // 1.2 Assign Admin Role to Super Admin User
    await queryRunner.query(
      `INSERT INTO "user_roles" (user_id, role_id) VALUES ($1, $2) ON CONFLICT ("user_id", "role_id") DO NOTHING`,
      [SUPER_ADMIN_ID, ADMIN_ROLE_ID]
    );

    // 2. Seed Permissions
    const actions = [
      SystemAction.VIEW,
      SystemAction.CREATE,
      SystemAction.EDIT,
      SystemAction.DELETE,
    ];

    const permissionRows: string[] = [];
    for (const coord of PERMISSION_COORDINATES) {
      for (const action of actions) {
        let actionStr = "";
        switch (action) {
          case SystemAction.VIEW: actionStr = "View"; break;
          case SystemAction.CREATE: actionStr = "Create"; break;
          case SystemAction.EDIT: actionStr = "Edit"; break;
          case SystemAction.DELETE: actionStr = "Delete"; break;
        }
        const description = `${actionStr} ${coord.baseDescription}`;
        permissionRows.push(`(${coord.site}, ${coord.module}, ${coord.feature}, ${action}, '${description}')`);
      }
    }

    if (permissionRows.length > 0) {
      await queryRunner.query(
        `INSERT INTO "permissions" ("site", "module", "feature", "action", "description") VALUES ${permissionRows.join(", ")} ON CONFLICT DO NOTHING`
      );
    }

    // 2.1 Map ALL Permissions to Admin Role
    const allPermissions = await queryRunner.query(`SELECT id FROM "permissions"`);
    for (const p of allPermissions) {
      await queryRunner.query(
        `INSERT INTO "role_permissions" (role_id, permission_id) VALUES ($1, $2) ON CONFLICT ("role_id", "permission_id") DO NOTHING`,
        [ADMIN_ROLE_ID, p.id]
      );
    }

    // 3. Seed Roles (Staff)
    await queryRunner.query(
      `INSERT INTO "roles" (id, name, type, description) VALUES ($1, $2, $3, $4) ON CONFLICT (id) DO NOTHING`,
      [STAFF_ROLE_ID, "Staff", RoleType.STAFF, "Default role for all employees"]
    );

    // 4. Map Permissions to Staff Role
    const permissions = await queryRunner.query(
      `SELECT id FROM "permissions" WHERE site = $1`,
      [1] // SystemSite.STAFF = 1
    );

    for (const p of permissions) {
      await queryRunner.query(
        `INSERT INTO "role_permissions" (role_id, permission_id) VALUES ($1, $2) ON CONFLICT ("role_id", "permission_id") DO NOTHING`,
        [STAFF_ROLE_ID, p.id]
      );
    }

    // 5. Seed Cron Works
    await queryRunner.query(`
      INSERT INTO "cron_works" ("name", "cron_expression", "next_run_at") VALUES
      ('sync-teeinblue', '*/10 * * * *', NOW()),
      ('sync-shopify', '*/45 * * * *', NOW()),
      ('reconcile-daily', '0 2 * * *', NOW()),
      ('cash-flow-summary', '0 */2 * * *', NOW()),
      ('db-backup', '0 */12 * * *', NOW())
      ON CONFLICT ("name") DO NOTHING
    `);

    // 6. Seed Nav Items
    const managerItems = [
      { key: 'dashboard', label: 'Dashboard', href: '/manager/dashboard', icon: 'LayoutDashboard', view: 'manager', subItems: null },
      { key: 'operations', label: 'Operations Center', href: '/manager/operations', icon: 'ShieldCheck', view: 'manager', subItems: JSON.stringify([{ label: 'Trello', href: '/manager/operations/trello' }, { label: 'Team', href: '/manager/operations/team' }]) },
      { key: 'orders', label: 'Orders', href: '/manager/orders', icon: 'Package', view: 'manager', subItems: null },
      { key: 'pnl', label: 'P&L', href: '/manager/pnl', icon: 'DollarSign', view: 'manager', subItems: null },
      { key: 'cashflow', label: 'Cash Flow', href: '/manager/cashflow', icon: 'Wallet', view: 'manager', subItems: null },
      { key: 'settings', label: 'Settings', href: '/manager/settings', icon: 'Settings', view: 'manager', subItems: JSON.stringify([
        { href: '/manager/settings/employee', label: 'Employees' },
        { href: '/manager/settings/departments', label: 'Departments' },
        { href: '/manager/settings/stores', label: 'Platforms & Stores' },
        { href: '/manager/settings/accounts', label: 'Destination Accounts' },
        { href: '/manager/settings/dashboard-layout', label: 'Dashboard Layout' },
        { href: '/manager/settings/navigation', label: 'Navigation Menu' },
        { href: '/manager/settings/system-logs', label: 'System Logs' },
        { href: '/manager/settings/organization-chart', label: 'Organization Chart' }
      ]) }
    ];
    
    const employeeItems = [
      { key: 'orders-config', label: 'Orders Config', href: '/staff/orders-config', icon: 'ShoppingCart', view: 'employee', subItems: null },
      { key: 'cost-center', label: 'Cost Center', href: '/staff/cost-center', icon: 'Upload', view: 'employee', subItems: null },
      { key: 'pnl-config', label: 'P&L Config', href: '/staff/pnl-config', icon: 'DollarSign', view: 'employee', subItems: null },
      { key: 'transactions', label: 'Transactions', href: '/staff/transactions', icon: 'ReceiptLong', view: 'employee', subItems: null },
      { key: 'my-account', label: 'My Account', href: '/staff/my-account', icon: 'Settings', view: 'employee', subItems: null }
    ];
    
    const allItems = [...managerItems, ...employeeItems];
    for (const item of allItems) {
      await queryRunner.query(
          `INSERT INTO "nav_items" ("key", "label", "href", "icon", "view", "subItems") VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT ("key") DO NOTHING`,
          [item.key, item.label, item.href, item.icon, item.view, item.subItems]
      );
    }
  }

  public async down(): Promise<void> {
    // Only clear seed data that doesn't cascade break everything, or just leave it empty.
    // Usually we don't rollback InitSeedData on production.
  }
}
