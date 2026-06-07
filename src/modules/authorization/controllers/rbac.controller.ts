import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { Roles } from "../../../common/decorators/roles.decorator";
import { RequireAdminPermission } from "../../../common/decorators/permissions.decorator";
import {
  AdminModule,
  SystemAction,
  SystemFeature,
} from "../entities/permission.entity";
import {
  RbacManagementService,
  RoleMatrixEntry,
} from "../services/rbac-management.service";

@ApiTags("RBAC")
@ApiBearerAuth()
@ApiCookieAuth()
@Roles("Admin")
@Controller("rbac")
export class RbacController {
  constructor(private readonly rbacManagementService: RbacManagementService) {}

  @Get("metadata")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.ROLES)
  @ApiOperation({ summary: "Get dynamic RBAC modules, features and actions" })
  getMetadata() {
    return this.rbacManagementService.getMetadata();
  }

  @Get("roles/:id/matrix")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.ROLES)
  @ApiOperation({ summary: "Get role permission matrix" })
  getRoleMatrix(@Param("id", ParseIntPipe) id: number) {
    return this.rbacManagementService.getRoleMatrix(id);
  }

  @Put("roles/:id/matrix")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.ROLES)
  @ApiOperation({ summary: "Replace role permission matrix; reason is required" })
  updateRoleMatrix(
    @Param("id", ParseIntPipe) id: number,
    @Body("permissions") permissions: RoleMatrixEntry[],
    @Body("reason") reason: string,
    @Req() req: any,
  ) {
    return this.rbacManagementService.updateRoleMatrix(id, permissions, reason, {
      userId: req.user?.id ?? null,
      ipAddress: this.getClientIp(req),
      userAgent: this.getUserAgent(req),
    });
  }

  @Get("users/:id/preview")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.ASSIGNMENT)
  @ApiOperation({ summary: "Preview effective dynamic permissions for a user" })
  previewUserPermissions(@Param("id", ParseIntPipe) id: number) {
    return this.rbacManagementService.previewUserPermissions(id);
  }

  @Get("groups/:id/preview")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.GROUPS)
  @ApiOperation({ summary: "Preview effective dynamic permissions for a group" })
  previewGroupPermissions(@Param("id", ParseIntPipe) id: number) {
    return this.rbacManagementService.previewGroupPermissions(id);
  }

  @Get("navigation/validate")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.NAVIGATION_MENU)
  @ApiOperation({ summary: "Validate navigation items against RBAC metadata" })
  validateNavigation() {
    return this.rbacManagementService.validateNavigation();
  }

  @Get("modules/export")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.ROLES)
  @ApiOperation({ summary: "Export RBAC module metadata as JSON" })
  exportModules() {
    return this.rbacManagementService.exportModules();
  }

  @Post("modules/import")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.ROLES)
  @ApiOperation({ summary: "Import RBAC module metadata JSON; reason is required" })
  importModules(@Body() body: any, @Req() req: any) {
    return this.rbacManagementService.importModules(body, body?.reason, {
      userId: req.user?.id ?? null,
      ipAddress: this.getClientIp(req),
      userAgent: this.getUserAgent(req),
    });
  }

  @Get("config/resolver-mode")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.ROLES)
  @ApiOperation({ summary: "Get RBAC resolver mode" })
  getResolverMode() {
    return this.rbacManagementService.getResolverMode();
  }

  @Put("config/resolver-mode")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.ROLES)
  @ApiOperation({ summary: "Set RBAC resolver mode; reason is required" })
  setResolverMode(
    @Body("mode") mode: string,
    @Body("reason") reason: string,
    @Req() req: any,
  ) {
    return this.rbacManagementService.setResolverMode(mode, reason, {
      userId: req.user?.id ?? null,
      ipAddress: this.getClientIp(req),
      userAgent: this.getUserAgent(req),
    });
  }

  @Get("change-logs")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.AUDIT_REPORT)
  @ApiOperation({ summary: "List RBAC change logs" })
  getChangeLogs(@Query("limit") limit?: string) {
    return this.rbacManagementService.getChangeLogs(limit ? Number(limit) : undefined);
  }

  @Get("audit-logs")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.AUDIT_REPORT)
  @ApiOperation({ summary: "List RBAC change logs (legacy alias)" })
  getAuditLogs(@Query("limit") limit?: string) {
    return this.rbacManagementService.getChangeLogs(limit ? Number(limit) : undefined);
  }

  private getClientIp(request: any): string | null {
    const forwardedFor = request.headers?.["x-forwarded-for"];
    const rawIp = Array.isArray(forwardedFor)
      ? forwardedFor[0]
      : forwardedFor || request.ip || request.socket?.remoteAddress;

    return rawIp ? String(rawIp).split(",")[0].trim().slice(0, 45) : null;
  }

  private getUserAgent(request: any): string | null {
    const userAgent = request.headers?.["user-agent"];
    return userAgent ? String(userAgent).slice(0, 255) : null;
  }
}
