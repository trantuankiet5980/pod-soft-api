import { IsString, IsEnum, IsOptional, IsArray, ValidateNested, IsInt } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

class UpdateSubItemDto {
  @ApiPropertyOptional()
  @IsString()
  label: string;

  @ApiPropertyOptional()
  @IsString()
  href: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  feature?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  module?: string;
}

export class UpdateNavItemDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  key?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  label?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  href?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiPropertyOptional({ enum: ['manager', 'employee'] })
  @IsOptional()
  @IsEnum(['manager', 'employee'])
  view?: 'manager' | 'employee';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  sectionKey?: string | null;

  @ApiPropertyOptional({ type: [UpdateSubItemDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateSubItemDto)
  subItems?: UpdateSubItemDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  position?: number;
}


