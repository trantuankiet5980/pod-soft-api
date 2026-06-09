import { PartialType, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional } from "class-validator";
import { CreateTaskPriorityDto } from "./create-task-priority.dto";

export class UpdateTaskPriorityDto extends PartialType(CreateTaskPriorityDto) {
  @ApiPropertyOptional()
  @IsOptional()
  _dummyForMR?: string;
}
