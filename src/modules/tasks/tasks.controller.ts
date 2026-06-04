import { Roles } from "../../common/decorators/roles.decorator";
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  Req,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { TasksService } from "./tasks.service";
import { CreateTaskDto } from "./dto/create-task.dto";
import { UpdateTaskDto } from "./dto/update-task.dto";
import { TaskFilterDto } from "./dto/task-filter.dto";
import {
  TaskResponseDto,
  TaskChecklistResponseDto,
} from "./dto/task-response.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AuthenticatedOnly } from "../../common/decorators/authenticated-only.decorator";
import { RequestUser } from "../../common/types/request-user.interface";
import {
  CreateTaskChecklistDto,
  UpdateTaskChecklistDto,
} from "./dto/task-checklist.dto";

import { AuditLog } from "../../common/decorators/audit-log.decorator";
import { AuditLogInterceptor } from "../../common/interceptors/audit-log.interceptor";

@Roles('Admin', 'Manager', 'Employee')
@Controller("tasks")
@ApiTags("Tasks") // Swagger tags for task board (MR-005a)
@ApiBearerAuth() // JWT Authentication required (MR-005b)
@Roles('Admin', 'Manager', 'Employee')
@AuthenticatedOnly()
@UseInterceptors(AuditLogInterceptor)
export class TasksController {
  constructor(private readonly tasksService: TasksService) { }

  @Post()
  @ApiOperation({ summary: "Create a new task" })
  @ApiResponse({ status: 201, type: TaskResponseDto })
  @AuditLog("Tasks", "Tasks", "Created task")
  async create(
    @Body() createTaskDto: CreateTaskDto,
    @CurrentUser() user: RequestUser,
    @Req() req: any,
  ): Promise<TaskResponseDto> {
    const task = await this.tasksService.create(createTaskDto, user);
    req['auditLogAction'] = `Created task ${task.title}`;
    return plainToInstance(TaskResponseDto, task);
  }

  @Get()
  @ApiOperation({ summary: "Get all tasks with filters" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<TaskResponseDto> })
  async findAll(@Query() filterDto: TaskFilterDto) {
    const result = await this.tasksService.findAll(filterDto);
    return {
      ...result,
      data: result.data.map((task) => plainToInstance(TaskResponseDto, task)),
    };
  }

  @Get(":id")
  @ApiOperation({ summary: "Get task by ID" })
  @ApiResponse({ status: 200, type: TaskResponseDto })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<TaskResponseDto> {
    const task = await this.tasksService.findOneOrFail(id);
    return plainToInstance(TaskResponseDto, task);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update a task" })
  @ApiResponse({ status: 200, type: TaskResponseDto })
  @AuditLog("Tasks", "Tasks", "Updated task")
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateTaskDto: UpdateTaskDto,
    @Req() req: any,
  ): Promise<TaskResponseDto> {
    const task = await this.tasksService.update(id, updateTaskDto);
    req['auditLogAction'] = `Updated task ${task.title}`;
    return plainToInstance(TaskResponseDto, task);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft delete a task" })
  @ApiResponse({ status: 204 })
  @AuditLog("Tasks", "Tasks", "Deleted task")
  async remove(@Param("id", ParseIntPipe) id: number, @Req() req: any): Promise<void> {
    const task = await this.tasksService.findOneOrFail(id);
    req['auditLogAction'] = `Deleted task ${task.title}`;
    await this.tasksService.remove(id);
  }

  @Post(":id/checklists")
  @ApiOperation({ summary: "Add a checklist item to a task" })
  @ApiResponse({ status: 201, type: TaskChecklistResponseDto })
  @AuditLog("Tasks", "Task Checklists", "Added checklist to task")
  async addChecklist(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: CreateTaskChecklistDto,
    @Req() req: any,
  ): Promise<TaskChecklistResponseDto> {
    const task = await this.tasksService.findOneOrFail(id);
    const checklist = await this.tasksService.addChecklist(id, dto);
    req['auditLogAction'] = `Added checklist item to task ${task.title}`;
    return plainToInstance(TaskChecklistResponseDto, checklist);
  }

  @Patch(":id/checklists/:checklistId")
  @ApiOperation({ summary: "Update a checklist item" })
  @ApiResponse({ status: 200, type: TaskChecklistResponseDto })
  @AuditLog("Tasks", "Task Checklists", "Updated checklist in task")
  async updateChecklist(
    @Param("id", ParseIntPipe) id: number,
    @Param("checklistId", ParseIntPipe) checklistId: number,
    @Body() dto: UpdateTaskChecklistDto,
    @Req() req: any,
  ): Promise<TaskChecklistResponseDto> {
    const task = await this.tasksService.findOneOrFail(id);
    const checklist = await this.tasksService.updateChecklist(
      id,
      checklistId,
      dto,
    );
    req['auditLogAction'] = `Updated checklist item in task ${task.title}`;
    return plainToInstance(TaskChecklistResponseDto, checklist);
  }

  @Delete(":id/checklists/:checklistId")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Remove a checklist item" })
  @ApiResponse({ status: 204 })
  @AuditLog("Tasks", "Task Checklists", "Deleted checklist in task")
  async removeChecklist(
    @Param("id", ParseIntPipe) id: number,
    @Param("checklistId", ParseIntPipe) checklistId: number,
    @Req() req: any,
  ): Promise<void> {
    const task = await this.tasksService.findOneOrFail(id);
    req['auditLogAction'] = `Deleted checklist item in task ${task.title}`;
    await this.tasksService.removeChecklist(id, checklistId);
  }
}
