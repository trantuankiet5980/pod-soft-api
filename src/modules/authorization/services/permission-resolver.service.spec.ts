import { Logger } from "@nestjs/common";
import { PermissionResolverService } from "./permission-resolver.service";
import {
  AdminModule,
  SystemAction,
  SystemFeature,
  SystemSite,
} from "../entities/permission.entity";

describe("PermissionResolverService", () => {
  const required = [
    {
      site: SystemSite.ADMIN,
      module: AdminModule.ORDER_MANAGEMENT,
      feature: SystemFeature.DEFAULT,
      action: SystemAction.EDIT,
    },
  ];

  it("enforces dynamic permissions even when stored mode is legacy", async () => {
    const loggerWarnSpy = jest.spyOn(Logger.prototype, "warn").mockImplementation();
    const rolePermissionRepo = {
      query: jest.fn().mockResolvedValue([
        {
          site: SystemSite.ADMIN,
          moduleKey: "orders",
          featureKey: "default",
          actionBit: SystemAction.EDIT,
        },
      ]),
    };
    const mismatchRepo = {
      create: jest.fn().mockImplementation((value) => value),
      save: jest.fn().mockResolvedValue({}),
    };
    const service = new PermissionResolverService(
      { get: jest.fn().mockResolvedValue("legacy") } as any,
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
    const rolePermissionRepo = {
      query: jest.fn().mockResolvedValue([
        {
          site: SystemSite.ADMIN,
          moduleKey: "orders",
          featureKey: "default",
          actionBit: SystemAction.VIEW,
        },
      ]),
    };
    const service = new PermissionResolverService(
      { get: jest.fn().mockResolvedValue("legacy") } as any,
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
    const rolePermissionRepo = {
      query: jest.fn().mockResolvedValue([
        {
          site: SystemSite.ADMIN,
          moduleKey: "orders",
          featureKey: "default",
          actionBit: SystemAction.VIEW,
        },
      ]),
    };
    const mismatchRepo = {
      create: jest.fn().mockImplementation((value) => value),
      save: jest.fn().mockResolvedValue({}),
    };
    const service = new PermissionResolverService(
      { get: jest.fn().mockResolvedValue("dual") } as any,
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
    const rolePermissionRepo = {
      query: jest
        .fn()
        .mockResolvedValueOnce([
          {
            site: SystemSite.ADMIN,
            moduleKey: "email",
            featureKey: "templates",
            actionBit: SystemAction.VIEW,
          },
        ])
        .mockResolvedValueOnce([
          {
            key: "view",
            bitValue: SystemAction.VIEW,
          },
        ]),
    };
    const service = new PermissionResolverService(
      { get: jest.fn().mockResolvedValue("legacy") } as any,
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
