import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TasksService } from "./tasks.service";
import { TasksController } from "./tasks.controller";
import { Task } from "./entities/task.entity";
import { TaskChecklist } from "./entities/task-checklist.entity";
import { User } from "../users/entities/user.entity";
import { TaskPriority } from "./entities/task-priority.entity";
import { TaskWorkspace } from "./entities/task-workspace.entity";
import { TaskLabel } from "./entities/task-label.entity";
import { TaskComment } from "./entities/task-comment.entity";
import { TaskAttachment } from "./entities/task-attachment.entity";
import { TaskActivity } from "./entities/task-activity.entity";
import { Department } from "../users/entities/department.entity";
import { Group } from "../authorization/entities/group.entity";
import { TaskPrioritiesService } from "./task-priorities.service";
import { TaskPrioritiesController } from "./task-priorities.controller";
import { WorkspacesService } from "./workspaces.service";
import { WorkspacesController } from "./workspaces.controller";
import { CloudinaryModule } from "../cloudinary/cloudinary.module";
import { TasksGateway } from "./tasks.gateway";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Task, TaskChecklist, User, TaskPriority, TaskWorkspace, 
      TaskLabel, TaskComment, TaskAttachment, TaskActivity, 
      Department, Group
    ]),
    CloudinaryModule,
  ],
  controllers: [TasksController, TaskPrioritiesController, WorkspacesController],
  providers: [TasksService, TaskPrioritiesService, WorkspacesService, TasksGateway],
  exports: [TasksService, TaskPrioritiesService, WorkspacesService, TasksGateway],
})
export class TasksModule {}

