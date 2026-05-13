import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AccountResponseDto {
  @ApiProperty()
  id: number;

  @ApiPropertyOptional()
  accountName: string;

  @ApiPropertyOptional()
  accountType: string;
}
