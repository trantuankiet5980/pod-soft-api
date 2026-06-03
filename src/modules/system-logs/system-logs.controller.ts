import { Roles } from "../../common/decorators/roles.decorator";
import { Controller, Get, Query } from "@nestjs/common";
import { SystemLogsService } from "./system-logs.service";
import { ApiTags, ApiOperation, ApiCookieAuth, ApiBearerAuth } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../authorization/entities/permission.entity";

@ApiTags("System Logs")
@ApiCookieAuth()
@ApiBearerAuth()
@Roles('Admin', 'Manager')
@Controller("system-logs")
@Roles('Admin', 'Manager')
export class SystemLogsController {
  constructor(private readonly systemLogsService: SystemLogsService) {}

  @Get()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.AUDIT_REPORT)
  @ApiOperation({ summary: "Get all system logs" })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.systemLogsService.findAll(paginationDto);
  }
}
