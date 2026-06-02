import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ContractType } from '../entities/contract.entity';

export class CreateContractDto {
  @IsOptional()
  @IsUUID()
  employeeId?: string;

  @IsEnum(ContractType)
  type: ContractType;

  @IsString()
  @IsOptional()
  contractNo?: string;

  @IsString()
  @IsOptional()
  probationNo?: string;

  @IsOptional()
  @Type(() => Date)
  probationFrom?: Date;

  @IsOptional()
  @Type(() => Date)
  probationTo?: Date;

  @IsOptional()
  @Type(() => Date)
  officialFrom?: Date;

  @IsOptional()
  @Type(() => Date)
  officialTo?: Date;

  @IsOptional()
  @IsNumber()
  @Min(0)
  baseSalary?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  mealAllowance?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  housingAllowance?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  phoneAllowance?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  fuelAllowance?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  perfAllowance?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  kpiAmount?: number;

  @IsString()
  @IsOptional()
  notes?: string;
}
