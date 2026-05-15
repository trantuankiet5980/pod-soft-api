import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsEnum } from "class-validator";

export enum DashboardPeriodEnum {
  WEEKLY = "weekly",
  MONTHLY = "monthly",
  QUARTERLY = "quarterly",
}

export class DashboardPeriodQueryDto {
  @ApiPropertyOptional({
    enum: DashboardPeriodEnum,
    default: DashboardPeriodEnum.MONTHLY,
  })
  @IsEnum(DashboardPeriodEnum)
  @IsOptional()
  period?: DashboardPeriodEnum = DashboardPeriodEnum.MONTHLY;
}
