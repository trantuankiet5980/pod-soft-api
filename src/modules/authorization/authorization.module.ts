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

@Module({
  imports: [TypeOrmModule.forFeature([Permission, Role, Group, User, UserRole, GroupRole])],
  providers: [RolesService, GroupsService, AssignService],
  controllers: [RolesController, GroupsController, PermissionsController, AssignController],
  exports: [TypeOrmModule, RolesService, GroupsService, AssignService],
})
export class AuthorizationModule {}
