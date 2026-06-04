import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsString, IsNotEmpty, IsOptional, IsNumber, IsDateString, IsEnum } from "class-validator";

export class CreateAssetDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ enum: ['HARDWARE', 'SOFTWARE'] })
  @IsEnum(['HARDWARE', 'SOFTWARE'])
  @IsNotEmpty()
  type: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  code?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  subcategoryId?: number;

  @ApiPropertyOptional({ enum: ['HIGH', 'MEDIUM', 'LOW'] })
  @IsEnum(['HIGH', 'MEDIUM', 'LOW'])
  @IsOptional()
  priority?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  quantity?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  unit?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  status?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  purchaseDate?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  purchasePrice?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  supplierId?: number;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  warrantyExpiryDate?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  usefulLifeMonths?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  departmentId?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  employeeId?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;
}
