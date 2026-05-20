import { IsOptional, IsString } from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";

export class CommandCenterQueryDto {
  @ApiPropertyOptional({ description: "Planner plan ID to filter by" })
  @IsOptional()
  @IsString()
  planId?: string;
}
