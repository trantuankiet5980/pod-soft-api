import { RbacRolePermission } from "./rbac-role-permission.entity";

describe("RbacRolePermission", () => {
  it("stores a role action bitmask per feature", () => {
    const entity = new RbacRolePermission();
    entity.roleId = 1;
    entity.moduleId = 2;
    entity.featureId = 3;
    entity.actionBit = 1 | 4;

    expect(entity.actionBit).toBe(5);
  });
});
