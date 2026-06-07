import { IsString, IsEnum, IsOptional, IsArray, ValidateNested, IsInt } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class SubItemDto {
  @ApiProperty()
  @IsString()
  label: string;

  @ApiProperty()
  @IsString()
  href: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  feature?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  module?: string;
}

export class CreateNavItemDto {
  @ApiProperty()
  @IsString()
  key: string;

  @ApiProperty()
  @IsString()
  label: string;

  @ApiProperty()
  @IsString()
  href: string;

  @ApiProperty()
  @IsString()
  icon: string;

  @ApiProperty({ enum: ['manager', 'employee'] })
  @IsEnum(['manager', 'employee'])
  view: 'manager' | 'employee';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  sectionKey?: string;

  @ApiProperty({ type: [SubItemDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SubItemDto)
  subItems?: SubItemDto[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  position?: number;
}

