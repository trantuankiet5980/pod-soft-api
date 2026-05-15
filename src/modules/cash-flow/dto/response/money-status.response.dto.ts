import { ApiProperty } from "@nestjs/swagger";

export class MoneyStatusByPlatformDto {
  @ApiProperty()
  platform: string;

  @ApiProperty()
  available: number;

  @ApiProperty()
  onHold: number;
}
