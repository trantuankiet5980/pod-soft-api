import { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PermissionsGuard } from "./permissions.guard";
import { UsersService } from "../../users/users.service";
import {
  SystemSite,
  AdminModule,
  StaffModule,
  SystemFeature,
  SystemAction,
  Permission,
} from "../../authorization/entities/permission.entity";

describe("PermissionsGuard", () => {
  let guard: PermissionsGuard;
  let reflector: jest.Mocked<Reflector>;
  let usersService: jest.Mocked<UsersService>;
  const permission = (
    input: Omit<Permission, "description"> & { description?: string },
  ): Permission => ({
    ...input,
    description: input.description ?? "Test permission",
  });

  beforeEach(() => {
    reflector = { getAllAndOverride: jest.fn() } as any;
    usersService = { getUserPermissions: jest.fn() } as any;
    guard = new PermissionsGuard(reflector, usersService);
  });

  it("should allow access if no permissions are required", async () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ user: { id: 1 } }),
      }),
    } as unknown as ExecutionContext;

    expect(await guard.canActivate(context)).toBe(true);
  });

  it("should deny access if user is not present in request", async () => {
    reflector.getAllAndOverride.mockReturnValue([
      { site: SystemSite.STAFF, module: StaffModule.ORDER, action: SystemAction.VIEW },
    ]);

    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ user: null }),
      }),
    } as unknown as ExecutionContext;

    expect(await guard.canActivate(context)).toBe(false);
  });

  it("should allow access for super admin bypassing all permissions", async () => {
    reflector.getAllAndOverride.mockReturnValue([
      { site: SystemSite.ADMIN, module: AdminModule.SETTING, feature: SystemFeature.EMPLOYEE_MANAGEMENT, action: SystemAction.DELETE },
    ]);

    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ user: { id: 1, isSuperAdmin: true } }),
      }),
    } as unknown as ExecutionContext;

    expect(await guard.canActivate(context)).toBe(true);
    expect(usersService.getUserPermissions).not.toHaveBeenCalled();
  });

  it("should correctly aggregate bitwise permissions and allow access", async () => {
    // User has VIEW (1) and EDIT (4) on Admin → OrderManagement → DEFAULT
    // Guard is asking for VIEW (1) → should pass because (1 | 4) & 1 === 1
    reflector.getAllAndOverride.mockReturnValue([
      { site: SystemSite.ADMIN, module: AdminModule.ORDER_MANAGEMENT, feature: SystemFeature.DEFAULT, action: SystemAction.VIEW },
    ]);

    usersService.getUserPermissions.mockResolvedValue([
      { id: 1, site: SystemSite.ADMIN, module: AdminModule.ORDER_MANAGEMENT, feature: SystemFeature.DEFAULT, action: SystemAction.VIEW, description: "" },
      { id: 2, site: SystemSite.ADMIN, module: AdminModule.ORDER_MANAGEMENT, feature: SystemFeature.DEFAULT, action: SystemAction.EDIT, description: "" },
    ]);

    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ user: { id: 1, isSuperAdmin: false } }),
      }),
    } as unknown as ExecutionContext;

    expect(await guard.canActivate(context)).toBe(true);
  });

  it("should deny access if user lacks the required bitwise permission", async () => {
    // User has VIEW (1) and EDIT (4). Aggregated mask = 5.
    // Guard requires DELETE (8). (5 & 8) !== 8 → false.
    reflector.getAllAndOverride.mockReturnValue([
      { site: SystemSite.ADMIN, module: AdminModule.ORDER_MANAGEMENT, feature: SystemFeature.DEFAULT, action: SystemAction.DELETE },
    ]);

    usersService.getUserPermissions.mockResolvedValue([
      { id: 1, site: SystemSite.ADMIN, module: AdminModule.ORDER_MANAGEMENT, feature: SystemFeature.DEFAULT, action: SystemAction.VIEW, description: "" },
      { id: 2, site: SystemSite.ADMIN, module: AdminModule.ORDER_MANAGEMENT, feature: SystemFeature.DEFAULT, action: SystemAction.EDIT, description: "" },
    ]);

    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ user: { id: 1, isSuperAdmin: false } }),
      }),
    } as unknown as ExecutionContext;

    expect(await guard.canActivate(context)).toBe(false);
  });

  it("should use SystemFeature.DEFAULT when feature is not provided in required permission", async () => {
    // Decorator omits `feature`, guard defaults it to SystemFeature.DEFAULT (0)
    reflector.getAllAndOverride.mockReturnValue([
      { site: SystemSite.ADMIN, module: AdminModule.CASH_FLOW, action: SystemAction.VIEW },
    ]);

    usersService.getUserPermissions.mockResolvedValue([
      { id: 3, site: SystemSite.ADMIN, module: AdminModule.CASH_FLOW, feature: SystemFeature.DEFAULT, action: SystemAction.VIEW, description: "" },
    ]);

    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ user: { id: 1, isSuperAdmin: false } }),
      }),
    } as unknown as ExecutionContext;

    expect(await guard.canActivate(context)).toBe(true);
  });

  it("should match feature-specific permissions (e.g. Operation Center → Trello)", async () => {
    // User only has Trello VIEW, not MS_TEAM VIEW
    reflector.getAllAndOverride.mockReturnValue([
      { site: SystemSite.ADMIN, module: AdminModule.OPERATION_CENTER, feature: SystemFeature.MS_TEAM, action: SystemAction.VIEW },
    ]);

    usersService.getUserPermissions.mockResolvedValue([
      { id: 4, site: SystemSite.ADMIN, module: AdminModule.OPERATION_CENTER, feature: SystemFeature.TRELLO, action: SystemAction.VIEW, description: "" },
    ]);

    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ user: { id: 1, isSuperAdmin: false } }),
      }),
    } as unknown as ExecutionContext;

    // TRELLO feature !== MS_TEAM feature → no mask match → false
    expect(await guard.canActivate(context)).toBe(false);
  });
});
