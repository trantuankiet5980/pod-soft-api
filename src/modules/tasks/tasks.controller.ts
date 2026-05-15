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
import { RequestUser } from "../../common/types/request-user.interface";
import {
  CreateTaskChecklistDto,
  UpdateTaskChecklistDto,
} from "./dto/task-checklist.dto";

import { Public } from "../../common/decorators/public.decorator";

@ApiTags("tasks")
@ApiBearerAuth()
@Public()
@Controller("tasks")
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @ApiOperation({ summary: "Create a new task" })
  @ApiResponse({ status: 201, type: TaskResponseDto })
  async create(
    @Body() createTaskDto: CreateTaskDto,
    @CurrentUser() user: RequestUser,
  ): Promise<TaskResponseDto> {
    const task = await this.tasksService.create(createTaskDto, user);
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
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateTaskDto: UpdateTaskDto,
  ): Promise<TaskResponseDto> {
    const task = await this.tasksService.update(id, updateTaskDto);
    return plainToInstance(TaskResponseDto, task);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft delete a task" })
  @ApiResponse({ status: 204 })
  async remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    await this.tasksService.remove(id);
  }

  @Post(":id/checklists")
  @ApiOperation({ summary: "Add a checklist item to a task" })
  @ApiResponse({ status: 201, type: TaskChecklistResponseDto })
  async addChecklist(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: CreateTaskChecklistDto,
  ): Promise<TaskChecklistResponseDto> {
    const checklist = await this.tasksService.addChecklist(id, dto);
    return plainToInstance(TaskChecklistResponseDto, checklist);
  }

  @Patch(":id/checklists/:checklistId")
  @ApiOperation({ summary: "Update a checklist item" })
  @ApiResponse({ status: 200, type: TaskChecklistResponseDto })
  async updateChecklist(
    @Param("id", ParseIntPipe) id: number,
    @Param("checklistId", ParseIntPipe) checklistId: number,
    @Body() dto: UpdateTaskChecklistDto,
  ): Promise<TaskChecklistResponseDto> {
    const checklist = await this.tasksService.updateChecklist(
      id,
      checklistId,
      dto,
    );
    return plainToInstance(TaskChecklistResponseDto, checklist);
  }

  @Delete(":id/checklists/:checklistId")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Remove a checklist item" })
  @ApiResponse({ status: 204 })
  async removeChecklist(
    @Param("id", ParseIntPipe) id: number,
    @Param("checklistId", ParseIntPipe) checklistId: number,
  ): Promise<void> {
    await this.tasksService.removeChecklist(id, checklistId);
  }
}
