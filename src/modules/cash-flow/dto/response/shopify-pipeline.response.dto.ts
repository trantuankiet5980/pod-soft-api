import { ApiProperty } from "@nestjs/swagger";

export class ShopifyPipelineResponseDto {
  @ApiProperty()
  customerPaid: number;

  @ApiProperty()
  pendingShopify: number;

  @ApiProperty()
  availableInShopify: number;

  @ApiProperty()
  withdrawalRequested: number;

  @ApiProperty()
  pingpong: number;

  @ApiProperty()
  bossBank: number;
}
