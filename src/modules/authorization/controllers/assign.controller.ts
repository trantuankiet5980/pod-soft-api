import { Roles } from "../../../common/decorators/roles.decorator";
import { Controller, Get, Post, Delete, Put, Param, Body, ParseIntPipe, HttpCode, HttpStatus, Req, UseInterceptors } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Role } from '../entities/role.entity';
import { User } from '../../users/entities/user.entity';
import { Group } from '../entities/group.entity';
import { AssignService } from '../services/assign.service';
import { AssignUsersDto, AssignGroupsDto } from '../dto/assign.dto';
import { AuditLogInterceptor } from '../../../common/interceptors/audit-log.interceptor';
import { AuditLog } from '../../../common/decorators/audit-log.decorator';
import { Roles as RolesDecorator } from '../../../common/decorators/roles.decorator';
import { RequireAdminPermission } from '../../../common/decorators/permissions.decorator';
import { AdminModule, SystemAction, SystemFeature } from '../entities/permission.entity';

@ApiTags('Authorization - Assignment') // added MR-005 fix
@Roles('Admin', 'Manager')
@Controller('assign')
@ApiBearerAuth() // added MR-005 fix
@RolesDecorator('Admin', 'Manager')
@UseInterceptors(AuditLogInterceptor)
export class AssignController {
  constructor(
    private readonly assignService: AssignService,
    @InjectRepository(Role) private roleRepo: Repository<Role>,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Group) private groupRepo: Repository<Group>,
  ) { }

  @Get()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.ASSIGNMENT)
  @ApiOperation({ summary: 'Get all assignments (users and groups)' })
  @ApiResponse({ status: 200, description: 'List of assignments' })
  async getAllAssignments() {
    return this.assignService.getAllAssignments();
  }

  @Post('roles/:id/users')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.ASSIGNMENT)
  @ApiOperation({ summary: 'Assign users to a role' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Users assigned successfully' })
  @HttpCode(HttpStatus.OK)
  @AuditLog("Users & Roles", "Assignments", "Assigned users to role")
  async assignUsersToRole(
    @Param('id', ParseIntPipe) roleId: number,
    @Body() dto: AssignUsersDto,
    @Req() req: any,
  ) {
    const assignedById = req.user?.id || 1; // fallback to 1 if no user in req for some reason
    await this.assignService.assignUsersToRole(roleId, dto.userIds, assignedById);

    if (dto.userIds.length > 0) {
      const role = await this.roleRepo.findOne({ where: { id: roleId } });
      const users = await this.userRepo.find({ where: { id: In(dto.userIds) } });
      const userNames = users.map(u => u.fullName || u.username).join(', ');
      req['auditLogAction'] = `Assigned users ${userNames} to role ${role?.name || roleId}`;
    }
    return { message: 'Users assigned successfully' };
  }

  @Delete('roles/:id/users')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.ASSIGNMENT)
  @ApiOperation({ summary: 'Remove users from a role' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Users removed successfully' })
  @HttpCode(HttpStatus.OK)
  @AuditLog("Users & Roles", "Assignments", "Removed users from role")
  async removeUsersFromRole(
    @Param('id', ParseIntPipe) roleId: number,
    @Body() dto: AssignUsersDto,
    @Req() req: any,
  ) {
    await this.assignService.removeUsersFromRole(roleId, dto.userIds);
    if (dto.userIds.length > 0) {
      const role = await this.roleRepo.findOne({ where: { id: roleId } });
      const users = await this.userRepo.find({ where: { id: In(dto.userIds) } });
      const userNames = users.map(u => u.fullName || u.username).join(', ');
      req['auditLogAction'] = `Removed users ${userNames} from role ${role?.name || roleId}`;
    }
    return { message: 'Users removed successfully' };
  }

  @Put('roles/:id/users')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.ASSIGNMENT)
  @ApiOperation({ summary: 'Update (replace) all users for a role' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Users updated successfully' })
  @HttpCode(HttpStatus.OK)
  @AuditLog("Users & Roles", "Assignments", "Updated users for role")
  async updateUsersForRole(
    @Param('id', ParseIntPipe) roleId: number,
    @Body() dto: AssignUsersDto,
    @Req() req: any,
  ) {
    const assignedById = req.user?.id || 1;
    await this.assignService.updateUsersForRole(roleId, dto.userIds, assignedById);
    const role = await this.roleRepo.findOne({ where: { id: roleId } });
    req['auditLogAction'] = `Updated users for role ${role?.name || roleId}`;
    return { message: 'Users updated successfully' };
  }

  @Post('roles/:id/groups')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.ASSIGNMENT)
  @ApiOperation({ summary: 'Assign groups to a role' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Groups assigned successfully' })
  @HttpCode(HttpStatus.OK)
  @AuditLog("Users & Roles", "Assignments", "Assigned groups to role")
  async assignGroupsToRole(
    @Param('id', ParseIntPipe) roleId: number,
    @Body() dto: AssignGroupsDto,
    @Req() req: any,
  ) {
    const assignedById = req.user?.id || 1;
    await this.assignService.assignGroupsToRole(roleId, dto.groupIds, assignedById);

    if (dto.groupIds.length > 0) {
      const role = await this.roleRepo.findOne({ where: { id: roleId } });
      const groups = await this.groupRepo.find({ where: { id: In(dto.groupIds) } });
      const groupNames = groups.map(g => g.name).join(', ');
      req['auditLogAction'] = `Assigned groups ${groupNames} to role ${role?.name || roleId}`;
    }
    return { message: 'Groups assigned successfully' };
  }

  @Delete('roles/:id/groups')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.ASSIGNMENT)
  @ApiOperation({ summary: 'Remove groups from a role' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Groups removed successfully' })
  @HttpCode(HttpStatus.OK)
  @AuditLog("Users & Roles", "Assignments", "Removed groups from role")
  async removeGroupsFromRole(
    @Param('id', ParseIntPipe) roleId: number,
    @Body() dto: AssignGroupsDto,
    @Req() req: any,
  ) {
    await this.assignService.removeGroupsFromRole(roleId, dto.groupIds);
    if (dto.groupIds.length > 0) {
      const role = await this.roleRepo.findOne({ where: { id: roleId } });
      const groups = await this.groupRepo.find({ where: { id: In(dto.groupIds) } });
      const groupNames = groups.map(g => g.name).join(', ');
      req['auditLogAction'] = `Removed groups ${groupNames} from role ${role?.name || roleId}`;
    }
    return { message: 'Groups removed successfully' };
  }

  @Put('roles/:id/groups')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.ASSIGNMENT)
  @ApiOperation({ summary: 'Update (replace) all groups for a role' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Groups updated successfully' })
  @HttpCode(HttpStatus.OK)
  @AuditLog("Users & Roles", "Assignments", "Updated groups for role")
  async updateGroupsForRole(
    @Param('id', ParseIntPipe) roleId: number,
    @Body() dto: AssignGroupsDto,
    @Req() req: any,
  ) {
    const assignedById = req.user?.id || 1;
    await this.assignService.updateGroupsForRole(roleId, dto.groupIds, assignedById);
    const role = await this.roleRepo.findOne({ where: { id: roleId } });
    req['auditLogAction'] = `Updated groups for role ${role?.name || roleId}`;
    return { message: 'Groups updated successfully' };
  }
}
