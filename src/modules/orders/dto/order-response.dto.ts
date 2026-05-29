import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type, Expose } from "class-transformer";
import {
  IsArray,
  IsDate,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";
import { PlatformResponseDto } from "../../platforms/dto/platform-response.dto";

export class OrderFinanceResponseDto {
  @ApiProperty()
  @IsNumber()
  orderId: number;

  @ApiProperty()
  @IsNumber()
  baseCost: number;

  @ApiProperty()
  @IsNumber()
  adsCost: number;

  @ApiProperty()
  @IsNumber()
  shippingCost: number;

  @ApiProperty()
  @IsNumber()
  otherCost: number;

  @ApiProperty()
  @IsNumber()
  netProfit: number;
}

export class OrderItemResponseDto {
  @ApiProperty()
  @IsNumber()
  id: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  platformLineItemId?: string;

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

  @ApiProperty()
  @IsNumber()
  quantity: number;

  @ApiProperty()
  @IsNumber()
  price: number;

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
  @IsString()
  designUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  productImageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  supplierName?: string;

  @ApiPropertyOptional()
  @Expose()
  @IsOptional()
  @IsNumber()
  baseCost?: number;

  @ApiPropertyOptional()
  @Expose()
  @IsOptional()
  @IsNumber()
  shippingCost?: number;

  @ApiPropertyOptional()
  @Expose()
  @IsOptional()
  @IsNumber()
  adCost?: number;
}

export class OrderResponseDto {
  @ApiProperty()
  @IsNumber()
  id: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  platformId: number;

  @ApiPropertyOptional({ type: PlatformResponseDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => PlatformResponseDto)
  platform?: PlatformResponseDto;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  platformCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  platformOrderId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  platformOrderName?: string;

  @ApiProperty()
  @IsString()
  orderCode: string;

  @ApiProperty()
  @IsDate()
  orderDate: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  customerName: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  shippingAddress?: string;

  @ApiProperty()
  @IsNumber()
  totalRevenue: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  refundTotal?: number;

  @ApiPropertyOptional({ enum: ["pending", "completed", "failed"] })
  @IsOptional()
  @IsString()
  refundStatus?: string;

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
  orderName?: string;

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
  @IsString()
  status: string;

  @ApiProperty()
  @IsDate()
  createdAt: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDate()
  platformUpdatedAt?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDate()
  lastPlatformSyncAt?: Date;

  @ApiPropertyOptional({ type: OrderFinanceResponseDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => OrderFinanceResponseDto)
  finance?: OrderFinanceResponseDto;

  @ApiPropertyOptional({ type: [OrderItemResponseDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderItemResponseDto)
  items?: OrderItemResponseDto[];
}
