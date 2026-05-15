import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CashFlowResponseDto {
  @ApiProperty()
  id: number;

  @ApiPropertyOptional()
  orderId: number;

  @ApiPropertyOptional()
  platformId: number;

  @ApiPropertyOptional()
  destinationAccountId: number;

  @ApiPropertyOptional()
  amountExpected: number;

  @ApiPropertyOptional()
  currentStatus: string;

  @ApiPropertyOptional()
  holdReason: string;

  @ApiPropertyOptional()
  expectedPayoutDate: Date;

  @ApiProperty()
  updatedAt: Date;
}
