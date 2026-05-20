import { ApiProperty } from "@nestjs/swagger";

class PlatformHoldDto {
  @ApiProperty()
  platform: string;

  @ApiProperty()
  amount: number;
}

export class OnHoldStatsResponseDto {
  @ApiProperty()
  total: number;

  @ApiProperty()
  standardHold: number;

  @ApiProperty()
  disputeRefundHold: number;

  @ApiProperty({ type: [PlatformHoldDto] })
  byPlatform: PlatformHoldDto[];
}
