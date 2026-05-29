import { IsOptional, IsString, IsEnum, IsNumber } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";

export class FilterPrintingHouseDto {
  @ApiPropertyOptional({ description: "Search by company name or code" })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: ["active", "inactive", "suspended", "blacklisted"] })
  @IsOptional()
  @IsEnum(["active", "inactive", "suspended", "blacklisted"])
  status?: string;

  @ApiPropertyOptional({ enum: ["verified", "pending_audit", "unverified"] })
  @IsOptional()
  @IsEnum(["verified", "pending_audit", "unverified"])
  verification?: string;

  @ApiPropertyOptional({ enum: ["high", "normal", "low"] })
  @IsOptional()
  @IsEnum(["high", "normal", "low"])
  priority?: string;

  @ApiPropertyOptional({ enum: ["economy", "standard", "premium"] })
  @IsOptional()
  @IsEnum(["economy", "standard", "premium"])
  pricing?: string;

  @ApiPropertyOptional({ description: "Minimum average rating" })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  min_rating?: number;

  @ApiPropertyOptional({ enum: ["priority", "rating", "last_updated", "total_orders"] })
  @IsOptional()
  @IsEnum(["priority", "rating", "last_updated", "total_orders"])
  sort?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;
}
