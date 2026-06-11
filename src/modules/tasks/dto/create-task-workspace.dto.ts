import { IsString, IsNotEmpty, IsOptional, IsInt, IsArray, ValidateNested } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class TaskColumnDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  dot: string;
}

export class CreateTaskWorkspaceDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  prefix: string;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  departmentId?: number;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  groupId?: number;

  @ApiPropertyOptional({ type: [TaskColumnDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TaskColumnDto)
  @IsOptional()
  columns?: TaskColumnDto[];
}
