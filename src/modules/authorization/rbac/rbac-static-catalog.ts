import {
  AdminModule,
  StaffModule,
  SystemAction,
  SystemFeature,
  SystemSite,
} from "../entities/permission.entity";

export type RbacActionType = "BASE" | "CUSTOM";

export interface RbacActionCatalogItem {
  key: string;
  label: string;
  bitValue: number;
  type: RbacActionType;
}

export interface RbacFeatureCatalogItem {
  site: SystemSite;
  legacyModule: number;
  legacyFeature: SystemFeature;
  moduleKey: string;
  moduleLabel: string;
  featureKey: string;
  featureLabel: string;
}

export interface RbacResolvedCoordinate {
  site: SystemSite;
  moduleKey: string;
  featureKey: string;
  actionKey: string;
  actionBit: number;
}

export const RBAC_BASE_ACTION_KEYS = ["view", "create", "edit", "delete"] as const;

export const RBAC_ACTION_CATALOG: ReadonlyArray<RbacActionCatalogItem> = [
  { key: "view", label: "Xem", bitValue: SystemAction.VIEW, type: "BASE" },
  { key: "create", label: "Tạo mới", bitValue: SystemAction.CREATE, type: "BASE" },
  { key: "edit", label: "Chỉnh sửa", bitValue: SystemAction.EDIT, type: "BASE" },
  { key: "delete", label: "Xóa", bitValue: SystemAction.DELETE, type: "BASE" },
  { key: "export", label: "Xuất dữ liệu", bitValue: 16, type: "CUSTOM" },
  { key: "approve", label: "Duyệt", bitValue: 32, type: "CUSTOM" },
  { key: "publish", label: "Xuất bản", bitValue: 64, type: "CUSTOM" },
  { key: "import", label: "Import data", bitValue: 128, type: "CUSTOM" },
] as const;

export const RBAC_FEATURE_CATALOG: ReadonlyArray<RbacFeatureCatalogItem> = [
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.DASHBOARD,
    legacyFeature: SystemFeature.DEFAULT,
    moduleKey: "dashboard",
    moduleLabel: "Dashboard",
    featureKey: "default",
    featureLabel: "Dashboard",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.OPERATION_CENTER,
    legacyFeature: SystemFeature.TRELLO,
    moduleKey: "operations",
    moduleLabel: "Operations Center",
    featureKey: "trello",
    featureLabel: "Trello",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.OPERATION_CENTER,
    legacyFeature: SystemFeature.MS_TEAM,
    moduleKey: "operations",
    moduleLabel: "Operations Center",
    featureKey: "team",
    featureLabel: "Team",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.ORDER_MANAGEMENT,
    legacyFeature: SystemFeature.DEFAULT,
    moduleKey: "orders",
    moduleLabel: "Orders",
    featureKey: "default",
    featureLabel: "Orders",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.PNL_MANAGEMENT,
    legacyFeature: SystemFeature.DEFAULT,
    moduleKey: "pnl",
    moduleLabel: "P&L",
    featureKey: "default",
    featureLabel: "P&L",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.CASH_FLOW,
    legacyFeature: SystemFeature.DEFAULT,
    moduleKey: "cashflow",
    moduleLabel: "Cash Flow",
    featureKey: "default",
    featureLabel: "Cash Flow",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.SETTING,
    legacyFeature: SystemFeature.EMPLOYEE_MANAGEMENT,
    moduleKey: "settings",
    moduleLabel: "Settings",
    featureKey: "employee",
    featureLabel: "Employees",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.SETTING,
    legacyFeature: SystemFeature.PLATFORM_MANAGEMENT,
    moduleKey: "settings",
    moduleLabel: "Settings",
    featureKey: "stores",
    featureLabel: "Platforms & Stores",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.SETTING,
    legacyFeature: SystemFeature.DESTINATION_ACCOUNTS,
    moduleKey: "settings",
    moduleLabel: "Settings",
    featureKey: "accounts",
    featureLabel: "Destination Accounts",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.SETTING,
    legacyFeature: SystemFeature.DASHBOARD_LAYOUT,
    moduleKey: "settings",
    moduleLabel: "Settings",
    featureKey: "dashboard-layout",
    featureLabel: "Dashboard Layout",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.SETTING,
    legacyFeature: SystemFeature.NAVIGATION_MENU,
    moduleKey: "settings",
    moduleLabel: "Settings",
    featureKey: "navigation",
    featureLabel: "Navigation Menu",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.SETTING,
    legacyFeature: SystemFeature.AUDIT_REPORT,
    moduleKey: "settings",
    moduleLabel: "Settings",
    featureKey: "system-logs",
    featureLabel: "System Logs",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.SETTING,
    legacyFeature: SystemFeature.ORGANIZATION_CHART,
    moduleKey: "settings",
    moduleLabel: "Settings",
    featureKey: "organization-chart",
    featureLabel: "Organization Chart",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.SETTING,
    legacyFeature: SystemFeature.ROLES,
    moduleKey: "authorization",
    moduleLabel: "Authorization",
    featureKey: "roles",
    featureLabel: "Roles",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.SETTING,
    legacyFeature: SystemFeature.GROUPS,
    moduleKey: "authorization",
    moduleLabel: "Authorization",
    featureKey: "groups",
    featureLabel: "Groups",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.SETTING,
    legacyFeature: SystemFeature.ASSIGNMENT,
    moduleKey: "authorization",
    moduleLabel: "Authorization",
    featureKey: "assignment",
    featureLabel: "Assignments",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.ASSETS,
    legacyFeature: SystemFeature.ASSET_DASHBOARD,
    moduleKey: "assets",
    moduleLabel: "Assets",
    featureKey: "dashboard",
    featureLabel: "Asset Dashboard",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.ASSETS,
    legacyFeature: SystemFeature.ASSET_TYPE,
    moduleKey: "assets",
    moduleLabel: "Assets",
    featureKey: "assets",
    featureLabel: "Asset Types",
  },
  {
    site: SystemSite.STAFF,
    legacyModule: StaffModule.ORDER,
    legacyFeature: SystemFeature.DEFAULT,
    moduleKey: "orders-config",
    moduleLabel: "Orders Config",
    featureKey: "default",
    featureLabel: "Orders Config",
  },
  {
    site: SystemSite.STAFF,
    legacyModule: StaffModule.COST_CENTER,
    legacyFeature: SystemFeature.DEFAULT,
    moduleKey: "cost-center",
    moduleLabel: "Cost Center",
    featureKey: "default",
    featureLabel: "Cost Center",
  },
  {
    site: SystemSite.STAFF,
    legacyModule: StaffModule.PNL,
    legacyFeature: SystemFeature.DEFAULT,
    moduleKey: "pnl-config",
    moduleLabel: "P&L Config",
    featureKey: "default",
    featureLabel: "P&L Config",
  },
  {
    site: SystemSite.STAFF,
    legacyModule: StaffModule.TRANSACTIONS,
    legacyFeature: SystemFeature.DEFAULT,
    moduleKey: "transactions",
    moduleLabel: "Transactions",
    featureKey: "default",
    featureLabel: "Transactions",
  },
  {
    site: SystemSite.ADMIN,
    legacyModule: AdminModule.COMMUNICATION,
    legacyFeature: SystemFeature.DIRECT_MESSAGE,
    moduleKey: "communication",
    moduleLabel: "Communication",
    featureKey: "direct-message",
    featureLabel: "Direct Message",
  },
] as const;

export function resolveLegacyActionKey(action: number): string | null {
  return RBAC_ACTION_CATALOG.find((item) => item.bitValue === action)?.key ?? null;
}

export function resolveLegacyFeatureCoordinate(
  site: SystemSite,
  legacyModule: number,
  legacyFeature: SystemFeature = SystemFeature.DEFAULT,
): RbacFeatureCatalogItem | null {
  return (
    RBAC_FEATURE_CATALOG.find(
      (item) =>
        item.site === site &&
        item.legacyModule === legacyModule &&
        item.legacyFeature === legacyFeature,
    ) ?? null
  );
}

export function resolveLegacyCoordinate(params: {
  site: SystemSite;
  module: number;
  feature?: SystemFeature;
  action: number;
}): RbacResolvedCoordinate | null {
  const feature = resolveLegacyFeatureCoordinate(
    params.site,
    params.module,
    params.feature ?? SystemFeature.DEFAULT,
  );
  const actionKey = resolveLegacyActionKey(params.action);

  if (!feature || !actionKey) {
    return null;
  }

  return {
    site: params.site,
    moduleKey: feature.moduleKey,
    featureKey: feature.featureKey,
    actionKey,
    actionBit: params.action,
  };
}
