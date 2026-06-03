import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsDateString, IsIn, IsInt, IsOptional, Max, Min } from "class-validator";

export type DashboardTimeRange =
  | "today"
  | "yesterday"
  | "week"
  | "month"
  | "custom"
  | "all";

export class DashboardQueryDto {
  @ApiPropertyOptional({
    enum: ["today", "yesterday", "week", "month", "custom", "all"],
    default: "today",
  })
  @IsOptional()
  @IsIn(["today", "yesterday", "week", "month", "custom", "all"])
  timeRange?: DashboardTimeRange = "today";

  @ApiPropertyOptional({ example: "shopify" })
  @IsOptional()
  platform?: string = "all";

  @ApiPropertyOptional({ example: "2026-06-01" })
  @IsOptional()
  @IsDateString()
  @Type(() => String)
  startDate?: string;

  @ApiPropertyOptional({ example: "2026-06-03" })
  @IsOptional()
  @IsDateString()
  @Type(() => String)
  endDate?: string;
}

export class DashboardRefreshDto {
  @ApiPropertyOptional({ example: "2026-06-01" })
  @IsOptional()
  @IsDateString()
  @Type(() => String)
  startDate?: string;

  @ApiPropertyOptional({ example: "2026-06-03" })
  @IsOptional()
  @IsDateString()
  @Type(() => String)
  endDate?: string;

  @ApiPropertyOptional({ default: 30 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(3650)
  days?: number;
}
