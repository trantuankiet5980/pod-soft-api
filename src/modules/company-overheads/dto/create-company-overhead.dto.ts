import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsNumber, IsOptional, IsString } from "class-validator";

export class CreateCompanyOverheadDto {
  @ApiProperty({ example: "2026-05-19" })
  @IsDateString()
  overheadDate: string;

  @ApiPropertyOptional({ example: "Shopify" })
  @IsOptional()
  @IsString()
  platform?: string;

  @ApiProperty({ example: 125.5 })
  @IsNumber()
  amount: number;

  @ApiPropertyOptional({ default: "USD" })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}
