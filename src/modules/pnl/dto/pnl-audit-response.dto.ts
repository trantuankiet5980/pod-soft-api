import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export type PnlAuditStatus = 'ok' | 'missing_mapping' | 'missing_cost' | 'partial';

export class PnlAuditItemResponseDto {
  @ApiProperty()
  orderItemId: number;

  @ApiPropertyOptional()
  shopifyLineItemId?: string;

  @ApiPropertyOptional()
  teeinblueLineItemId?: string;

  @ApiPropertyOptional()
  title?: string;

  @ApiPropertyOptional()
  shopifySku?: string;

  @ApiPropertyOptional()
  teeinblueSku?: string;

  @ApiPropertyOptional()
  platformSku?: string;

  @ApiPropertyOptional()
  supplierSku?: string;

  @ApiPropertyOptional()
  supplierCostId?: number;

  @ApiProperty()
  quantity: number;

  @ApiProperty()
  price: number;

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
  adCost: number;

  @ApiProperty()
  paymentFee: number;

  @ApiProperty()
  appFee: number;

  @ApiProperty()
  profit: number;

  @ApiProperty()
  missingSupplierSku: boolean;

  @ApiProperty()
  missingCost: boolean;

  @ApiProperty()
  hasShopifyRaw: boolean;

  @ApiProperty()
  hasTeeinblueRaw: boolean;

  @ApiPropertyOptional()
  color?: string;

  @ApiPropertyOptional()
  size?: string;

  @ApiPropertyOptional()
  designUrl?: string;

  @ApiPropertyOptional()
  thumbnailUrl?: string;
}

export class PnlAuditOrderResponseDto {
  @ApiProperty()
  orderId: number;

  @ApiProperty()
  orderCode: string;

  @ApiPropertyOptional()
  orderName?: string;

  @ApiProperty()
  orderDate: Date;

  @ApiPropertyOptional()
  shopifyOrderId?: string;

  @ApiPropertyOptional()
  teeinblueOrderId?: string;

  @ApiPropertyOptional()
  financialStatus?: string;

  @ApiPropertyOptional()
  fulfillmentStatus?: string;

  @ApiPropertyOptional()
  currency?: string;

  @ApiProperty()
  itemCount: number;

  @ApiProperty()
  mappedItemCount: number;

  @ApiProperty()
  missingSupplierSkuCount: number;

  @ApiProperty()
  missingCostCount: number;

  @ApiProperty()
  missingPnlCount: number;

  @ApiProperty()
  totalRevenue: number;

  @ApiProperty()
  totalCost: number;

  @ApiProperty()
  profit: number;

  @ApiProperty()
  status: PnlAuditStatus;

  @ApiProperty({ type: [PnlAuditItemResponseDto] })
  items: PnlAuditItemResponseDto[];
}
