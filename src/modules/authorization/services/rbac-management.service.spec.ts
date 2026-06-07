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
      overrides.rbacChangeLogService ?? ({} as any),
    );
  }

  it("rejects non-dynamic resolver mode values", async () => {
    const service = createService();

    await expect(
      service.setResolverMode("dual", "test reason"),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("returns dynamic as the operational resolver mode", async () => {
    const service = createService();

    await expect(service.getResolverMode()).resolves.toEqual({ mode: "dynamic" });
  });

  it("rejects resolver mode changes without an audit reason before persisting", async () => {
    const systemConfigService = {
      get: jest.fn(),
      set: jest.fn(),
    };
    const service = createService({ systemConfigService });

    await expect(
      service.setResolverMode("dynamic", "   "),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(systemConfigService.get).not.toHaveBeenCalled();
    expect(systemConfigService.set).not.toHaveBeenCalled();
  });

  it("persists dynamic resolver mode changes with audit metadata", async () => {
    const systemConfigService = {
      get: jest.fn().mockResolvedValue("legacy"),
      set: jest.fn().mockResolvedValue(undefined),
    };
    const rbacChangeLogService = {
      write: jest.fn().mockResolvedValue(undefined),
    };
    const service = createService({
      systemConfigService,
      rbacChangeLogService,
    });

    await expect(
      service.setResolverMode("dynamic", "cut over to dynamic", { userId: 1 }),
    ).resolves.toEqual({ mode: "dynamic" });
    expect(systemConfigService.set).toHaveBeenCalledWith(
      "rbac_resolver_mode",
      "dynamic",
      "RBAC resolver mode; dynamic is the primary production mode",
    );
    expect(rbacChangeLogService.write).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "set_resolver_mode",
        oldValue: { mode: "legacy" },
        newValue: { mode: "dynamic" },
        reason: "cut over to dynamic",
        userId: 1,
      }),
    );
  });

  it("rejects role matrix updates without an audit reason before reading the matrix", async () => {
    const roleRepository = {
      findOne: jest.fn().mockResolvedValue({ id: 7 }),
    };
    const rolePermissionRepository = {
      find: jest.fn(),
    };
    const service = createService({ roleRepository, rolePermissionRepository });

    await expect(
      service.updateRoleMatrix(7, [], ""),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(rolePermissionRepository.find).not.toHaveBeenCalled();
  });

  it("rejects module imports without an audit reason before loading actions", async () => {
    const actionRepository = {
      find: jest.fn(),
    };
    const service = createService({ actionRepository });

    await expect(
      service.importModules({ modules: [] }, " "),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(actionRepository.find).not.toHaveBeenCalled();
  });
});
