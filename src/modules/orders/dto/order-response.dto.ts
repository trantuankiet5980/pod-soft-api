import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class OrderFinanceResponseDto {
  @ApiProperty()
  orderId: number;

  @ApiProperty()
  baseCost: number;

  @ApiProperty()
  adsCost: number;

  @ApiProperty()
  shippingCost: number;

  @ApiProperty()
  otherCost: number;

  @ApiProperty()
  netProfit: number;
}

export class OrderItemResponseDto {
  @ApiProperty()
  id: number;

  @ApiPropertyOptional()
  shopifyLineItemId?: string;

  @ApiPropertyOptional()
  teeinblueLineItemId?: string;

  @ApiPropertyOptional()
  title?: string;

  @ApiProperty()
  quantity: number;

  @ApiProperty()
  price: number;

  @ApiPropertyOptional()
  shopifySku?: string;

  @ApiPropertyOptional()
  teeinblueSku?: string;

  @ApiPropertyOptional()
  platformSku?: string;

  @ApiPropertyOptional()
  supplierSku?: string;

  @ApiPropertyOptional()
  designUrl?: string;

  @ApiPropertyOptional()
  thumbnailUrl?: string;
}

export class OrderResponseDto {
  @ApiProperty()
  id: number;

  @ApiPropertyOptional()
  platformId: number;

  @ApiProperty()
  orderCode: string;

  @ApiProperty()
  orderDate: Date;

  @ApiPropertyOptional()
  customerName: string;

  @ApiProperty()
  totalRevenue: number;

  @ApiPropertyOptional()
  shopifyOrderId?: string;

  @ApiPropertyOptional()
  teeinblueOrderId?: string;

  @ApiPropertyOptional()
  orderName?: string;

  @ApiPropertyOptional()
  financialStatus?: string;

  @ApiPropertyOptional()
  fulfillmentStatus?: string;

  @ApiPropertyOptional()
  currency?: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  createdAt: Date;

  @ApiPropertyOptional({ type: OrderFinanceResponseDto })
  finance?: OrderFinanceResponseDto;

  @ApiPropertyOptional({ type: [OrderItemResponseDto] })
  items?: OrderItemResponseDto[];
}
