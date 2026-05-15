import { ApiProperty } from "@nestjs/swagger";

class DistributionItemDto {
  @ApiProperty()
  accountName: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  percentage: number;
}

export class CashDistributionResponseDto {
  @ApiProperty()
  total: number;

  @ApiProperty({ type: [DistributionItemDto] })
  items: DistributionItemDto[];
}
