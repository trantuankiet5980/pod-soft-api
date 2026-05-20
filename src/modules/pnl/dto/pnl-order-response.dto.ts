import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from "class-validator";

export class PnlItemResponseDto {
  @ApiProperty()
  @IsNumber()
  orderItemId: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  supplierCostId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  supplierSku?: string;

  @ApiProperty()
  @IsNumber()
  quantity: number;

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
  paymentFee: number;

  @ApiProperty()
  @IsNumber()
  adCost: number;

  @ApiProperty()
  @IsNumber()
  appFee: number;

  @ApiProperty()
  @IsNumber()
  profit: number;

  @ApiProperty()
  @IsBoolean()
  missingCost: boolean;
}

export class PnlOrderResponseDto {
  @ApiProperty()
  @IsNumber()
  id: number;

  @ApiProperty()
  @IsString()
  orderCode: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  shopifyOrderId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  teeinblueOrderId?: string;

  @ApiProperty()
  @IsDate()
  orderDate: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiProperty()
  @IsNumber()
  revenue: number;

  @ApiProperty()
  @IsNumber()
  cost: number;

  @ApiProperty()
  @IsNumber()
  profit: number;

  @ApiProperty()
  @IsNumber()
  missingSupplierSkuCount: number;

  @ApiProperty()
  @IsNumber()
  missingCostCount: number;

  @ApiProperty({ type: [PnlItemResponseDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PnlItemResponseDto)
  items: PnlItemResponseDto[];
}
