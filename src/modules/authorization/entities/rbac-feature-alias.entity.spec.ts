import { RbacFeatureAlias } from "./rbac-feature-alias.entity";

describe("RbacFeatureAlias", () => {
  it("keeps an old feature key with a reason", () => {
    const entity = new RbacFeatureAlias();
    entity.moduleId = 1;
    entity.featureId = 2;
    entity.aliasKey = "email-tempaltes";
    entity.reason = "temporary backwards compatibility";

    expect(entity.aliasKey).toBe("email-tempaltes");
    expect(entity.reason).toContain("compatibility");
  });
});
