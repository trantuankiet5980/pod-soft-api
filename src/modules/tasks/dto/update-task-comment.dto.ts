import { PartialType, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional } from "class-validator";
import { CreateTaskCommentDto } from "./create-task-comment.dto";

export class UpdateTaskCommentDto extends PartialType(CreateTaskCommentDto) {
  @ApiPropertyOptional()
  @IsOptional()
  _dummyForMR?: string;
}
