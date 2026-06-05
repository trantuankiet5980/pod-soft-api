import {
  RBAC_ACTION_CATALOG,
  RBAC_FEATURE_CATALOG,
  resolveLegacyCoordinate,
} from "./rbac-static-catalog";
import {
  AdminModule,
  SystemAction,
  SystemFeature,
  SystemSite,
} from "../entities/permission.entity";

describe("rbac-static-catalog", () => {
  it("keeps action bits unique", () => {
    const bits = RBAC_ACTION_CATALOG.map((action) => action.bitValue);

    expect(new Set(bits).size).toBe(bits.length);
  });

  it("maps legacy authorization roles to the dynamic authorization module", () => {
    const resolved = resolveLegacyCoordinate({
      site: SystemSite.ADMIN,
      module: AdminModule.SETTING,
      feature: SystemFeature.ROLES,
      action: SystemAction.VIEW,
    });

    expect(resolved).toMatchObject({
      moduleKey: "authorization",
      featureKey: "roles",
      actionKey: "view",
    });
  });

  it("contains at least one feature for each static module key", () => {
    const moduleKeys = new Set(RBAC_FEATURE_CATALOG.map((item) => item.moduleKey));

    expect(moduleKeys.has("dashboard")).toBe(true);
    expect(moduleKeys.has("authorization")).toBe(true);
  });
});
