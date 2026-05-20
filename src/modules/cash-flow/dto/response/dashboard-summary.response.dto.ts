import { ApiProperty } from "@nestjs/swagger";

export class DashboardSummaryResponseDto {
  @ApiProperty()
  totalCashIn: number;

  @ApiProperty()
  totalCashOut: number;

  @ApiProperty()
  availableBalance: number;

  @ApiProperty()
  onHoldBalance: number;

  @ApiProperty()
  pendingPayout: number;

  @ApiProperty()
  forecastedPayout: number;

  @ApiProperty()
  totalCashInChange: number;

  @ApiProperty()
  totalCashOutChange: number;

  @ApiProperty()
  lastUpdated: Date;
}
