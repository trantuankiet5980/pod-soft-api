import { PartialType } from "@nestjs/swagger";
import { CreateTaskWorkspaceDto } from "./create-task-workspace.dto";

export class UpdateTaskWorkspaceDto extends PartialType(CreateTaskWorkspaceDto) {}
