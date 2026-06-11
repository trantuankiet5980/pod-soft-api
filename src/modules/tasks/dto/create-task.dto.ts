import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsInt,
  IsDate,
} from "class-validator";
import { Type } from "class-transformer";
import { TaskTag } from "../entities/task.entity";

export class CreateTaskDto {
  @ApiProperty({ example: "Update server" })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  workspaceId: number;

  @ApiPropertyOptional({ example: "Update Node.js" })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: "To-do" })
  @IsString()
  @IsOptional()
  status?: string;

  @ApiPropertyOptional({ enum: TaskTag })
  @IsEnum(TaskTag)
  @IsOptional()
  tag?: TaskTag;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  priorityId?: number;

  @ApiPropertyOptional({ type: [Number] })
  @IsInt({ each: true })
  @IsOptional()
  labelIds?: number[];

  @ApiPropertyOptional({ example: [1, 2], type: [Number] })
  @IsInt({ each: true })
  @IsOptional()
  assigneeIds?: number[];

  @ApiPropertyOptional()
  @Type(() => Date)
  @IsDate()
  @IsOptional()
  startDate?: Date;

  @ApiPropertyOptional()
  @Type(() => Date)
  @IsDate()
  @IsOptional()
  deadline?: Date;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  position?: number;

  @ApiPropertyOptional()
  @Type(() => Boolean)
  @IsOptional()
  isCompleted?: boolean;

  @ApiPropertyOptional()
  @Type(() => Date)
  @IsDate()
  @IsOptional()
  completedAt?: Date;
}
