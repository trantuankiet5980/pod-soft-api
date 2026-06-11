import { Entity, PrimaryGeneratedColumn, Column, Unique } from "typeorm";

// ─── Site ────────────────────────────────────────────────────────────────────
export enum SystemSite {
  STAFF = 0,
  ADMIN = 1,
}

// ─── Module ──────────────────────────────────────────────────────────────────
// Admin Site modules
export enum AdminModule {
  DASHBOARD = 0,
  OPERATION_CENTER = 1,
  ORDER_MANAGEMENT = 2,
  PNL_MANAGEMENT = 3,
  CASH_FLOW = 4,
  ASSETS = 5,
  SETTING = 6,
  COMMUNICATION = 8,
}

// Staff Site modules
export enum StaffModule {
  ORDER = 0,
  COST_CENTER = 1,
  PNL = 2,
  TRANSACTIONS = 3,
  HRM = 4,
  TASK = 5,
}

// ─── Feature ─────────────────────────────────────────────────────────────────
// Each feature is a specific function within a module.
// Modules with a single function use DEFAULT.
export enum SystemFeature {
  // Generic
  DEFAULT = 0,

  // Operation Center features (AdminModule.OPERATION_CENTER)
  TRELLO = 1,
  MS_TEAM = 2,

  // Assets features (AdminModule.ASSETS)
  ASSET_DASHBOARD = 3,
  ASSET_TYPE = 4,

  // Setting features (AdminModule.SETTING)
  EMPLOYEE_MANAGEMENT = 5,
  AUTHORIZATION_MANAGEMENT = 6,
  PLATFORM_MANAGEMENT = 7,
  DESTINATION_ACCOUNTS = 8,
  DASHBOARD_LAYOUT = 9,
  NAVIGATION_MENU = 10,
  AUDIT_REPORT = 11,
  ORGANIZATION_CHART = 12,
  ROLES = 13,
  GROUPS = 14,
  ASSIGNMENT = 15,
  POSITIONS = 20,
  DIRECT_MESSAGE = 21,
}

// ─── Action (Bitmask) ─────────────────────────────────────────────────────────
// Powers of 2 so they can be combined with bitwise OR and checked with AND.
export enum SystemAction {
  VIEW = 1,    // 1 << 0
  CREATE = 2,  // 1 << 1
  EDIT = 4,    // 1 << 2
  DELETE = 8,  // 1 << 3
}

// ─── Valid (site, module, feature) coordinates used for seeding ───────────────
// Only semantically valid combinations are seeded. This keeps the permission
// catalog lean and meaningful. Add new entries here when extending the system.
export const PERMISSION_COORDINATES: ReadonlyArray<{
  site: SystemSite;
  module: number;
  feature: SystemFeature;
  baseDescription: string;
}> = [
  // ── Admin Site ──
  { site: SystemSite.ADMIN, module: AdminModule.DASHBOARD, feature: SystemFeature.DEFAULT, baseDescription: "Admin Dashboard" },
  { site: SystemSite.ADMIN, module: AdminModule.OPERATION_CENTER, feature: SystemFeature.TRELLO, baseDescription: "Admin Operation Center (Trello)" },
  { site: SystemSite.ADMIN, module: AdminModule.OPERATION_CENTER, feature: SystemFeature.MS_TEAM, baseDescription: "Admin Operation Center (MS Team)" },
  { site: SystemSite.ADMIN, module: AdminModule.ORDER_MANAGEMENT, feature: SystemFeature.DEFAULT, baseDescription: "Admin Order Management" },
  { site: SystemSite.ADMIN, module: AdminModule.PNL_MANAGEMENT, feature: SystemFeature.DEFAULT, baseDescription: "Admin P&L Management" },
  { site: SystemSite.ADMIN, module: AdminModule.CASH_FLOW, feature: SystemFeature.DEFAULT, baseDescription: "Admin Cash Flow" },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING, feature: SystemFeature.EMPLOYEE_MANAGEMENT, baseDescription: "Admin Settings (Account Management)" },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING, feature: SystemFeature.PLATFORM_MANAGEMENT, baseDescription: "Admin Settings (Platform Management)" },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING, feature: SystemFeature.DESTINATION_ACCOUNTS, baseDescription: "Admin Settings (Destination Accounts)" },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING, feature: SystemFeature.DASHBOARD_LAYOUT, baseDescription: "Admin Settings (Dashboard Layout)" },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING, feature: SystemFeature.NAVIGATION_MENU, baseDescription: "Admin Settings (Navigation Menu)" },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING, feature: SystemFeature.AUDIT_REPORT, baseDescription: "Admin Settings (Audit Report)" },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING, feature: SystemFeature.ORGANIZATION_CHART, baseDescription: "Admin Settings (Organization Chart)" },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING, feature: SystemFeature.ROLES, baseDescription: "Admin Settings (Roles)" },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING, feature: SystemFeature.GROUPS, baseDescription: "Admin Settings (Groups)" },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING, feature: SystemFeature.ASSIGNMENT, baseDescription: "Admin Settings (Assignment)" },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING, feature: SystemFeature.POSITIONS, baseDescription: "Admin Settings (Positions)" },
  { site: SystemSite.ADMIN, module: AdminModule.ASSETS, feature: SystemFeature.ASSET_DASHBOARD, baseDescription: "Admin Assets (Dashboard)" },
  { site: SystemSite.ADMIN, module: AdminModule.ASSETS, feature: SystemFeature.ASSET_TYPE, baseDescription: "Admin Assets (Asset Types)" },
  { site: SystemSite.ADMIN, module: AdminModule.COMMUNICATION, feature: SystemFeature.DIRECT_MESSAGE, baseDescription: "Admin Communication (Direct Message)" },

  // ── Staff Site ──
  { site: SystemSite.STAFF, module: StaffModule.ORDER, feature: SystemFeature.DEFAULT, baseDescription: "Staff Orders" },
  { site: SystemSite.STAFF, module: StaffModule.COST_CENTER, feature: SystemFeature.DEFAULT, baseDescription: "Staff Cost Center" },
  { site: SystemSite.STAFF, module: StaffModule.PNL, feature: SystemFeature.DEFAULT, baseDescription: "Staff P&L" },
  { site: SystemSite.STAFF, module: StaffModule.TRANSACTIONS, feature: SystemFeature.DEFAULT, baseDescription: "Staff Transactions" },
] as const;

// ─── Entity ───────────────────────────────────────────────────────────────────
@Entity("permissions")
@Unique(["site", "module", "feature", "action"])
export class Permission {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int", default: 0 })
  site: SystemSite;

  @Column({ type: "int", default: 0 })
  module: number; // AdminModule | StaffModule value

  @Column({ type: "int", default: 0 })
  feature: SystemFeature;

  @Column({ type: "int", default: 0 })
  action: SystemAction;

  @Column({ type: "varchar", length: 255 })
  description: string;
}

