import { Logger } from "@nestjs/common";
import { PermissionResolverService } from "./permission-resolver.service";
import {
  AdminModule,
  SystemAction,
  SystemFeature,
  SystemSite,
} from "../entities/permission.entity";

describe("PermissionResolverService", () => {
  const createRolePermissionRepo = (
    rows: Array<{
      site: SystemSite;
      moduleKey: string;
      featureKey: string;
      actionBit: number;
    }>,
  ) => {
    const queryBuilder = {
      innerJoin: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      addGroupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue(rows),
    };

    return {
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
    };
  };

  const createActionRepo = () => ({
    find: jest.fn().mockResolvedValue([
      {
        key: "view",
        bitValue: SystemAction.VIEW,
      },
    ]),
  });

  const required = [
    {
      site: SystemSite.ADMIN,
      module: AdminModule.ORDER_MANAGEMENT,
      feature: SystemFeature.DEFAULT,
      action: SystemAction.EDIT,
    },
  ];

  it("bypasses all resolver DB reads for SuperAdmin users", async () => {
    const systemConfigService = {
      get: jest.fn().mockRejectedValue(new Error("relation system_configs does not exist")),
    };
    const rolePermissionRepo = createRolePermissionRepo([]);
    const actionRepo = createActionRepo();
    const mismatchRepo = {
      create: jest.fn().mockImplementation((value) => value),
      save: jest.fn().mockResolvedValue({}),
    };
    const service = new PermissionResolverService(
      systemConfigService as any,
      actionRepo as any,
      rolePermissionRepo as any,
      mismatchRepo as any,
    );

    await expect(
      service.canActivate(
        {
          id: 1,
          isSuperAdmin: true,
          _permissions: [],
        },
        required,
      ),
    ).resolves.toBe(true);
    expect(systemConfigService.get).not.toHaveBeenCalled();
    expect(rolePermissionRepo.createQueryBuilder).not.toHaveBeenCalled();
    expect(actionRepo.find).not.toHaveBeenCalled();
    expect(mismatchRepo.save).not.toHaveBeenCalled();
  });

  it("bypasses all resolver DB reads for snake_case SuperAdmin payloads", async () => {
    const systemConfigService = {
      get: jest.fn().mockRejectedValue(new Error("relation system_configs does not exist")),
    };
    const rolePermissionRepo = createRolePermissionRepo([]);
    const actionRepo = createActionRepo();
    const service = new PermissionResolverService(
      systemConfigService as any,
      actionRepo as any,
      rolePermissionRepo as any,
      {} as any,
    );

    await expect(
      service.canActivate(
        {
          id: 1,
          is_super_admin: true,
          _permissions: [],
        },
        required,
      ),
    ).resolves.toBe(true);
    expect(systemConfigService.get).not.toHaveBeenCalled();
    expect(rolePermissionRepo.createQueryBuilder).not.toHaveBeenCalled();
    expect(actionRepo.find).not.toHaveBeenCalled();
  });

  it("enforces dynamic permissions even when stored mode is legacy", async () => {
    const loggerWarnSpy = jest.spyOn(Logger.prototype, "warn").mockImplementation();
    const rolePermissionRepo = createRolePermissionRepo([
      {
        site: SystemSite.ADMIN,
        moduleKey: "orders",
        featureKey: "default",
        actionBit: SystemAction.EDIT,
      },
    ]);
    const mismatchRepo = {
      create: jest.fn().mockImplementation((value) => value),
      save: jest.fn().mockResolvedValue({}),
    };
    const service = new PermissionResolverService(
      { get: jest.fn().mockResolvedValue("legacy") } as any,
      createActionRepo() as any,
      rolePermissionRepo as any,
      mismatchRepo as any,
    );

    await expect(
      service.canActivate(
        {
          id: 1,
          _permissions: [],
        },
        required,
      ),
    ).resolves.toBe(true);
    expect(mismatchRepo.save).toHaveBeenCalled();
    loggerWarnSpy.mockRestore();
  });

  it("denies when dynamic action bit is missing", async () => {
    const loggerWarnSpy = jest.spyOn(Logger.prototype, "warn").mockImplementation();
    const rolePermissionRepo = createRolePermissionRepo([
      {
        site: SystemSite.ADMIN,
        moduleKey: "orders",
        featureKey: "default",
        actionBit: SystemAction.VIEW,
      },
    ]);
    const service = new PermissionResolverService(
      { get: jest.fn().mockResolvedValue("legacy") } as any,
      createActionRepo() as any,
      rolePermissionRepo as any,
      {} as any,
    );

    await expect(
      service.canActivate(
        {
          id: 1,
          _permissions: [
            {
              site: SystemSite.ADMIN,
              module: AdminModule.ORDER_MANAGEMENT,
              feature: SystemFeature.DEFAULT,
              action: SystemAction.VIEW,
            },
          ],
        },
        required,
      ),
    ).resolves.toBe(false);
    loggerWarnSpy.mockRestore();
  });

  it("returns dynamic result while recording mismatch", async () => {
    const loggerSpy = jest.spyOn(Logger.prototype, "error").mockImplementation();
    const loggerWarnSpy = jest.spyOn(Logger.prototype, "warn").mockImplementation();
    const rolePermissionRepo = createRolePermissionRepo([
      {
        site: SystemSite.ADMIN,
        moduleKey: "orders",
        featureKey: "default",
        actionBit: SystemAction.VIEW,
      },
    ]);
    const mismatchRepo = {
      create: jest.fn().mockImplementation((value) => value),
      save: jest.fn().mockResolvedValue({}),
    };
    const service = new PermissionResolverService(
      { get: jest.fn().mockResolvedValue("dual") } as any,
      createActionRepo() as any,
      rolePermissionRepo as any,
      mismatchRepo as any,
    );

    await expect(
      service.canActivate(
        {
          id: 1,
          _permissions: [
            {
              site: SystemSite.ADMIN,
              module: AdminModule.ORDER_MANAGEMENT,
              feature: SystemFeature.DEFAULT,
              action: SystemAction.EDIT,
            },
          ],
        },
        required,
      ),
    ).resolves.toBe(false);
    expect(mismatchRepo.save).toHaveBeenCalled();
    loggerSpy.mockRestore();
    loggerWarnSpy.mockRestore();
  });

  it("checks dynamic-key permissions directly for new modules", async () => {
    const rolePermissionRepo = createRolePermissionRepo([
      {
        site: SystemSite.ADMIN,
        moduleKey: "email",
        featureKey: "templates",
        actionBit: SystemAction.VIEW,
      },
    ]);
    const service = new PermissionResolverService(
      { get: jest.fn().mockResolvedValue("legacy") } as any,
      createActionRepo() as any,
      rolePermissionRepo as any,
      {} as any,
    );

    await expect(
      service.canActivate(
        {
          id: 1,
          _permissions: [],
        },
        [
          {
            site: SystemSite.ADMIN,
            moduleKey: "email",
            featureKey: "templates",
            actionKey: "view",
          },
        ],
      ),
    ).resolves.toBe(true);
  });
});
