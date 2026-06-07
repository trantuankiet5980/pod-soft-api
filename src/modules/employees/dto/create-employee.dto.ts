import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsString, IsNotEmpty, IsOptional, IsEnum, IsInt, IsUUID, IsDateString, IsObject, IsArray, ArrayUnique } from "class-validator";
import { Gender, EmployeeStatus } from "../entities/employee.entity";

export class CreateEmployeeDto {
  @ApiProperty({ example: "Nguyễn Văn A" })
  @IsString()
  @IsNotEmpty()
  fullName: string;

  @ApiPropertyOptional({ enum: Gender, default: Gender.OTHER })
  @IsEnum(Gender)
  @IsOptional()
  gender?: Gender;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  dateOfBirth?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  permanentAddress?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  currentAddress?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  nationalId?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  nationalIdDate?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  nationalIdPlace?: string;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  departmentId?: number;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  positionId?: number;

  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  teamManagerId?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  jobDescription?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({ enum: EmployeeStatus })
  @IsEnum(EmployeeStatus)
  @IsOptional()
  status?: EmployeeStatus;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  bankAccount?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  bankBranch?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  taxCode?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  taxCodeOld?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  insuranceCode?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  companyEmail?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  personalEmail?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  vehiclePlate?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  school?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  major?: string;

  @ApiPropertyOptional()
  @IsObject()
  @IsOptional()
  hrDocsSubmitted?: any;

  @ApiPropertyOptional({ type: [Number], description: "Role IDs assigned directly to the employee login user" })
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Type(() => Number)
  @IsOptional()
  roleIds?: number[];

  @ApiPropertyOptional({ type: [Number], description: "Group IDs assigned to the employee login user" })
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Type(() => Number)
  @IsOptional()
  groupIds?: number[];
}
