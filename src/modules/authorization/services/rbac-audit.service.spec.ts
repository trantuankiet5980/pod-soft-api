import { BadRequestException } from "@nestjs/common";
import { RbacAuditService } from "./rbac-audit.service";

describe("RbacAuditService", () => {
  it("rejects RBAC changes without reason", async () => {
    const service = new RbacAuditService({} as any);

    await expect(
      service.write({
        action: "update_role_matrix",
        entityType: "role",
        reason: " ",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("writes audit log with a reason", async () => {
    const repo = {
      create: jest.fn().mockImplementation((value) => value),
      save: jest.fn().mockImplementation(async (value) => value),
    };
    const service = new RbacAuditService(repo as any);

    await service.write({
      action: "set_resolver_mode",
      entityType: "system_config",
      reason: "emergency rollback",
    });

    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({ reason: "emergency rollback" }),
    );
  });
});
