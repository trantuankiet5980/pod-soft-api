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
  ApiBearerAuth,
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { RolesService } from "../services/roles.service";
import { CreateRoleDto } from "../dto/create-role.dto";
import { UpdateRoleDto } from "../dto/update-role.dto";
import { RoleResponseDto } from "../dto/role-response.dto";
import { PaginationDto } from "../../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../../common/dto/paginated-response.dto";
import { RequireAdminPermission } from "../../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../entities/permission.entity";
import { AuditLog } from "../../../common/decorators/audit-log.decorator";
import { AuditLogInterceptor } from "../../../common/interceptors/audit-log.interceptor";

@Roles('Admin', 'Manager')
@Controller("roles")
@ApiTags("Roles")
@ApiBearerAuth()
@Roles('Admin', 'Manager')
@UseInterceptors(AuditLogInterceptor)
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.ROLES)
  @ApiOperation({ summary: "Create a new role with optional permission IDs" })
  @ApiResponse({ status: 201, type: RoleResponseDto })
  @AuditLog("Users & Roles", "Roles", "Created role {name}")
  async create(@Body() dto: CreateRoleDto): Promise<RoleResponseDto> {
    const role = await this.rolesService.create(dto);
    return plainToInstance(RoleResponseDto, role);
  }

  @Get()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.ROLES)
  @ApiOperation({ summary: "List all roles with pagination and search" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<RoleResponseDto> })
  async findAll(@Query() paginationDto: PaginationDto) {
    const result = await this.rolesService.findAll(paginationDto);
    return {
      ...result,
      data: result.data.map((r) => plainToInstance(RoleResponseDto, r)),
    };
  }

  @Get(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.ROLES)
  @ApiOperation({ summary: "Get role by ID (includes permissions array)" })
  @ApiResponse({ status: 200, type: RoleResponseDto })
  async findOne(@Param("id", ParseIntPipe) id: number): Promise<RoleResponseDto> {
    const role = await this.rolesService.findOne(id);
    return plainToInstance(RoleResponseDto, role);
  }

  @Patch(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.ROLES)
  @ApiOperation({ summary: "Update role. Pass permissionIds to replace the full permission set" })
  @ApiResponse({ status: 200, type: RoleResponseDto })
  @AuditLog("Users & Roles", "Roles", "Updated role")
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateRoleDto,
    @Req() req: any,
  ): Promise<RoleResponseDto> {
    const role = await this.rolesService.update(id, dto);
    req['auditLogAction'] = `Updated role ${role.name}`;
    return plainToInstance(RoleResponseDto, role);
  }

  @Delete(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.ROLES)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a role" })
  @ApiResponse({ status: 204 })
  @AuditLog("Users & Roles", "Roles", "Deleted role")
  async remove(@Param("id", ParseIntPipe) id: number, @Req() req: any): Promise<void> {
    const role = await this.rolesService.findOne(id);
    req['auditLogAction'] = `Deleted role ${role.name}`;
    await this.rolesService.remove(id);
  }
}
