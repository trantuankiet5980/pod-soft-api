import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsInt, IsString, IsDateString } from "class-validator";
import { Type } from "class-transformer";
import { PaginationDto } from "../../../../common/dto/pagination.dto";

export class CashFlowFilterDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  platformId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  accountId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  dateTo?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  holdType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;
}
