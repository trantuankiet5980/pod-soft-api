import { Roles } from "../../../common/decorators/roles.decorator";
import { Controller, Get, Query } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiResponse, ApiCookieAuth, ApiQuery, ApiBearerAuth } from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Permission, SystemSite, AdminModule, SystemAction, SystemFeature } from "../entities/permission.entity";
import { PermissionResponseDto } from "../dto/permission-response.dto";
import { RequireAdminPermission } from "../../../common/decorators/permissions.decorator";

@ApiTags("permissions")
@ApiBearerAuth()
@ApiCookieAuth()
@Roles('Admin', 'Manager')
@Controller("permissions")
@Roles('Admin', 'Manager')
export class PermissionsController {
  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
  ) {}

  @Get()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.ROLES)
  @ApiOperation({
    summary: "List all seeded permissions. Use site query to filter by Admin or Staff site.",
  })
  @ApiQuery({ name: "site", required: false, enum: SystemSite })
  @ApiResponse({ status: 200, type: [PermissionResponseDto] })
  async findAll(
    @Query("site") site?: string,
  ): Promise<PermissionResponseDto[]> {
    const where = site !== undefined ? { site: Number(site) as SystemSite } : {};
    const permissions = await this.permissionRepository.find({
      where,
      order: { site: "ASC", module: "ASC", feature: "ASC", action: "ASC" },
    });
    return permissions.map((p) => plainToInstance(PermissionResponseDto, p));
  }
}
