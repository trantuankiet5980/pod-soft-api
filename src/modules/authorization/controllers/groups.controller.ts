import { Roles } from "../../../common/decorators/roles.decorator";
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  Req,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiCookieAuth,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { GroupsService } from "../services/groups.service";
import { CreateGroupDto } from "../dto/create-group.dto";
import { UpdateGroupDto } from "../dto/update-group.dto";
import { GroupResponseDto } from "../dto/group-response.dto";
import { PaginationDto } from "../../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../../common/dto/paginated-response.dto";
import { RequireAdminPermission } from "../../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../entities/permission.entity";
import { AuditLog } from "../../../common/decorators/audit-log.decorator";
import { AuditLogInterceptor } from "../../../common/interceptors/audit-log.interceptor";
import { AuthenticatedOnly } from "../../../common/decorators/authenticated-only.decorator";


@ApiTags("Groups")
@ApiBearerAuth()
@ApiCookieAuth()
@Roles('Admin', 'Manager', 'Employee')
@Controller("groups")
@UseInterceptors(AuditLogInterceptor)
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Post()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.GROUPS)
  @ApiOperation({ summary: "Create a new group" })
  @ApiResponse({ status: 201, type: GroupResponseDto })
  @AuditLog("Users & Roles", "Groups", "Created group {name}")
  async create(@Body() dto: CreateGroupDto): Promise<GroupResponseDto> {
    const group = await this.groupsService.create(dto);
    return plainToInstance(GroupResponseDto, group);
  }

  @Get()
  @AuthenticatedOnly()
  @ApiOperation({ summary: "List all groups with pagination and search" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<GroupResponseDto> })
  async findAll(@Query() paginationDto: PaginationDto, @Req() req: any) {
    const result = await this.groupsService.findAll(paginationDto, req.user);
    return {
      ...result,
      data: result.data.map((g) => plainToInstance(GroupResponseDto, g)),
    };
  }

  @Get(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.GROUPS)
  @ApiOperation({ summary: "Get group by ID (includes roles and their permissions)" })
  @ApiResponse({ status: 200, type: GroupResponseDto })
  async findOne(@Param("id", ParseIntPipe) id: number): Promise<GroupResponseDto> {
    const group = await this.groupsService.findOne(id);
    return plainToInstance(GroupResponseDto, group);
  }

  @Patch(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.GROUPS)
  @ApiOperation({ summary: "Update group name or description" })
  @ApiResponse({ status: 200, type: GroupResponseDto })
  @AuditLog("Users & Roles", "Groups", "Updated group {name}")
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateGroupDto,
  ): Promise<GroupResponseDto> {
    const group = await this.groupsService.update(id, dto);
    return plainToInstance(GroupResponseDto, group);
  }

  @Post(":id/roles")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.ASSIGNMENT)
  @ApiOperation({ summary: "Replace roles assigned to a group" })
  @ApiResponse({ status: 200, type: GroupResponseDto })
  @AuditLog("Users & Roles", "Assignments", "Updated roles for group")
  async updateRolesForGroup(
    @Param("id", ParseIntPipe) id: number,
    @Body("roleIds") roleIds: number[] = [],
    @Req() req: any,
  ): Promise<GroupResponseDto> {
    const group = await this.groupsService.updateRolesForGroup(id, roleIds, req.user?.id ?? null);
    req["auditLogAction"] = `Updated roles for group ${group.name}`;
    return plainToInstance(GroupResponseDto, group);
  }

  @Delete(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.GROUPS)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a group" })
  @ApiResponse({ status: 204 })
  @AuditLog("Users & Roles", "Groups", "Deleted group ID {id}")
  async remove(@Param("id", ParseIntPipe) id: number, @Req() req: any): Promise<void> {
    const group = await this.groupsService.findOne(id);
    req['auditLogAction'] = `Deleted group ${group.name}`;
    await this.groupsService.remove(id);
  }

}
