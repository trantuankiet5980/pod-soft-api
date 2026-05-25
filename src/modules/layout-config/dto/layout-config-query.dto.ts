import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString, MaxLength } from "class-validator";

export class LayoutConfigQueryDto {
  @ApiProperty({ example: "dashboard" })
  @IsString()
  @MaxLength(80)
  screen: string;

  @ApiPropertyOptional({ example: "default", default: "default" })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  scope?: string;
}
