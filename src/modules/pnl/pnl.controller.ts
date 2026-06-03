import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Roles } from "../../common/decorators/roles.decorator";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { AdminModule, SystemAction } from "../authorization/entities/permission.entity";
import { ManualMapPnlItemDto } from "./dto/manual-map-pnl-item.dto";
import { PnlAuditFilterDto } from "./dto/pnl-audit-filter.dto";
import { PnlAuditOrderResponseDto } from "./dto/pnl-audit-response.dto";
import { PnlOrderFilterDto } from "./dto/pnl-order-filter.dto";
import { PnlOrderResponseDto } from "./dto/pnl-order-response.dto";
import { PnlSummaryResponseDto } from "./dto/pnl-summary-response.dto";
import { PnlService } from "./pnl.service";

const PNL_SWAGGER_TAG = "pnl";
const SWAGGER_BEARER_AUTH = "bearer";

@ApiTags(PNL_SWAGGER_TAG)
@ApiBearerAuth(SWAGGER_BEARER_AUTH)
@Roles('Admin', 'Manager')
@Controller("pnl")
export class PnlController {
  constructor(private readonly pnlService: PnlService) {}

  @Get("audit")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Audit P&L mapping state from local database" })
  @ApiResponse({
    status: 200,
    type: PaginatedResponseDto<PnlAuditOrderResponseDto>,
  })
  async findAuditOrders(@Query() filter: PnlAuditFilterDto) {
    return this.pnlService.findAuditOrders(filter);
  }

  @Get("audit/:id")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get P&L mapping audit for one order" })
  @ApiResponse({ status: 200, type: PnlAuditOrderResponseDto })
  async findAuditOrder(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<PnlAuditOrderResponseDto> {
    return this.pnlService.findAuditOrder(id);
  }

  @Post("audit/:id/recalculate")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.EDIT)
  @ApiOperation({
    summary: "Recalculate P&L for one order and return audit state",
  })
  @ApiResponse({ status: 200, type: PnlAuditOrderResponseDto })
  async recalculateAuditOrder(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<PnlAuditOrderResponseDto> {
    return this.pnlService.recalculateAndFindAuditOrder(id);
  }

  @Patch("audit/items/:orderItemId/manual-map")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.EDIT)
  @ApiOperation({
    summary:
      "Manually map supplier SKU/cost for an order item and recalculate P&L",
  })
  @ApiResponse({ status: 200, type: PnlAuditOrderResponseDto })
  async manualMapItem(
    @Param("orderItemId", ParseIntPipe) orderItemId: number,
    @Body() dto: ManualMapPnlItemDto,
  ): Promise<PnlAuditOrderResponseDto> {
    return this.pnlService.manualMapItem(orderItemId, dto);
  }

  @Get("orders")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get P&L orders from local database" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<PnlOrderResponseDto> })
  async findOrders(@Query() filter: PnlOrderFilterDto) {
    return this.pnlService.findOrders(filter);
  }

  @Get("summary")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get aggregated P&L summary from local database" })
  @ApiResponse({ status: 200, type: PnlSummaryResponseDto })
  async findSummary(
    @Query() filter: PnlOrderFilterDto,
  ): Promise<PnlSummaryResponseDto> {
    return this.pnlService.findSummary(filter);
  }

  @Get("orders/:id")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get P&L detail for one local order" })
  @ApiResponse({ status: 200, type: PnlOrderResponseDto })
  async findOrder(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<PnlOrderResponseDto> {
    return this.pnlService.findOrder(id);
  }
}
