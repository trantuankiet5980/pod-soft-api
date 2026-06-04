import {
  BadRequestException,
  Body,
  Controller,
  Param,
  Post,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiPropertyOptional,
  ApiTags,
} from "@nestjs/swagger";
import { IsDateString, IsIn, IsInt, IsOptional } from "class-validator";
import { Roles } from "../../common/decorators/roles.decorator";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction } from "../authorization/entities/permission.entity";
import { SyncService } from "./sync.service";

class ShopifySyncBodyDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  updatedAtMin?: string;
}

class FullReconcileBodyDto {
  @ApiPropertyOptional({ default: 7 })
  @IsOptional()
  @IsInt()
  days?: number;

  @ApiPropertyOptional({ example: "2026-01-01" })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ example: "2026-01-31" })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ enum: ["created", "updated"], default: "created" })
  @IsOptional()
  @IsIn(["created", "updated"])
  mode?: "created" | "updated";
}

@ApiBearerAuth() // Swagger bearer auth for protected sync endpoints.
@ApiTags("sync") // Swagger tag for sync endpoints.
@Roles('Admin', 'Manager')
@Controller("sync")
@Roles('Admin', 'Manager')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post("shopify")
  @RequireAdminPermission(AdminModule.ORDER_MANAGEMENT, SystemAction.EDIT)
  @ApiOperation({ summary: "Manually sync Shopify orders into local DB" })
  syncShopify(@Body() body: ShopifySyncBodyDto) {
    return this.syncService.syncShopify(
      body.updatedAtMin ? new Date(body.updatedAtMin) : undefined,
    );
  }

  @Post("teeinblue")
  @RequireAdminPermission(AdminModule.ORDER_MANAGEMENT, SystemAction.EDIT)
  @ApiOperation({ summary: "Manually sync Teeinblue orders into local DB" })
  syncTeeinblue() {
    return this.syncService.syncTeeinblue();
  }

  @Post("order/:shopifyOrderId")
  @RequireAdminPermission(AdminModule.ORDER_MANAGEMENT, SystemAction.EDIT)
  @ApiOperation({
    summary: "Sync one Shopify order and enqueue/match Teeinblue data",
  })
  syncOrder(@Param("shopifyOrderId") shopifyOrderId: string) {
    return this.syncService.syncShopifyOrder(shopifyOrderId);
  }

  @Post("order/:shopifyOrderId/teeinblue")
  @RequireAdminPermission(AdminModule.ORDER_MANAGEMENT, SystemAction.EDIT)
  @ApiOperation({
    summary: "Re-run Teeinblue mapping for one already-synced Shopify order",
  })
  syncOrderTeeinblue(@Param("shopifyOrderId") shopifyOrderId: string) {
    return this.syncService.syncTeeinblueForShopifyOrder(shopifyOrderId);
  }

  @Post("reconcile")
  @RequireAdminPermission(AdminModule.ORDER_MANAGEMENT, SystemAction.EDIT)
  @ApiOperation({ summary: "Run reconcile for recent days or a date range" })
  fullReconcile(@Body() body: FullReconcileBodyDto) {
    if (body.startDate || body.endDate) {
      if (!body.startDate || !body.endDate) {
        throw new BadRequestException(
          "startDate and endDate are required for date range reconcile",
        );
      }
      const startDate = this.parseRangeStart(body.startDate);
      const endDate = this.parseRangeEnd(body.endDate);
      if (startDate > endDate) {
        throw new BadRequestException("startDate must be before endDate");
      }
      return this.syncService.reconcileRange({
        startDate,
        endDate,
        mode: body.mode ?? "created",
      });
    }
    return this.syncService.fullReconcile(body.days ?? 7);
  }

  private parseRangeStart(value: string): Date {
    return this.isDateOnly(value)
      ? new Date(`${value}T00:00:00.000Z`)
      : new Date(value);
  }

  private parseRangeEnd(value: string): Date {
    return this.isDateOnly(value)
      ? new Date(`${value}T23:59:59.999Z`)
      : new Date(value);
  }

  private isDateOnly(value: string): boolean {
    return /^\d{4}-\d{2}-\d{2}$/.test(value);
  }
}
