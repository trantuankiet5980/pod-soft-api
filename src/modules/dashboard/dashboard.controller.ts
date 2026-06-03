import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Roles } from "../../common/decorators/roles.decorator";
import {
  DashboardOverviewResponseDto,
  DashboardRefreshResponseDto,
} from "./dto/dashboard-overview-response.dto";
import {
  DashboardQueryDto,
  DashboardRefreshDto,
} from "./dto/dashboard-query.dto";
import { DashboardService } from "./dashboard.service";

@ApiTags("dashboard")
@ApiBearerAuth()
@Roles("Admin", "Manager")
@Controller("dashboard")
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get("commerce")
  @ApiOperation({
    summary: "Get precomputed commerce dashboard metrics",
  })
  @ApiResponse({ status: 200, type: DashboardOverviewResponseDto })
  getCommerceOverview(
    @Query() query: DashboardQueryDto,
  ): Promise<DashboardOverviewResponseDto> {
    return this.dashboardService.getCommerceOverview(query);
  }

  @Post("commerce/refresh")
  @ApiOperation({
    summary: "Refresh precomputed commerce dashboard metrics",
  })
  @ApiResponse({ status: 200, type: DashboardRefreshResponseDto })
  refreshCommerceDashboard(
    @Body() body: DashboardRefreshDto,
  ): Promise<DashboardRefreshResponseDto> {
    return this.dashboardService.refreshDashboardMetrics(body);
  }
}
