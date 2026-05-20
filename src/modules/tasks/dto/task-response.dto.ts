import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { TaskStatus, TaskTag } from "../entities/task.entity";

export class TaskChecklistResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  taskId: number;

  @ApiProperty()
  content: string;

  @ApiProperty()
  isDone: boolean;
}

export class TaskResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  title: string;

  @ApiPropertyOptional()
  description: string;

  @ApiProperty({ enum: TaskStatus })
  status: TaskStatus;

  @ApiPropertyOptional({ enum: TaskTag })
  tag: TaskTag;

  @ApiProperty()
  priority: string;

  @ApiPropertyOptional({
    type: "array",
    items: {
      type: "object",
      properties: { id: { type: "number" }, fullName: { type: "string" } },
    },
  })
  assignees?: {
    id: number;
    fullName: string;
  }[];

  @ApiPropertyOptional()
  createdById: number;

  @ApiPropertyOptional()
  deadline: Date;

  @ApiProperty()
  createdAt: Date;

  @ApiPropertyOptional({ type: [TaskChecklistResponseDto] })
  checklists?: TaskChecklistResponseDto[];
}
