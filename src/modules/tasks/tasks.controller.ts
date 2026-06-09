import { Roles } from "../../common/decorators/roles.decorator";
import {
  Controller,
  Get,
  Post,
  Put,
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
  UploadedFile,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { TasksService } from "./tasks.service";
import { CreateTaskDto } from "./dto/create-task.dto";
import { UpdateTaskDto } from "./dto/update-task.dto";
import { TaskFilterDto } from "./dto/task-filter.dto";
import {
  TaskResponseDto,
  TaskChecklistResponseDto,
} from "./dto/task-response.dto"; // Assuming these will be updated too later or we don't strictly type return for now.
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { AuthenticatedOnly } from "../../common/decorators/authenticated-only.decorator";
import { RequestUser } from "../../common/types/request-user.interface";
import { CreateTaskChecklistDto, UpdateTaskChecklistDto, SyncTaskChecklistsDto } from "./dto/task-checklist.dto";
import { CreateTaskCommentDto } from "./dto/create-task-comment.dto";
import { UpdateTaskCommentDto } from "./dto/update-task-comment.dto";
import { CloudinaryService } from "../cloudinary/cloudinary.service";

import { AuditLog } from "../../common/decorators/audit-log.decorator";
import { AuditLogInterceptor } from "../../common/interceptors/audit-log.interceptor";

@Roles('Admin', 'Manager', 'Employee')
@Controller("tasks")
@ApiTags("Tasks")
@ApiBearerAuth()
@AuthenticatedOnly()
@UseInterceptors(AuditLogInterceptor)
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
    private readonly cloudinaryService: CloudinaryService
  ) { }

  @Post()
  @ApiOperation({ summary: "Create a new task" })
  @AuditLog("Tasks", "Tasks", "Created task")
  async create(
    @Body() createTaskDto: CreateTaskDto,
    @CurrentUser() user: RequestUser,
    @Req() req: any,
  ) {
    const task = await this.tasksService.create(createTaskDto, user);
    req['auditLogAction'] = `Created task ${task.taskCode || task.title}`;
    return task;
  }

  @Get()
  @ApiOperation({ summary: "Get all tasks with filters" })
  async findAll(@Query() filterDto: TaskFilterDto) {
    return await this.tasksService.findAll(filterDto);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get task by ID" })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
  ) {
    return await this.tasksService.findOneOrFail(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update a task" })
  @AuditLog("Tasks", "Tasks", "Updated task")
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateTaskDto: UpdateTaskDto,
    @CurrentUser() user: RequestUser,
    @Req() req: any,
  ) {
    const task = await this.tasksService.update(id, updateTaskDto, user);
    req['auditLogAction'] = `Updated task ${task.title}`;
    return task;
  }

  @Post("batch-move-status")
  @ApiOperation({ summary: "Move tasks from one status to another" })
  @AuditLog("Tasks", "Tasks", "Batch moved tasks status")
  async moveTasksByStatus(
    @Body() body: { workspaceId: number, oldStatus: string, newStatus: string },
    @CurrentUser() user: RequestUser,
    @Req() req: any,
  ) {
    const result = await this.tasksService.moveTasksByStatus(body.workspaceId, body.oldStatus, body.newStatus, user);
    req['auditLogAction'] = `Moved ${result.count} tasks from ${body.oldStatus} to ${body.newStatus}`;
    return result;
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft delete a task" })
  @AuditLog("Tasks", "Tasks", "Deleted task")
  async remove(
    @Param("id", ParseIntPipe) id: number,
    @CurrentUser() user: RequestUser,
    @Req() req: any
  ): Promise<void> {
    const task = await this.tasksService.findOneOrFail(id);
    req['auditLogAction'] = `Deleted task ${task.title}`;
    await this.tasksService.remove(id, user);
  }

  // --- Checklists ---
  @Post(":id/checklists")
  @ApiOperation({ summary: "Add a checklist item to a task" })
  @AuditLog("Tasks", "Task Checklists", "Added checklist to task")
  async addChecklist(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: CreateTaskChecklistDto,
    @Req() req: any,
  ) {
    const task = await this.tasksService.findOneOrFail(id);
    const checklist = await this.tasksService.addChecklist(id, dto, req.user);
    req['auditLogAction'] = `Added checklist item to task ${task.title}`;
    return checklist;
  }

  @Patch(":id/checklists/:checklistId")
  @ApiOperation({ summary: "Update a checklist item" })
  @AuditLog("Tasks", "Task Checklists", "Updated checklist in task")
  async updateChecklist(
    @Param("id", ParseIntPipe) id: number,
    @Param("checklistId", ParseIntPipe) checklistId: number,
    @Body() dto: UpdateTaskChecklistDto,
    @Req() req: any,
  ) {
    const task = await this.tasksService.findOneOrFail(id);
    const checklist = await this.tasksService.updateChecklist(id, checklistId, dto, req.user);
    req['auditLogAction'] = `Updated checklist item in task ${task.title}`;
    return checklist;
  }

  @Delete(":id/checklists/:checklistId")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Remove a checklist item" })
  @AuditLog("Tasks", "Task Checklists", "Deleted checklist in task")
  async removeChecklist(
    @Param("id", ParseIntPipe) id: number,
    @Param("checklistId", ParseIntPipe) checklistId: number,
    @Req() req: any,
  ): Promise<void> {
    const task = await this.tasksService.findOneOrFail(id);
    req['auditLogAction'] = `Deleted checklist item in task ${task.title}`;
    await this.tasksService.removeChecklist(id, checklistId, req.user);
  }

  @Put(":id/checklists/sync")
  @ApiOperation({ summary: "Sync checklist items for a task" })
  @AuditLog("Tasks", "Task Checklists", "Synced task checklists")
  async syncChecklists(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: SyncTaskChecklistsDto,
    @Req() req: any,
  ) {
    const task = await this.tasksService.findOneOrFail(id);
    const checklists = await this.tasksService.syncChecklists(id, dto, req.user);
    req['auditLogAction'] = `Synced checklists for task ${task.title}`;
    return checklists;
  }

  // --- Comments ---
  @Get(":id/comments")
  @ApiOperation({ summary: "Get paginated comments for a task" })
  async getComments(
    @Param("id", ParseIntPipe) id: number,
    @Query("page") page?: number,
    @Query("limit") limit?: number,
  ) {
    return this.tasksService.getComments(id, page ? Number(page) : 1, limit ? Number(limit) : 5);
  }

  @Post(":id/comments")
  @ApiOperation({ summary: "Add a comment to a task" })
  async addComment(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: CreateTaskCommentDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.tasksService.addComment(id, dto, user);
  }

  @Patch(":id/comments/:commentId")
  @ApiOperation({ summary: "Update a comment" })
  async updateComment(
    @Param("id", ParseIntPipe) id: number,
    @Param("commentId", ParseIntPipe) commentId: number,
    @Body() dto: UpdateTaskCommentDto,
  ) {
    return this.tasksService.updateComment(id, commentId, dto);
  }

  @Delete(":id/comments/:commentId")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Remove a comment" })
  async removeComment(
    @Param("id", ParseIntPipe) id: number,
    @Param("commentId", ParseIntPipe) commentId: number,
  ): Promise<void> {
    await this.tasksService.removeComment(id, commentId);
  }

  // --- Attachments ---
  @Post(":id/attachments")
  @UseInterceptors(FileInterceptor("file"))
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      properties: { file: { type: "string", format: "binary" } },
    },
  })
  @ApiOperation({ summary: "Upload an attachment to a task" })
  @AuditLog("Tasks", "Task Attachments", "Uploaded attachment")
  async addAttachment(
    @Param("id", ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: RequestUser,
    @Req() req: any,
  ) {
    const task = await this.tasksService.findOneOrFail(id);
    
    // Determine folder
    const isImage = file.mimetype.startsWith("image/");
    const folder = isImage ? "Task/Image" : "Task/File";

    const dotIndex = file.originalname.lastIndexOf('.');
    const baseName = dotIndex !== -1 ? file.originalname.substring(0, dotIndex) : file.originalname;
    // Replace non-alphanumeric characters with underscore to avoid Cloudinary URL issues
    const safeBaseName = baseName.replace(/[^a-zA-Z0-9]/g, '_');
    const uniqueSuffix = Math.random().toString(36).substring(2, 8);
    const publicId = `${safeBaseName}_${uniqueSuffix}`;

    const uploadResult = await this.cloudinaryService.uploadImage(file, folder, publicId);

    const attachment = await this.tasksService.addAttachment(id, {
      fileName: file.originalname,
      fileUrl: uploadResult.url,
      publicId: uploadResult.public_id,
      fileType: file.mimetype,
      fileSize: file.size,
    }, user);

    req['auditLogAction'] = `Uploaded attachment to task ${task.title}`;
    return attachment;
  }

  @Delete(":id/attachments/:attachmentId")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Remove an attachment" })
  @AuditLog("Tasks", "Task Attachments", "Deleted attachment")
  async removeAttachment(
    @Param("id", ParseIntPipe) id: number,
    @Param("attachmentId", ParseIntPipe) attachmentId: number,
    @Req() req: any,
  ): Promise<void> {
    const task = await this.tasksService.findOneOrFail(id);
    req['auditLogAction'] = `Deleted attachment from task ${task.title}`;
    await this.tasksService.removeAttachment(id, attachmentId);
  }

  @Patch(":id/attachments/:attachmentId/cover")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Set an attachment as the cover image" })
  @AuditLog("Tasks", "Task Attachments", "Set cover image")
  async setAttachmentCover(
    @Param("id", ParseIntPipe) id: number,
    @Param("attachmentId", ParseIntPipe) attachmentId: number,
    @Req() req: any,
  ) {
    const task = await this.tasksService.findOneOrFail(id);
    req['auditLogAction'] = `Set cover image for task ${task.title}`;
    return this.tasksService.setAttachmentCover(id, attachmentId);
  }

  // --- Activities ---
  @Get(":id/activities")
  @ApiOperation({ summary: "Get paginated activities for a task" })
  async getActivities(
    @Param("id", ParseIntPipe) id: number,
    @Query("page") page?: number,
    @Query("limit") limit?: number,
  ) {
    return this.tasksService.getActivities(id, page ? Number(page) : 1, limit ? Number(limit) : 10);
  }
}
