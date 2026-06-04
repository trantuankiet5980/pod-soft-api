import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Permission } from "./entities/permission.entity";
import { Role } from "./entities/role.entity";
import { Group } from "./entities/group.entity";
import { RolesService } from "./services/roles.service";
import { GroupsService } from "./services/groups.service";
import { RolesController } from "./controllers/roles.controller";
import { GroupsController } from "./controllers/groups.controller";
import { PermissionsController } from "./controllers/permissions.controller";
import { AssignController } from "./controllers/assign.controller";

import { User } from "../users/entities/user.entity";
import { AssignService } from "./services/assign.service";

import { UserRole } from "./entities/user-role.entity";
import { GroupRole } from "./entities/group-role.entity";
import { PermissionResolverService } from "./services/permission-resolver.service";
import { RbacAction } from "./entities/rbac-action.entity";
import { RbacModule } from "./entities/rbac-module.entity";
import { RbacFeature } from "./entities/rbac-feature.entity";
import { RbacFeatureAction } from "./entities/rbac-feature-action.entity";
import { RbacFeatureAlias } from "./entities/rbac-feature-alias.entity";
import { RbacRolePermission } from "./entities/rbac-role-permission.entity";
import { RbacAuditLog } from "./entities/rbac-audit-log.entity";
import { RbacResolverMismatch } from "./entities/rbac-resolver-mismatch.entity";
import { SystemConfig } from "./entities/system-config.entity";
import { SystemConfigService } from "./services/system-config.service";
import { RbacAuditService } from "./services/rbac-audit.service";
import { RbacManagementService } from "./services/rbac-management.service";
import { RbacController } from "./controllers/rbac.controller";
import { NavItem } from "../nav-items/entities/nav-item.entity";
import { EmailModule } from "../email/email.module";

@Module({
  imports: [
    EmailModule,
    TypeOrmModule.forFeature([
      Permission,
      Role,
      Group,
      User,
      UserRole,
      GroupRole,
      RbacAction,
      RbacModule,
      RbacFeature,
      RbacFeatureAction,
      RbacFeatureAlias,
      RbacRolePermission,
      RbacAuditLog,
      RbacResolverMismatch,
      SystemConfig,
      NavItem,
    ]),
  ],
  providers: [
    RolesService,
    GroupsService,
    AssignService,
    PermissionResolverService,
    SystemConfigService,
    RbacAuditService,
    RbacManagementService,
  ],
  controllers: [
    RolesController,
    GroupsController,
    PermissionsController,
    AssignController,
    RbacController,
  ],
  exports: [
    TypeOrmModule,
    RolesService,
    GroupsService,
    AssignService,
    PermissionResolverService,
    SystemConfigService,
    RbacAuditService,
    RbacManagementService,
  ],
})
export class AuthorizationModule {}
