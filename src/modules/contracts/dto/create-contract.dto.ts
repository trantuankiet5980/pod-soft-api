import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ContractType } from '../entities/contract.entity';

export class CreateContractDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  employeeId?: string;

  @ApiProperty({ enum: ContractType })
  @IsEnum(ContractType)
  type: ContractType;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  contractNo?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  probationNo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Date)
  probationFrom?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Date)
  probationTo?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Date)
  officialFrom?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Date)
  officialTo?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  baseSalary?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  mealAllowance?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  housingAllowance?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  phoneAllowance?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  fuelAllowance?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  perfAllowance?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  kpiAmount?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;
}
