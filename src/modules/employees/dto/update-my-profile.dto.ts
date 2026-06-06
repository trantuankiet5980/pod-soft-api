import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsString, IsOptional, IsDateString } from "class-validator";

export class UpdateMyProfileDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  phone?: string;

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
  personalEmail?: string;

  @ApiPropertyOptional()
  @IsDateString()
  @IsOptional()
  dateOfBirth?: string;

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
  vehiclePlate?: string;
}
