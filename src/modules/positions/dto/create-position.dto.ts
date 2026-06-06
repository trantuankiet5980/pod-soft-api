import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsString, IsNotEmpty, IsOptional, IsInt, IsBoolean } from "class-validator";

export class CreatePositionDto {
  @ApiProperty({ example: "Developer" })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: "DEV" })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @IsOptional()
  departmentId?: number;

  @ApiPropertyOptional({ example: "Software Developer" })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
