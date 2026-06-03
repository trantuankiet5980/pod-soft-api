import { IsString, IsNumber, IsOptional, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateFinanceDocumentDto {
  @ApiProperty()
  @IsNumber()
  typeId: number;

  @ApiProperty()
  @IsString()
  documentNo: string;

  @ApiProperty()
  @IsString()
  documentDate: string;

  @ApiProperty()
  @IsNumber()
  amount: number;

  @ApiProperty()
  @IsString()
  reason: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional()
  @IsObject()
  @IsOptional()
  payload?: any;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  linkedDocumentId?: number;
}

export class UpdateFinanceDocumentDto {
  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  amount?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  reason?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional()
  @IsObject()
  @IsOptional()
  payload?: any;
}

export class ApproveFinanceDocumentDto {
  @ApiProperty()
  @IsString()
  decision: 'APPROVE' | 'REJECT';

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  comment?: string;
}
