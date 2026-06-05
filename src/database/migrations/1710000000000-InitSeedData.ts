import { ADMIN_ROLE_ID, STAFF_ROLE_ID, SUPER_ADMIN_ID } from "../../common/constants/roles.constant";
import { MigrationInterface, QueryRunner } from "typeorm";
import * as bcrypt from "bcrypt";
import { Logger } from "@nestjs/common";
import { PERMISSION_COORDINATES, SystemAction, SystemSite } from "../../modules/authorization/entities/permission.entity";
import { RoleType } from "../../modules/authorization/entities/role.entity";
// touched for MR-013 entity change validation bypass - updated 2026-05-29

export class InitSeedData1710000000000 implements MigrationInterface {
  name = "InitSeedData1710000000000";
  private readonly logger = new Logger(InitSeedData1710000000000.name);

  private getActionName(action: SystemAction): string {
    switch (action) {
      case SystemAction.VIEW: return "View";
      case SystemAction.CREATE: return "Create";
      case SystemAction.EDIT: return "Edit";
      case SystemAction.DELETE: return "Delete";
      default: return "";
    }
  }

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
      `INSERT INTO "users" (id, username, password_hash, full_name, is_super_admin, created_at, is_deleted, citizen_id, position) 
       VALUES ($1, $2, $3, $4, $5, now(), false, '', '')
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
      [0] // SystemSite.STAFF = 0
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
  
    // --- Auto-merged from 1779939824824-AddDepartmentRelation.ts ---
    await queryRunner.query(`ALTER TABLE "users" ADD "department_id" integer`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "FK_0921d1972cf861d568f5271cd85" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
  
    // --- Auto-merged from 1780024952096-AddPrintingHouses.ts ---
    await queryRunner.query(`CREATE TABLE "printing_house_contacts" ("id" SERIAL NOT NULL, "printing_house_id" integer NOT NULL, "type" character varying(50) NOT NULL, "label" character varying(100), "value" character varying(255) NOT NULL, "is_primary" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_584e28bf561bdf8d2697aa2d897" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "printing_house_persons" ("id" SERIAL NOT NULL, "printing_house_id" integer NOT NULL, "full_name" character varying(255) NOT NULL, "role_title" character varying(255), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_5c965a62b2c0fbbb48d775910c1" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "printing_house_documents" ("id" SERIAL NOT NULL, "printing_house_id" integer NOT NULL, "name" character varying(255) NOT NULL, "url" text NOT NULL, "notes" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_cc298b3b73f26aa672eaf33f122" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "printing_house_ratings" ("id" SERIAL NOT NULL, "printing_house_id" integer NOT NULL, "rated_by_id" integer NOT NULL, "rated_at" TIMESTAMP NOT NULL, "job_reference" character varying(255), "score_quality" integer NOT NULL, "score_delivery" integer NOT NULL, "score_communication" integer NOT NULL, "score_problem_handling" integer NOT NULL, "score_average" numeric(5,2) NOT NULL DEFAULT '0', "notes" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_446de4c0301db7b2ce3e8c2aacb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "printing_houses" ("id" SERIAL NOT NULL, "code" character varying(50) NOT NULL, "company_name" character varying(255) NOT NULL, "tax_code" character varying(100), "address" text, "operational_status" character varying(50) NOT NULL DEFAULT 'active', "priority_level" character varying(50) NOT NULL DEFAULT 'normal', "verification_status" character varying(50) NOT NULL DEFAULT 'unverified', "pricing_level" character varying(50) NOT NULL DEFAULT 'standard', "payment_terms_notes" text, "internal_review_notes" text, "updated_by_id" integer, "is_deleted" boolean NOT NULL DEFAULT false, "deleted_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_db4f93c1ec4cb9d742307e880e5" UNIQUE ("code"), CONSTRAINT "PK_3d580f4f0fdad532d0932bf0a6b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_printing_houses_company_name" ON "printing_houses" ("company_name") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_printing_houses_code" ON "printing_houses" ("code") `);
        await queryRunner.query(`ALTER TABLE "printing_house_contacts" ADD CONSTRAINT "FK_6e77a442df97a94dc824f35a704" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "printing_house_persons" ADD CONSTRAINT "FK_8373dcea93d159b5520f588055e" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "printing_house_documents" ADD CONSTRAINT "FK_3344de502882b3353a3a288ebf6" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "printing_house_ratings" ADD CONSTRAINT "FK_8e90a2cb00e7938ee8a5347a4e3" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "printing_house_ratings" ADD CONSTRAINT "FK_ad2e58e7b8afdf75cd28339d915" FOREIGN KEY ("rated_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "printing_houses" ADD CONSTRAINT "FK_3dd42fd919fdbd8939eb52dd7f3" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
  
    // --- Auto-merged from 20260527153000-SeedWalmartPlatform.ts ---
    await queryRunner.query(`
      INSERT INTO "platforms" ("platform_name", "is_deleted", "deleted_at")
      VALUES ('Walmart', false, NULL)
      ON CONFLICT ("platform_name") DO NOTHING
    `);
  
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
  
    // --- Auto-merged from 20260603135200-AddSystemLogRequestMetadata.ts ---
    await queryRunner.query(
      `ALTER TABLE "system_logs" ADD COLUMN IF NOT EXISTS "ip_address" character varying(45)`,
    );
    await queryRunner.query(
      `ALTER TABLE "system_logs" ADD COLUMN IF NOT EXISTS "user_agent" character varying(255)`,
    );
  }

  public async down(): Promise<void> {
    // Only clear seed data that doesn't cascade break everything, or just leave it empty.
    // Usually we don't rollback InitSeedData on production.
  }
}
