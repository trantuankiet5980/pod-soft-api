import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsArray,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";
import { LayoutComponentConfigDto } from "./layout-component-config.dto";

export class SaveLayoutDto {
  @ApiProperty({ example: "dashboard" })
  @IsString()
  @MaxLength(80)
  screenKey: string;

  @ApiPropertyOptional({ example: "default", default: "default" })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  scopeKey?: string;

  @ApiProperty({ type: [LayoutComponentConfigDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LayoutComponentConfigDto)
  layout: LayoutComponentConfigDto[];

  @ApiPropertyOptional({ type: Object })
  @IsOptional()
  @IsObject()
  meta?: Record<string, unknown>;
}
