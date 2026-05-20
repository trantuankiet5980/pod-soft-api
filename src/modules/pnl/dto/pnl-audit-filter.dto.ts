import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import { IsBoolean, IsDate, IsIn, IsOptional, IsString } from "class-validator";
import { PaginationDto } from "../../../common/dto/pagination.dto";

function queryBoolean(value: unknown): boolean | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value === "boolean") return value;
  return ["true", "1", "yes", "on"].includes(String(value).toLowerCase());
}

function queryBooleanTransform({
  obj,
  key,
  value,
}: {
  obj?: Record<string, unknown>;
  key: string;
  value: unknown;
}): boolean | undefined {
  return queryBoolean(obj?.[key] ?? value);
}

export class PnlAuditFilterDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn(["ok", "missing_mapping", "missing_cost", "partial"])
  status?: "ok" | "missing_mapping" | "missing_cost" | "partial";

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(queryBooleanTransform)
  @IsBoolean()
  issuesOnly?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  financialStatus?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fulfillmentStatus?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(queryBooleanTransform)
  @IsBoolean()
  includeCancelled?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(queryBooleanTransform)
  @IsBoolean()
  includeTest?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @Transform(queryBooleanTransform)
  @IsBoolean()
  includeUnverifiedShopify?: boolean;
}
