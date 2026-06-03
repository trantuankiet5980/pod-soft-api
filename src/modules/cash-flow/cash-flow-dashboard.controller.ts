import { Roles } from "../../common/decorators/roles.decorator";
import { Controller, Get, Post } from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction } from "../authorization/entities/permission.entity";
import { CashFlowDashboardService } from "./cash-flow-dashboard.service";
import { CashFlowSummaryService } from "./cash-flow-summary.service";
import { DashboardSummaryResponseDto } from "./dto/response/dashboard-summary.response.dto";
import { ShopifyPipelineResponseDto } from "./dto/response/shopify-pipeline.response.dto";
import { MarketplacePipelineItemDto } from "./dto/response/marketplace-pipeline.response.dto";
import { OnHoldStatsResponseDto } from "./dto/response/on-hold-stats.response.dto";
import { PayoutForecastResponseDto } from "./dto/response/payout-forecast.response.dto";
import { MoneyStatusByPlatformDto } from "./dto/response/money-status.response.dto";
import { CashDistributionResponseDto } from "./dto/response/cash-distribution.response.dto";

@ApiTags("cash-flow-dashboard")
@ApiBearerAuth()
@Roles('Admin', 'Manager')
@Controller("cash-flow/dashboard")
@Roles('Admin', 'Manager')
export class CashFlowDashboardController {
  constructor(
    private readonly dashboardService: CashFlowDashboardService,
    private readonly summaryService: CashFlowSummaryService,
  ) {}

  @Post("summary/trigger")
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.EDIT)
  @ApiOperation({
    summary: "Manually trigger the daily cash summary calculation",
  })
  @ApiResponse({ status: 200 })
  async triggerSummary() {
    return this.summaryService.calculateDailySummary();
  }

  @Get("summary")
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.VIEW)
  @ApiOperation({ summary: "Get 6 KPI cards for dashboard" })
  @ApiResponse({ status: 200, type: DashboardSummaryResponseDto })
  async getSummary(): Promise<DashboardSummaryResponseDto> {
    return this.dashboardService.getSummary();
  }

  @Get("shopify-pipeline")
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.VIEW)
  @ApiOperation({ summary: "Get Shopify cash flow pipeline" })
  @ApiResponse({ status: 200, type: ShopifyPipelineResponseDto })
  async getShopifyPipeline(): Promise<ShopifyPipelineResponseDto> {
    return this.dashboardService.getShopifyPipeline();
  }

  @Get("marketplace-pipeline")
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.VIEW)
  @ApiOperation({ summary: "Get Marketplace pipeline (Amazon, Etsy, TikTok)" })
  @ApiResponse({ status: 200, type: [MarketplacePipelineItemDto] })
  async getMarketplacePipeline(): Promise<MarketplacePipelineItemDto[]> {
    return this.dashboardService.getMarketplacePipeline();
  }

  @Get("on-hold-stats")
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.VIEW)
  @ApiOperation({ summary: "Get On-hold statistics and breakdown" })
  @ApiResponse({ status: 200, type: OnHoldStatsResponseDto })
  async getOnHoldStats(): Promise<OnHoldStatsResponseDto> {
    return this.dashboardService.getOnHoldStats();
  }

  @Get("payout-forecast")
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.VIEW)
  @ApiOperation({ summary: "Get 7-day payout forecast and accuracy" })
  @ApiResponse({ status: 200, type: PayoutForecastResponseDto })
  async getPayoutForecast(): Promise<PayoutForecastResponseDto> {
    return this.dashboardService.getPayoutForecast();
  }

  @Get("money-status")
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.VIEW)
  @ApiOperation({ summary: "Get money status bar chart by platform" })
  @ApiResponse({ status: 200, type: [MoneyStatusByPlatformDto] })
  async getMoneyStatus(): Promise<MoneyStatusByPlatformDto[]> {
    return this.dashboardService.getMoneyStatus();
  }

  @Get("cash-distribution")
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.VIEW)
  @ApiOperation({ summary: "Get cash distribution donut chart" })
  @ApiResponse({ status: 200, type: CashDistributionResponseDto })
  async getCashDistribution(): Promise<CashDistributionResponseDto> {
    return this.dashboardService.getCashDistribution();
  }
}
