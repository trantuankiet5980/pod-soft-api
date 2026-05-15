import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

class ReferenceItemDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;
}

export class CashFlowTransactionResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  txnCode: string;

  @ApiProperty()
  platform: ReferenceItemDto;

  @ApiPropertyOptional()
  destinationAccount: ReferenceItemDto;

  @ApiProperty()
  amount: number;

  @ApiPropertyOptional()
  customerPaidAmount: number;

  @ApiProperty()
  currentStatus: string;

  @ApiPropertyOptional()
  holdType: string;

  @ApiPropertyOptional()
  holdReason: string;

  @ApiPropertyOptional()
  eta: Date;

  @ApiPropertyOptional()
  releasedAt: Date;

  @ApiPropertyOptional()
  arrivedAt: Date;

  @ApiPropertyOptional()
  notes: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
