import { MigrationInterface, QueryRunner } from "typeorm";

interface SettingsSubItem {
  label: string;
  href: string;
  feature?: string;
  module?: string;
}

const SETTINGS_SUB_ITEMS: SettingsSubItem[] = [
  {
    label: "Employees",
    href: "/manager/settings/employee",
    module: "settings",
    feature: "employee",
  },
  {
    label: "Departments",
    href: "/manager/settings/departments",
    module: "settings",
    feature: "employee",
  },
  {
    label: "Roles",
    href: "/manager/settings/roles",
    module: "authorization",
    feature: "roles",
  },
  {
    label: "RBAC Studio",
    href: "/manager/settings/rbac",
    module: "authorization",
    feature: "roles",
  },
  {
    label: "Groups",
    href: "/manager/settings/groups",
    module: "authorization",
    feature: "groups",
  },
  {
    label: "Assignments",
    href: "/manager/settings/assignment",
    module: "authorization",
    feature: "assignment",
  },
  {
    label: "Platforms & Stores",
    href: "/manager/settings/stores",
    module: "settings",
    feature: "stores",
  },
  {
    label: "Destination Accounts",
    href: "/manager/settings/accounts",
    module: "settings",
    feature: "accounts",
  },
  {
    label: "Dashboard Layout",
    href: "/manager/settings/dashboard-layout",
    module: "settings",
    feature: "dashboard-layout",
  },
  {
    label: "Navigation Menu",
    href: "/manager/settings/navigation",
    module: "settings",
    feature: "navigation",
  },
  {
    label: "System Logs",
    href: "/manager/settings/system-logs",
    module: "settings",
    feature: "system-logs",
  },
  {
    label: "Organization Chart",
    href: "/manager/settings/organization-chart",
    module: "settings",
    feature: "organization-chart",
  },
];

export class AddSettingsRbacNavigationItems20260604132000
  implements MigrationInterface
{
  name = "AddSettingsRbacNavigationItems20260604132000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    const rows = await queryRunner.query(
      `
        SELECT "id", "subItems"
        FROM "nav_items"
        WHERE "key" = 'settings'
          AND "view" = 'manager'
          AND "is_deleted" = false
        ORDER BY "id" ASC
        LIMIT 1
      `,
    );

    if (!rows.length) {
      return;
    }

    const existingItems = Array.isArray(rows[0].subItems)
      ? (rows[0].subItems as SettingsSubItem[])
      : [];
    const byHref = new Map(existingItems.map((item) => [item.href, item]));

    for (const requiredItem of SETTINGS_SUB_ITEMS) {
      const current = byHref.get(requiredItem.href);
      if (current) {
        byHref.set(requiredItem.href, {
          ...current,
          label: current.label || requiredItem.label,
          module: current.module || requiredItem.module,
          feature: current.feature || requiredItem.feature,
        });
      } else {
        byHref.set(requiredItem.href, requiredItem);
      }
    }

    const nextSubItems = [
      ...existingItems
        .filter((item) => byHref.has(item.href))
        .map((item) => byHref.get(item.href)),
      ...SETTINGS_SUB_ITEMS.filter(
        (item) => !existingItems.some((existing) => existing.href === item.href),
      ),
    ];

    await queryRunner.query(
      `
        UPDATE "nav_items"
        SET "subItems" = $1::jsonb,
            "updated_at" = now()
        WHERE "id" = $2
      `,
      [JSON.stringify(nextSubItems), rows[0].id],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const rows = await queryRunner.query(
      `
        SELECT "id", "subItems"
        FROM "nav_items"
        WHERE "key" = 'settings'
          AND "view" = 'manager'
          AND "is_deleted" = false
        ORDER BY "id" ASC
        LIMIT 1
      `,
    );

    if (!rows.length || !Array.isArray(rows[0].subItems)) {
      return;
    }

    const addedHrefs = new Set([
      "/manager/settings/roles",
      "/manager/settings/rbac",
      "/manager/settings/groups",
      "/manager/settings/assignment",
    ]);
    const nextSubItems = (rows[0].subItems as SettingsSubItem[]).filter(
      (item) => !addedHrefs.has(item.href),
    );

    await queryRunner.query(
      `
        UPDATE "nav_items"
        SET "subItems" = $1::jsonb,
            "updated_at" = now()
        WHERE "id" = $2
      `,
      [JSON.stringify(nextSubItems), rows[0].id],
    );
  }
}
