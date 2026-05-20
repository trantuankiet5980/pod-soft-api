import { Body, Controller, Param, Post } from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiPropertyOptional,
  ApiTags,
} from "@nestjs/swagger";
import { IsDateString, IsOptional, IsInt } from "class-validator";
import { Public } from "../../common/decorators/public.decorator";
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
}

@ApiTags("sync")
@ApiBearerAuth()
@Controller("sync")
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post("shopify")
  @Public()
  @ApiOperation({ summary: "Manually sync Shopify orders into local DB" })
  syncShopify(@Body() body: ShopifySyncBodyDto) {
    return this.syncService.syncShopify(
      body.updatedAtMin ? new Date(body.updatedAtMin) : undefined,
    );
  }

  @Post("teeinblue")
  @Public()
  @ApiOperation({ summary: "Manually sync Teeinblue orders into local DB" })
  syncTeeinblue() {
    return this.syncService.syncTeeinblue();
  }

  @Post("order/:shopifyOrderId")
  @Public()
  @ApiOperation({
    summary: "Sync one Shopify order and enqueue/match Teeinblue data",
  })
  syncOrder(@Param("shopifyOrderId") shopifyOrderId: string) {
    return this.syncService.syncShopifyOrder(shopifyOrderId);
  }

  @Post("order/:shopifyOrderId/teeinblue")
  @Public()
  @ApiOperation({
    summary: "Re-run Teeinblue mapping for one already-synced Shopify order",
  })
  syncOrderTeeinblue(@Param("shopifyOrderId") shopifyOrderId: string) {
    return this.syncService.syncTeeinblueForShopifyOrder(shopifyOrderId);
  }

  @Post("reconcile")
  @Public()
  @ApiOperation({ summary: "Run full reconcile for recent days" })
  fullReconcile(@Body() body: FullReconcileBodyDto) {
    return this.syncService.fullReconcile(body.days ?? 7);
  }
}
