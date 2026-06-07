import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsBoolean, IsEnum, IsHexColor, IsInt, IsOptional, IsString, MaxLength } from "class-validator";
import type { NavSectionView } from "../entities/nav-section.entity";

export class CreateNavSectionDto {
  @ApiProperty()
  @IsString()
  @MaxLength(80)
  key: string;

  @ApiProperty()
  @IsString()
  @MaxLength(120)
  label: string;

  @ApiProperty({ enum: ["global", "manager", "employee"], default: "global" })
  @IsEnum(["global", "manager", "employee"])
  view: NavSectionView;

  @ApiProperty({ default: "#f59e0b" })
  @IsHexColor()
  accentColor: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  position?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateNavSectionDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(80)
  key?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  label?: string;

  @ApiPropertyOptional({ enum: ["global", "manager", "employee"] })
  @IsOptional()
  @IsEnum(["global", "manager", "employee"])
  view?: NavSectionView;

  @ApiPropertyOptional()
  @IsOptional()
  @IsHexColor()
  accentColor?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  position?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ReorderNavSectionsDto {
  @ApiProperty({ type: [Number] })
  @IsArray()
  @IsInt({ each: true })
  ids: number[];
}
