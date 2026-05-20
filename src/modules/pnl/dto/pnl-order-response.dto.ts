import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PnlItemResponseDto {
  @ApiProperty()
  orderItemId: number;

  @ApiPropertyOptional()
  supplierCostId?: number;

  @ApiPropertyOptional()
  title?: string;

  @ApiPropertyOptional()
  supplierSku?: string;

  @ApiProperty()
  quantity: number;

  @ApiProperty()
  revenue: number;

  @ApiProperty()
  shippingRevenue: number;

  @ApiProperty()
  discountAllocated: number;

  @ApiProperty()
  refundAllocated: number;

  @ApiProperty()
  productCost: number;

  @ApiProperty()
  shippingCost: number;

  @ApiProperty()
  paymentFee: number;

  @ApiProperty()
  adCost: number;

  @ApiProperty()
  appFee: number;

  @ApiProperty()
  profit: number;

  @ApiProperty()
  missingCost: boolean;
}

export class PnlOrderResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  orderCode: string;

  @ApiPropertyOptional()
  shopifyOrderId?: string;

  @ApiPropertyOptional()
  teeinblueOrderId?: string;

  @ApiProperty()
  orderDate: Date;

  @ApiPropertyOptional()
  currency?: string;

  @ApiProperty()
  revenue: number;

  @ApiProperty()
  cost: number;

  @ApiProperty()
  profit: number;

  @ApiProperty()
  missingSupplierSkuCount: number;

  @ApiProperty()
  missingCostCount: number;

  @ApiProperty({ type: [PnlItemResponseDto] })
  items: PnlItemResponseDto[];
}
