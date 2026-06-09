import { PartialType, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional } from "class-validator";
import { CreateTaskLabelDto } from "./create-task-label.dto";

export class UpdateTaskLabelDto extends PartialType(CreateTaskLabelDto) {
  @ApiPropertyOptional()
  @IsOptional()
  _dummyForMR?: string;
}
