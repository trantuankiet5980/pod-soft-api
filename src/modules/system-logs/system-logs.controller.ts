import { Roles } from "../../common/decorators/roles.decorator";
import { Controller, Get, Query } from "@nestjs/common";
import { SystemLogsService } from "./system-logs.service";
import { ApiTags, ApiOperation, ApiCookieAuth, ApiBearerAuth } from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";

@ApiTags("System Logs")
@ApiCookieAuth()
@ApiBearerAuth()
@Roles('Admin', 'Manager')
@Controller("system-logs")
export class SystemLogsController {
  constructor(private readonly systemLogsService: SystemLogsService) {}

  @Get()
  @ApiOperation({ summary: "Get all system logs" })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.systemLogsService.findAll(paginationDto);
  }
}
