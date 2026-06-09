import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsString, IsNotEmpty, IsBoolean, IsOptional, IsNumber, IsArray, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

export class CreateTaskChecklistDto {
  @ApiProperty({ example: "Review code" })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  isDone?: boolean;
}

export class UpdateTaskChecklistDto {
  @ApiPropertyOptional({ example: "Review code" })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isDone?: boolean;
}

export class SyncTaskChecklistItemDto {
  @ApiPropertyOptional({ example: 1 })
  @IsNumber()
  @IsOptional()
  id?: number;

  @ApiProperty({ example: "Review code" })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({ example: false })
  @IsBoolean()
  isDone: boolean;
}

export class SyncTaskChecklistsDto {
  @ApiProperty({ type: [SyncTaskChecklistItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SyncTaskChecklistItemDto)
  checklists: SyncTaskChecklistItemDto[];
}
