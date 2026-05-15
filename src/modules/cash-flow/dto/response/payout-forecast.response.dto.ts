import { ApiProperty } from "@nestjs/swagger";

class ForecastItemDto {
  @ApiProperty()
  platform: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  expectedDate: Date;
}

export class PayoutForecastResponseDto {
  @ApiProperty({ type: [ForecastItemDto] })
  forecasts: ForecastItemDto[];

  @ApiProperty()
  forecastAccuracy: number;
}
