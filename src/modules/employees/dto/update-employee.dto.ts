import { PartialType, ApiPropertyOptional } from "@nestjs/swagger";
import { CreateEmployeeDto } from "./create-employee.dto";
import { IsString, IsOptional, IsDateString } from "class-validator";

export class UpdateEmployeeDto extends PartialType(CreateEmployeeDto) {
  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  resignDate?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  resignDecisionNo?: string;
}
