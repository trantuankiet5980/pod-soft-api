import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ImportHistoryResponseDto {
  @ApiProperty()
  id: number;

  @ApiPropertyOptional()
  fileName: string;

  @ApiProperty()
  uploadDate: Date;

  @ApiPropertyOptional()
  uploadedById: number;

  @ApiPropertyOptional()
  status: string;
}
