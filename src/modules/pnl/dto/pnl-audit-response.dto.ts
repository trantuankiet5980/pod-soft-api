import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";

export type PnlAuditStatus =
  | "ok"
  | "missing_mapping"
  | "missing_cost"
  | "partial";

export class PnlAuditItemResponseDto {
  @ApiProperty()
  @IsNumber()
  orderItemId: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  shopifyLineItemId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  teeinblueLineItemId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  shopifySku?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  teeinblueSku?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  platformSku?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  supplierSku?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  supplierCostId?: number;

  @ApiProperty()
  @IsNumber()
  quantity: number;

  @ApiProperty()
  @IsNumber()
  price: number;

  @ApiProperty()
  @IsNumber()
  revenue: number;

  @ApiProperty()
  @IsNumber()
  shippingRevenue: number;

  @ApiProperty()
  @IsNumber()
  discountAllocated: number;

  @ApiProperty()
  @IsNumber()
  refundAllocated: number;

  @ApiProperty()
  @IsNumber()
  productCost: number;

  @ApiProperty()
  @IsNumber()
  shippingCost: number;

  @ApiProperty()
  @IsNumber()
  adCost: number;

  @ApiProperty()
  @IsNumber()
  paymentFee: number;

  @ApiProperty()
  @IsNumber()
  appFee: number;

  @ApiProperty()
  @IsNumber()
  profit: number;

  @ApiProperty()
  @IsBoolean()
  missingSupplierSku: boolean;

  @ApiProperty()
  @IsBoolean()
  missingCost: boolean;

  @ApiProperty()
  @IsBoolean()
  hasShopifyRaw: boolean;

  @ApiProperty()
  @IsBoolean()
  hasTeeinblueRaw: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  color?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  size?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  designUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  thumbnailUrl?: string;
}

export class PnlAuditOrderResponseDto {
  @ApiProperty()
  @IsNumber()
  orderId: number;

  @ApiProperty()
  @IsString()
  orderCode: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  orderName?: string;

  @ApiProperty()
  @IsDate()
  orderDate: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  shopifyOrderId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  teeinblueOrderId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  financialStatus?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fulfillmentStatus?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty()
  @IsNumber()
  itemCount: number;

  @ApiProperty()
  @IsNumber()
  mappedItemCount: number;

  @ApiProperty()
  @IsNumber()
  missingSupplierSkuCount: number;

  @ApiProperty()
  @IsNumber()
  missingCostCount: number;

  @ApiProperty()
  @IsNumber()
  missingPnlCount: number;

  @ApiProperty()
  @IsNumber()
  totalRevenue: number;

  @ApiProperty()
  @IsNumber()
  totalCost: number;

  @ApiProperty()
  @IsNumber()
  profit: number;

  @ApiProperty()
  @IsIn(["ok", "missing_mapping", "missing_cost", "partial"])
  status: PnlAuditStatus;

  @ApiProperty({ type: [PnlAuditItemResponseDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PnlAuditItemResponseDto)
  items: PnlAuditItemResponseDto[];
}
