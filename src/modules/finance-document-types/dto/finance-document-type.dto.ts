import { IsString, IsBoolean, IsNumber, IsOptional, IsEnum, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { FinanceDocCategory } from '../../finance-documents/enums/finance-doc-category.enum';
import { FinanceBaseKind } from '../../finance-documents/enums/finance-base-kind.enum';

export class CreateFinanceDocumentTypeDto {
  @ApiProperty()
  @IsString()
  code: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  catalogCode?: string;

  @ApiProperty()
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ enum: FinanceDocCategory })
  @IsEnum(FinanceDocCategory)
  category: FinanceDocCategory;

  @ApiProperty({ enum: FinanceBaseKind })
  @IsEnum(FinanceBaseKind)
  baseKind: FinanceBaseKind;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsOptional()
  creatorRoles?: string[];

  @ApiPropertyOptional({ default: 1 })
  @IsNumber()
  @IsOptional()
  requiredApprovalCount?: number;
}

export class UpdateFinanceDocumentTypeDto extends PartialType(CreateFinanceDocumentTypeDto) {
  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
