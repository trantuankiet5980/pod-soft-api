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
  SETTING = 5,
}

// Staff Site modules
export enum StaffModule {
  ORDER = 0,
  COST_CENTER = 1,
  PNL = 2,
  TRANSACTIONS = 3,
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

  // Setting features (AdminModule.SETTING)
  ACCOUNT_MANAGEMENT = 3,
  PLATFORM_MANAGEMENT = 4,
  DESTINATION_ACCOUNTS = 5,
  AUDIT_REPORT = 6,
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
}> = [
  // ── Admin Site ──
  { site: SystemSite.ADMIN, module: AdminModule.DASHBOARD,        feature: SystemFeature.DEFAULT },
  { site: SystemSite.ADMIN, module: AdminModule.OPERATION_CENTER,  feature: SystemFeature.TRELLO },
  { site: SystemSite.ADMIN, module: AdminModule.OPERATION_CENTER,  feature: SystemFeature.MS_TEAM },
  { site: SystemSite.ADMIN, module: AdminModule.ORDER_MANAGEMENT,  feature: SystemFeature.DEFAULT },
  { site: SystemSite.ADMIN, module: AdminModule.PNL_MANAGEMENT,    feature: SystemFeature.DEFAULT },
  { site: SystemSite.ADMIN, module: AdminModule.CASH_FLOW,         feature: SystemFeature.DEFAULT },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING,           feature: SystemFeature.ACCOUNT_MANAGEMENT },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING,           feature: SystemFeature.PLATFORM_MANAGEMENT },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING,           feature: SystemFeature.DESTINATION_ACCOUNTS },
  { site: SystemSite.ADMIN, module: AdminModule.SETTING,           feature: SystemFeature.AUDIT_REPORT },

  // ── Staff Site ──
  { site: SystemSite.STAFF, module: StaffModule.ORDER,        feature: SystemFeature.DEFAULT },
  { site: SystemSite.STAFF, module: StaffModule.COST_CENTER,   feature: SystemFeature.DEFAULT },
  { site: SystemSite.STAFF, module: StaffModule.PNL,           feature: SystemFeature.DEFAULT },
  { site: SystemSite.STAFF, module: StaffModule.TRANSACTIONS,  feature: SystemFeature.DEFAULT },
] as const;

// ─── Entity ───────────────────────────────────────────────────────────────────
@Entity("permissions")
@Unique(["site", "module", "feature", "action"])
export class Permission {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int" })
  site: SystemSite;

  @Column({ type: "int" })
  module: number; // AdminModule | StaffModule value

  @Column({ type: "int" })
  feature: SystemFeature;

  @Column({ type: "int" })
  action: SystemAction;
}

