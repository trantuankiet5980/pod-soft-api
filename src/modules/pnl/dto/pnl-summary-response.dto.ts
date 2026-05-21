import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsArray, IsNumber, IsString, ValidateNested } from "class-validator";

export class PnlSummaryTotalsDto {
  @ApiProperty()
  @IsNumber()
  orderCount: number;

  @ApiProperty()
  @IsNumber()
  itemCount: number;

  @ApiProperty()
  @IsNumber()
  revenue: number;

  @ApiProperty()
  @IsNumber()
  productCost: number;

  @ApiProperty()
  @IsNumber()
  adCost: number;

  @ApiProperty()
  @IsNumber()
  shippingCost: number;

  @ApiProperty()
  @IsNumber()
  platformFee: number;

  @ApiProperty()
  @IsNumber()
  grossProfit: number;

  @ApiProperty()
  @IsNumber()
  netProfit: number;

  @ApiProperty()
  @IsNumber()
  totalCost: number;

  @ApiProperty()
  @IsNumber()
  acos: number;

  @ApiProperty()
  @IsNumber()
  roas: number;

  @ApiProperty()
  @IsNumber()
  roi: number;

  @ApiProperty()
  @IsNumber()
  netMargin: number;
}

export class PnlSummaryIssueDto {
  @ApiProperty()
  @IsNumber()
  missingCostOrders: number;

  @ApiProperty()
  @IsNumber()
  missingCostItems: number;

  @ApiProperty()
  @IsNumber()
  missingSupplierSkuOrders: number;

  @ApiProperty()
  @IsNumber()
  missingSupplierSkuItems: number;

  @ApiProperty()
  @IsNumber()
  missingAdsOrders: number;

  @ApiProperty()
  @IsNumber()
  negativeProfitOrders: number;
}

export class PnlSummaryTrendDto {
  @ApiProperty()
  @IsString()
  date: string;

  @ApiProperty()
  @IsNumber()
  orderCount: number;

  @ApiProperty()
  @IsNumber()
  revenue: number;

  @ApiProperty()
  @IsNumber()
  adCost: number;

  @ApiProperty()
  @IsNumber()
  grossProfit: number;

  @ApiProperty()
  @IsNumber()
  netProfit: number;

  @ApiProperty()
  @IsNumber()
  acos: number;

  @ApiProperty()
  @IsNumber()
  netMargin: number;
}

export class PnlSummaryPlatformDto {
  @ApiProperty()
  @IsString()
  platform: string;

  @ApiProperty()
  @IsNumber()
  orderCount: number;

  @ApiProperty()
  @IsNumber()
  revenue: number;

  @ApiProperty()
  @IsNumber()
  totalCost: number;

  @ApiProperty()
  @IsNumber()
  netProfit: number;

  @ApiProperty()
  @IsNumber()
  acos: number;

  @ApiProperty()
  @IsNumber()
  netMargin: number;
}

export class PnlSummarySkuDto {
  @ApiProperty()
  @IsString()
  supplierSku: string;

  @ApiProperty()
  @IsString()
  title: string;

  @ApiProperty()
  @IsNumber()
  orderCount: number;

  @ApiProperty()
  @IsNumber()
  itemCount: number;

  @ApiProperty()
  @IsNumber()
  revenue: number;

  @ApiProperty()
  @IsNumber()
  totalCost: number;

  @ApiProperty()
  @IsNumber()
  netProfit: number;

  @ApiProperty()
  @IsNumber()
  netMargin: number;
}

export class PnlSummarySupplierDto {
  @ApiProperty()
  @IsString()
  supplierName: string;

  @ApiProperty()
  @IsNumber()
  orderCount: number;

  @ApiProperty()
  @IsNumber()
  itemCount: number;

  @ApiProperty()
  @IsNumber()
  revenue: number;

  @ApiProperty()
  @IsNumber()
  totalCost: number;

  @ApiProperty()
  @IsNumber()
  netProfit: number;

  @ApiProperty()
  @IsNumber()
  netMargin: number;
}

export class PnlSummaryResponseDto {
  @ApiProperty({ type: PnlSummaryTotalsDto })
  @ValidateNested()
  @Type(() => PnlSummaryTotalsDto)
  totals: PnlSummaryTotalsDto;

  @ApiProperty({ type: PnlSummaryIssueDto })
  @ValidateNested()
  @Type(() => PnlSummaryIssueDto)
  issues: PnlSummaryIssueDto;

  @ApiProperty({ type: [PnlSummaryTrendDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PnlSummaryTrendDto)
  trends: PnlSummaryTrendDto[];

  @ApiProperty({ type: [PnlSummaryPlatformDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PnlSummaryPlatformDto)
  platforms: PnlSummaryPlatformDto[];

  @ApiProperty({ type: [PnlSummarySkuDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PnlSummarySkuDto)
  topSkus: PnlSummarySkuDto[];

  @ApiProperty({ type: [PnlSummarySkuDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PnlSummarySkuDto)
  bottomSkus: PnlSummarySkuDto[];

  @ApiProperty({ type: [PnlSummarySupplierDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PnlSummarySupplierDto)
  suppliers: PnlSummarySupplierDto[];
}
