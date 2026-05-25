import { IsString, IsEnum, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class SubItemDto {
  @ApiProperty()
  @IsString()
  label: string;

  @ApiProperty()
  @IsString()
  href: string;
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

  @ApiProperty({ type: [SubItemDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SubItemDto)
  subItems?: SubItemDto[];
}
