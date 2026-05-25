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

import { User } from "../users/entities/user.entity";

@Module({
  imports: [TypeOrmModule.forFeature([Permission, Role, Group, User])],
  providers: [RolesService, GroupsService],
  controllers: [RolesController, GroupsController, PermissionsController],
  exports: [TypeOrmModule, RolesService, GroupsService],
})
export class AuthorizationModule {}
