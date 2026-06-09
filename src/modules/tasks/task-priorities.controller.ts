import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query } from "@nestjs/common";
import { TaskPrioritiesService } from "./task-priorities.service";
import { CreateTaskPriorityDto } from "./dto/create-task-priority.dto";
import { UpdateTaskPriorityDto } from "./dto/update-task-priority.dto";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { AuthenticatedGuard } from "../auth/guards/authenticated.guard";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../authorization/entities/permission.entity";
import { AuthenticatedOnly } from "../../common/decorators/authenticated-only.decorator";

@ApiTags("Task Priorities")
@ApiBearerAuth()
@UseGuards(AuthenticatedGuard)
@Controller("task-priorities")
export class TaskPrioritiesController {
  constructor(private readonly taskPrioritiesService: TaskPrioritiesService) {}

  @Get()
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Get all task priorities" })
  findAll(@Query() query: any) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const q = query;
    return this.taskPrioritiesService.findAll();
  }

  @Post()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.DEFAULT)
  @ApiOperation({ summary: "Create a new task priority" })
  create(@Body() createDto: CreateTaskPriorityDto) {
    return this.taskPrioritiesService.create(createDto);
  }

  @Patch(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.DEFAULT)
  @ApiOperation({ summary: "Update a task priority" })
  update(@Param("id") id: string, @Body() updateDto: UpdateTaskPriorityDto) {
    return this.taskPrioritiesService.update(+id, updateDto);
  }

  @Delete(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.DEFAULT)
  @ApiOperation({ summary: "Delete a task priority" })
  remove(@Param("id") id: string) {
    return this.taskPrioritiesService.remove(+id);
  }

  @Patch(":id/set-default")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.DEFAULT)
  @ApiOperation({ summary: "Set a task priority as default" })
  setDefault(@Param("id") id: string) {
    return this.taskPrioritiesService.setDefault(+id);
  }
}
