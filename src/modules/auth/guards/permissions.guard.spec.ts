import { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PermissionsGuard } from "./permissions.guard";
import { PermissionResolverService } from "../../authorization/services/permission-resolver.service";
import {
  AdminModule,
  StaffModule,
  SystemAction,
  SystemFeature,
  SystemSite,
} from "../../authorization/entities/permission.entity";
import { RequiredPermission } from "../../../common/decorators/permissions.decorator";

describe("PermissionsGuard", () => {
  let guard: PermissionsGuard;
  let reflector: jest.Mocked<Reflector>;
  let systemConfigService: { get: jest.Mock };
  let dynamicPermissionRows: Array<{
    site: SystemSite;
    moduleKey: string;
    featureKey: string;
    actionBit: number;
  }>;

  const createContext = (user: unknown): ExecutionContext =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ user }),
      }),
    }) as unknown as ExecutionContext;

  const requirePermissions = (permissions?: RequiredPermission[]) => {
    reflector.getAllAndOverride.mockReturnValue(permissions);
  };

  beforeEach(() => {
    reflector = { getAllAndOverride: jest.fn() } as any;
    systemConfigService = { get: jest.fn().mockResolvedValue("dynamic") };
    dynamicPermissionRows = [];
    guard = new PermissionsGuard(
      reflector,
      new PermissionResolverService(
        systemConfigService as any,
        {
          query: jest.fn().mockImplementation(() => Promise.resolve(dynamicPermissionRows)),
        } as any,
        {
          create: jest.fn().mockImplementation((value) => value),
          save: jest.fn().mockResolvedValue({}),
        } as any,
      ),
    );
  });

  it("allows access when no permissions are required", async () => {
    requirePermissions(undefined);

    await expect(guard.canActivate(createContext({ id: 1 }))).resolves.toBe(true);
  });

  it("denies access when a protected endpoint has no authenticated user", async () => {
    requirePermissions([
      {
        site: SystemSite.STAFF,
        module: StaffModule.ORDER,
        action: SystemAction.VIEW,
      },
    ]);

    await expect(guard.canActivate(createContext(null))).resolves.toBe(false);
  });

  it("allows SuperAdmin to bypass explicit permission checks", async () => {
    requirePermissions([
      {
        site: SystemSite.ADMIN,
        module: AdminModule.SETTING,
        feature: SystemFeature.EMPLOYEE_MANAGEMENT,
        action: SystemAction.DELETE,
      },
    ]);

    await expect(
      guard.canActivate(createContext({ id: 1, isSuperAdmin: true, _permissions: [] })),
    ).resolves.toBe(true);
  });

  it("allows access when the aggregated action mask includes the required action", async () => {
    dynamicPermissionRows = [
      {
        site: SystemSite.ADMIN,
        moduleKey: "orders",
        featureKey: "default",
        actionBit: SystemAction.VIEW | SystemAction.EDIT,
      },
    ];
    requirePermissions([
      {
        site: SystemSite.ADMIN,
        module: AdminModule.ORDER_MANAGEMENT,
        feature: SystemFeature.DEFAULT,
        action: SystemAction.VIEW,
      },
    ]);

    const user = {
      id: 1,
      isSuperAdmin: false,
      _permissions: [
        {
          site: SystemSite.ADMIN,
          module: AdminModule.ORDER_MANAGEMENT,
          feature: SystemFeature.DEFAULT,
          action: SystemAction.VIEW,
        },
        {
          site: SystemSite.ADMIN,
          module: AdminModule.ORDER_MANAGEMENT,
          feature: SystemFeature.DEFAULT,
          action: SystemAction.EDIT,
        },
      ],
    };

    await expect(guard.canActivate(createContext(user))).resolves.toBe(true);
  });

  it("denies EDIT when the user only has VIEW on the same feature", async () => {
    dynamicPermissionRows = [
      {
        site: SystemSite.ADMIN,
        moduleKey: "orders",
        featureKey: "default",
        actionBit: SystemAction.VIEW,
      },
    ];
    requirePermissions([
      {
        site: SystemSite.ADMIN,
        module: AdminModule.ORDER_MANAGEMENT,
        feature: SystemFeature.DEFAULT,
        action: SystemAction.EDIT,
      },
    ]);

    const user = {
      id: 1,
      isSuperAdmin: false,
      _permissions: [
        {
          site: SystemSite.ADMIN,
          module: AdminModule.ORDER_MANAGEMENT,
          feature: SystemFeature.DEFAULT,
          action: SystemAction.VIEW,
        },
      ],
    };

    await expect(guard.canActivate(createContext(user))).resolves.toBe(false);
  });

  it("defaults missing required feature to SystemFeature.DEFAULT", async () => {
    dynamicPermissionRows = [
      {
        site: SystemSite.ADMIN,
        moduleKey: "cashflow",
        featureKey: "default",
        actionBit: SystemAction.VIEW,
      },
    ];
    requirePermissions([
      {
        site: SystemSite.ADMIN,
        module: AdminModule.CASH_FLOW,
        action: SystemAction.VIEW,
      },
    ]);

    const user = {
      id: 1,
      isSuperAdmin: false,
      _permissions: [
        {
          site: SystemSite.ADMIN,
          module: AdminModule.CASH_FLOW,
          feature: SystemFeature.DEFAULT,
          action: SystemAction.VIEW,
        },
      ],
    };

    await expect(guard.canActivate(createContext(user))).resolves.toBe(true);
  });

  it("denies access when the user has the right module/action but a different feature", async () => {
    dynamicPermissionRows = [
      {
        site: SystemSite.ADMIN,
        moduleKey: "operations",
        featureKey: "trello",
        actionBit: SystemAction.VIEW,
      },
    ];
    requirePermissions([
      {
        site: SystemSite.ADMIN,
        module: AdminModule.OPERATION_CENTER,
        feature: SystemFeature.MS_TEAM,
        action: SystemAction.VIEW,
      },
    ]);

    const user = {
      id: 1,
      isSuperAdmin: false,
      _permissions: [
        {
          site: SystemSite.ADMIN,
          module: AdminModule.OPERATION_CENTER,
          feature: SystemFeature.TRELLO,
          action: SystemAction.VIEW,
        },
      ],
    };

    await expect(guard.canActivate(createContext(user))).resolves.toBe(false);
  });

  it("requires every permission declared by the endpoint", async () => {
    dynamicPermissionRows = [
      {
        site: SystemSite.ADMIN,
        moduleKey: "orders",
        featureKey: "default",
        actionBit: SystemAction.VIEW,
      },
    ];
    requirePermissions([
      {
        site: SystemSite.ADMIN,
        module: AdminModule.ORDER_MANAGEMENT,
        feature: SystemFeature.DEFAULT,
        action: SystemAction.VIEW,
      },
      {
        site: SystemSite.ADMIN,
        module: AdminModule.CASH_FLOW,
        feature: SystemFeature.DEFAULT,
        action: SystemAction.VIEW,
      },
    ]);

    const user = {
      id: 1,
      isSuperAdmin: false,
      _permissions: [
        {
          site: SystemSite.ADMIN,
          module: AdminModule.ORDER_MANAGEMENT,
          feature: SystemFeature.DEFAULT,
          action: SystemAction.VIEW,
        },
      ],
    };

    await expect(guard.canActivate(createContext(user))).resolves.toBe(false);
  });
});
