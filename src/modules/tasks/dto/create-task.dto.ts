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
import { TaskStatus, TaskTag } from "../entities/task.entity";

export class CreateTaskDto {
  @ApiProperty({ example: "Update server" })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiPropertyOptional({ example: "Update Node.js" })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ enum: TaskStatus, default: TaskStatus.TODO })
  @IsEnum(TaskStatus)
  @IsOptional()
  status?: TaskStatus;

  @ApiPropertyOptional({ enum: TaskTag })
  @IsEnum(TaskTag)
  @IsOptional()
  tag?: TaskTag;

  @ApiPropertyOptional({ example: "High" })
  @IsString()
  @IsOptional()
  priority?: string;

  @ApiPropertyOptional({ example: [1, 2], type: [Number] })
  @IsInt({ each: true })
  @IsOptional()
  assigneeIds?: number[];

  @ApiPropertyOptional()
  @Type(() => Date)
  @IsDate()
  @IsOptional()
  deadline?: Date;
}
