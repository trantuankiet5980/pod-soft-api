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
  HttpStatus,
  HttpCode,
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
import { UsersService } from "./users.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UserResponseDto } from "./dto/user-response.dto";
import { ChangePasswordDto } from "./dto/change-password.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequestUser } from "../../common/types/request-user.interface";
import { AuditLog } from "../../common/decorators/audit-log.decorator";
import { AuditLogInterceptor } from "../../common/interceptors/audit-log.interceptor";
import { AuthenticatedOnly } from "../../common/decorators/authenticated-only.decorator";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../authorization/entities/permission.entity";
import { getEffectiveRole, getRoleNames } from "./utils/user-access.util";

@Controller("users")
@ApiTags("Users") // Swagger tags for user management (MR-005a)
@ApiCookieAuth()
@ApiBearerAuth() // JWT Authentication required (MR-005b)
@UseInterceptors(AuditLogInterceptor)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  private toUserResponse(user: any): UserResponseDto {
    return plainToInstance(UserResponseDto, {
      ...user,
      role: getEffectiveRole(user),
      roles: getRoleNames(user),
    });
  }

  @Post()
  @Roles('Admin')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({ summary: "Create a new user (Admin only)" })
  @ApiResponse({ status: 201, type: UserResponseDto })
  @AuditLog("Users & Roles", "Users", "Created user {username}")
  async create(@Body() createUserDto: CreateUserDto): Promise<UserResponseDto> {
    const user = await this.usersService.create(createUserDto);
    const fullUser = await this.usersService.findOneOrFail(user.id);
    return this.toUserResponse(fullUser);
  }

  @Get()
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({
    summary: "Get all users with search & pagination (Admin, Manager only)",
  })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<UserResponseDto> })
  async findAll(@Query() paginationDto: PaginationDto) {
    const result = await this.usersService.findAll(paginationDto);
    return {
      ...result,
      data: result.data.map((user) => this.toUserResponse(user)),
    };
  }

  @Get(":id")
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({ summary: "Get user by ID" })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<UserResponseDto> {
    const user = await this.usersService.findOneOrFail(id);
    return this.toUserResponse(user);
  }

  @Patch(":id")
  @Roles('Admin')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({ summary: "Update user (Admin only)" })
  @ApiResponse({ status: 200, type: UserResponseDto })
  @AuditLog("Users & Roles", "Users", "Updated user ID {id}")
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const user = await this.usersService.update(id, updateUserDto);
    return this.toUserResponse(user);
  }

  @Delete(":id")
  @Roles('Admin')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.EMPLOYEE_MANAGEMENT)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft delete user (Admin only)" })
  @ApiResponse({ status: 204 })
  @AuditLog("Users & Roles", "Users", "Deleted user ID {id}")
  async remove(@Param("id", ParseIntPipe) id: number, @Req() req: any): Promise<void> {
    const user = await this.usersService.findOneOrFail(id);
    req['auditLogAction'] = `Deleted user ${user.username}`;
    await this.usersService.remove(id);
  }

  @Get(":id/activity-logs")
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.AUDIT_REPORT)
  @ApiOperation({ summary: "Get user system logs" })
  @ApiResponse({ status: 200 })
  async getUserSystemLogs(@Param("id", ParseIntPipe) id: number) {
    return this.usersService.getUserSystemLogs(id);
  }

  @Get("me/nav-preferences")
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Get current user navigation preferences" })
  @ApiResponse({ status: 200 })
  async getNavPreference(@CurrentUser() user: RequestUser): Promise<{ manager: string[]; employee: string[]; global?: string[]; subItems?: Record<string, string[]> }> {
    return this.usersService.getNavPreference(user.id);
  }

  @Patch("me/nav-preferences")
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Update current user navigation preferences" })
  @ApiResponse({ status: 204 })
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateNavPreference(
    @CurrentUser() user: RequestUser,
    @Body("navOrder") navOrder: { manager: string[]; employee: string[]; global?: string[]; subItems?: Record<string, string[]> },
  ): Promise<void> {
    await this.usersService.updateNavPreference(user.id, navOrder);
  }

  @Patch("me/password")
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Change current user password" })
  @ApiResponse({ status: 204 })
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @CurrentUser() user: RequestUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    await this.usersService.changePassword(user.id, dto);
  }
}
