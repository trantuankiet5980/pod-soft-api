import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsNumber, IsOptional, IsString } from "class-validator";

export class UpdateCompanyOverheadDto {
  @ApiPropertyOptional({ example: "2026-05-19" })
  @IsOptional()
  @IsDateString()
  overheadDate?: string;

  @ApiPropertyOptional({ example: "Shopify" })
  @IsOptional()
  @IsString()
  platform?: string;

  @ApiPropertyOptional({ example: 125.5 })
  @IsOptional()
  @IsNumber()
  amount?: number;

  @ApiPropertyOptional({ default: "USD" })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}
