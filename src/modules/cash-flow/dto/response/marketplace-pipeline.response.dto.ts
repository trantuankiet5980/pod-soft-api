import { ApiProperty } from "@nestjs/swagger";

export class MarketplacePipelineItemDto {
  @ApiProperty()
  platform: string;

  @ApiProperty()
  hold: number;

  @ApiProperty()
  released: number;

  @ApiProperty()
  disbursing: number;

  @ApiProperty()
  arrived: number;
}
