import { RbacResolverMismatch } from "./rbac-resolver-mismatch.entity";

describe("RbacResolverMismatch", () => {
  it("captures legacy and dynamic decisions", () => {
    const entity = new RbacResolverMismatch();
    entity.mode = "dual";
    entity.legacyAllowed = true;
    entity.dynamicAllowed = false;
    entity.requiredPermissions = [{ module: 1 }];

    expect(entity.legacyAllowed).not.toBe(entity.dynamicAllowed);
  });
});
