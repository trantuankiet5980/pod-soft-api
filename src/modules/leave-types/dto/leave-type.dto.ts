import { IsString, IsBoolean, IsNumber, IsOptional, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateLeaveTypeDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsString()
  code: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  approvalCatalogCode?: string;

  @ApiPropertyOptional({ default: 12 })
  @IsNumber()
  @IsOptional()
  defaultDays?: number;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  isPaid?: boolean;

  // Policy fields
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  resetType?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(12)
  resetMonth?: number;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  allowRollover?: boolean;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  maxRolloverDays?: number;
}

export class UpdateLeaveTypeDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  approvalCatalogCode?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  defaultDays?: number;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isPaid?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
