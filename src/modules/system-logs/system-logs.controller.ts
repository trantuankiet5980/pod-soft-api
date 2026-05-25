import { Controller, Get } from "@nestjs/common";
import { SystemLogsService } from "./system-logs.service";
import { ApiTags, ApiOperation, ApiCookieAuth, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("System Logs")
@ApiCookieAuth()
@ApiBearerAuth()
@Controller("system-logs")
export class SystemLogsController {
  constructor(private readonly systemLogsService: SystemLogsService) {}

  @Get()
  @ApiOperation({ summary: "Get all system logs" })
  findAll() {
    return this.systemLogsService.findAll();
  }
}
