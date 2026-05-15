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

  @ApiProperty()
  status: string;

  @ApiProperty()
  createdAt: Date;

  @ApiPropertyOptional({ type: OrderFinanceResponseDto })
  finance?: OrderFinanceResponseDto;
}
