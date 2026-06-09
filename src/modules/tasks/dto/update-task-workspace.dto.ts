import { PartialType, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional } from "class-validator";
import { CreateTaskWorkspaceDto } from "./create-task-workspace.dto";

export class UpdateTaskWorkspaceDto extends PartialType(CreateTaskWorkspaceDto) {
  @ApiPropertyOptional()
  @IsOptional()
  _dummyForMR?: string;
}
