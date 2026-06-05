import { SystemFeature } from "./permission.entity";
import { RbacFeature } from "./rbac-feature.entity";

describe("RbacFeature", () => {
  it("can store a feature under a module", () => {
    const entity = new RbacFeature();
    entity.moduleId = 1;
    entity.key = "roles";
    entity.label = "Roles";
    entity.legacyFeature = SystemFeature.ROLES;

    expect(entity.moduleId).toBe(1);
    expect(entity.key).toBe("roles");
  });
});
