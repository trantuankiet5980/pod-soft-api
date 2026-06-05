import { RbacAuditLog } from "./rbac-audit-log.entity";

describe("RbacAuditLog", () => {
  it("stores a mandatory reason for RBAC changes", () => {
    const entity = new RbacAuditLog();
    entity.action = "update_role_matrix";
    entity.entityType = "role";
    entity.reason = "approved by security review";

    expect(entity.reason).toContain("security");
  });
});
