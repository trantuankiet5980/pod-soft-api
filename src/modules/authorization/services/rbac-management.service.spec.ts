import { BadRequestException } from "@nestjs/common";
import { RbacManagementService } from "./rbac-management.service";

describe("RbacManagementService", () => {
  function createService(overrides: Partial<Record<string, any>> = {}) {
    return new RbacManagementService(
      overrides.actionRepository ?? ({} as any),
      overrides.moduleRepository ?? ({} as any),
      overrides.featureRepository ?? ({} as any),
      overrides.featureActionRepository ?? ({} as any),
      overrides.rolePermissionRepository ?? ({} as any),
      overrides.groupRepository ?? ({} as any),
      overrides.roleRepository ?? ({} as any),
      overrides.navItemRepository ?? ({} as any),
      overrides.systemConfigService ?? ({} as any),
      overrides.rbacAuditService ?? ({} as any),
    );
  }

  it("validates resolver mode values", async () => {
    const service = createService();

    await expect(
      service.setResolverMode("bad" as any, "test reason"),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("returns current resolver mode", async () => {
    const service = createService({
      systemConfigService: { get: jest.fn().mockResolvedValue("dual") },
    });

    await expect(service.getResolverMode()).resolves.toEqual({ mode: "dual" });
  });
});
