import { Injectable, Logger, NotFoundException, Inject, forwardRef } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, In, DataSource } from "typeorm";
import { Task } from "./entities/task.entity";
import { TaskChecklist } from "./entities/task-checklist.entity";
import { TaskWorkspace } from "./entities/task-workspace.entity";
import { TaskPriority } from "./entities/task-priority.entity";
import { TaskLabel } from "./entities/task-label.entity";
import { TaskComment } from "./entities/task-comment.entity";
import { TaskAttachment } from "./entities/task-attachment.entity";
import { TaskActivity } from "./entities/task-activity.entity";
import { User } from "../users/entities/user.entity";
import { CreateTaskDto } from "./dto/create-task.dto";
import { UpdateTaskDto } from "./dto/update-task.dto";
import { TaskFilterDto } from "./dto/task-filter.dto";
import { RequestUser } from "../../common/types/request-user.interface";
import { CreateTaskChecklistDto, UpdateTaskChecklistDto, SyncTaskChecklistsDto } from "./dto/task-checklist.dto";
import { CreateTaskCommentDto } from "./dto/create-task-comment.dto";
import { UpdateTaskCommentDto } from "./dto/update-task-comment.dto";
import { TasksGateway } from "./tasks.gateway";

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    @InjectRepository(TaskChecklist)
    private readonly checklistRepository: Repository<TaskChecklist>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(TaskWorkspace)
    private readonly workspaceRepository: Repository<TaskWorkspace>,
    @InjectRepository(TaskLabel)
    private readonly labelRepository: Repository<TaskLabel>,
    @InjectRepository(TaskComment)
    private readonly commentRepository: Repository<TaskComment>,
    @InjectRepository(TaskAttachment)
    private readonly attachmentRepository: Repository<TaskAttachment>,
    @InjectRepository(TaskActivity)
    private readonly activityRepository: Repository<TaskActivity>,
    private readonly dataSource: DataSource,
    @Inject(forwardRef(() => TasksGateway))
    private readonly tasksGateway: TasksGateway,
  ) {}

  async create(createTaskDto: CreateTaskDto, user: RequestUser): Promise<Task> {
    const { assigneeIds, labelIds, workspaceId, priorityId, ...rest } = createTaskDto;
    
    return await this.dataSource.transaction(async (manager) => {
      // 1. Find and lock workspace to generate taskCode
      const workspace = await manager.findOne(TaskWorkspace, {
        where: { id: workspaceId, isDeleted: false },
        lock: { mode: "pessimistic_write" }
      });
      if (!workspace) throw new NotFoundException("Workspace not found");

      workspace.taskCounter += 1;
      const counterStr = workspace.taskCounter.toString().padStart(4, '0');
      const taskCode = `${workspace.prefix}-${counterStr}`;
      await manager.save(workspace);

      const task = manager.create(Task, {
        ...rest,
        workspaceId,
        priorityId,
        taskCode,
        createdById: user?.id || 4,
      });

      if (assigneeIds && assigneeIds.length > 0) {
        task.assignees = await manager.findBy(User, { id: In(assigneeIds) });
      }

      if (labelIds && labelIds.length > 0) {
        task.labels = await manager.findBy(TaskLabel, { id: In(labelIds) });
      }

      const savedTask = await manager.save(task);

      // Log activity
      const activity = manager.create(TaskActivity, {
        taskId: savedTask.id,
        userId: user?.id || 4,
        action: "CREATED",
        description: `Created task ${taskCode}`,
      });
      await manager.save(activity);

      this.tasksGateway.emitTaskCreated(workspaceId, savedTask);

      return savedTask;
    });
  }

  async findAll(filterDto: TaskFilterDto) {
    const { page = 1, limit = 1000, search, status, tag, assigneeId, workspaceId, priorityId, labelId } = filterDto;

    const query = this.taskRepository.createQueryBuilder("task")
      .leftJoinAndSelect("task.checklists", "checklist", "checklist.isDeleted = false")
      .leftJoinAndSelect("task.assignees", "assignee")
      .leftJoinAndSelect("task.labels", "label")
      .leftJoinAndSelect("task.priority", "priority")
      .leftJoinAndSelect("task.attachments", "attachment", "attachment.isDeleted = false")
      .leftJoinAndSelect("task.comments", "comment", "comment.isDeleted = false")
      .where("task.isDeleted = :isDeleted", { isDeleted: false });

    if (search) query.andWhere("task.title ILIKE :search", { search: `%${search}%` });
    if (status) query.andWhere("task.status = :status", { status });
    if (tag) query.andWhere("task.tag = :tag", { tag });
    if (workspaceId) query.andWhere("task.workspaceId = :workspaceId", { workspaceId });
    if (priorityId) query.andWhere("task.priorityId = :priorityId", { priorityId });

    if (assigneeId) {
      query.innerJoin("task.assignees", "filterAssignee", "filterAssignee.id = :assigneeId", { assigneeId });
    }
    if (labelId) {
      query.innerJoin("task.labels", "filterLabel", "filterLabel.id = :labelId", { labelId });
    }

    try {
      const [tasks, total] = await query
        .skip((page - 1) * limit)
        .take(limit)
        .orderBy("task.position", "ASC")
        .addOrderBy("task.createdAt", "DESC")
        .getManyAndCount();

      return { data: tasks, total, page, limit, totalPages: Math.ceil(total / limit) };
    } catch (err) {
      this.logger.error("Error fetching tasks", err instanceof Error ? err.stack : String(err));
      throw err;
    }
  }

  async findOneOrFail(id: number): Promise<Task> {
    const task = await this.taskRepository.findOne({
      where: { id, isDeleted: false },
      relations: [
        "checklists", "assignees", "labels", "priority", "workspace", "workspace.members",
        "attachments", "attachments.uploadedBy"
      ],
      relationLoadStrategy: "query"
    });
    if (!task) throw new NotFoundException(`Task with ID ${id} not found`);
    // filter deleted and sort
    if (task.checklists) task.checklists = task.checklists.filter((c) => !c.isDeleted).sort((a, b) => a.id - b.id);
    if (task.attachments) task.attachments = task.attachments.filter((a) => !a.isDeleted).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    return task;
  }

  async update(id: number, updateTaskDto: UpdateTaskDto, user?: RequestUser): Promise<Task> {
    const task = await this.findOneOrFail(id);
    const { assigneeIds, labelIds, ...rest } = updateTaskDto;
    
    // Detect status change for activity log
    const oldStatus = task.status;
    const oldPosition = task.position;
    
    // Log individual changes
    if (rest.title !== undefined && rest.title !== task.title) {
      await this.logActivity(
        id, 
        user?.id || 4, 
        "UPDATED", 
        `Changed title from "${task.title}" to "${rest.title}"`,
        "title",
        task.title,
        rest.title
      );
    }
    if (rest.description !== undefined && rest.description !== task.description) {
      const stripHtml = (html: string) => {
        if (!html) return "";
        return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
      };
      const oldText = stripHtml(task.description || "");
      const newText = stripHtml(rest.description || "");
      
      const oldVal = oldText.length > 60 ? oldText.substring(0, 60) + "..." : oldText || "Empty";
      const newVal = newText.length > 60 ? newText.substring(0, 60) + "..." : newText || "Empty";

      await this.logActivity(
        id, 
        user?.id || 4, 
        "UPDATED", 
        `Updated description`,
        "description",
        oldVal,
        newVal
      );
    }
    if (rest.priorityId !== undefined && rest.priorityId !== task.priorityId) {
      const oldPriorityName = task.priority?.name || "Normal";
      const newPriority = rest.priorityId 
        ? await this.dataSource.getRepository(TaskPriority).findOneBy({ id: rest.priorityId }) 
        : null;
      const newPriorityName = newPriority ? newPriority.name : "Normal";

      await this.logActivity(
        id, 
        user?.id || 4, 
        "UPDATED", 
        `Changed priority from "${oldPriorityName}" to "${newPriorityName}"`,
        "priority",
        oldPriorityName,
        newPriorityName
      );
    }
    
    const formatDate = (date: Date | string) => {
      return new Date(date).toLocaleDateString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' });
    };

    if (rest.startDate !== undefined) {
      const oldDate = task.startDate ? formatDate(task.startDate) : null;
      const newDate = rest.startDate ? formatDate(rest.startDate) : null;
      if (oldDate !== newDate) {
        if (newDate) {
          await this.logActivity(
            id, 
            user?.id || 4, 
            "UPDATED", 
            `Changed start date from "${oldDate || 'None'}" to "${newDate}"`,
            "startDate",
            oldDate,
            newDate
          );
        } else {
          await this.logActivity(
            id, 
            user?.id || 4, 
            "UPDATED", 
            `Removed start date (old date was "${oldDate}")`,
            "startDate",
            oldDate,
            null
          );
        }
      }
    }

    if (rest.deadline !== undefined) {
      const oldDate = task.deadline ? formatDate(task.deadline) : null;
      const newDate = rest.deadline ? formatDate(rest.deadline) : null;
      if (oldDate !== newDate) {
        if (newDate) {
          await this.logActivity(
            id, 
            user?.id || 4, 
            "UPDATED", 
            `Changed due date from "${oldDate || 'None'}" to "${newDate}"`,
            "dueDate",
            oldDate,
            newDate
          );
        } else {
          await this.logActivity(
            id, 
            user?.id || 4, 
            "UPDATED", 
            `Removed due date (old date was "${oldDate}")`,
            "dueDate",
            oldDate,
            null
          );
        }
      }
    }

    if (rest.isCompleted !== undefined && rest.isCompleted !== task.isCompleted) {
      const desc = rest.isCompleted 
        ? "Completed task" 
        : "Marked task as incomplete";
      await this.logActivity(
        id, 
        user?.id || 4, 
        "COMPLETED_TOGGLED", 
        desc,
        "isCompleted",
        task.isCompleted ? "Completed" : "Incomplete",
        rest.isCompleted ? "Completed" : "Incomplete"
      );
    }

    if (assigneeIds !== undefined) {
      const oldAssignees = task.assignees || [];
      const newAssignees = assigneeIds.length > 0 
        ? await this.userRepository.findBy({ id: In(assigneeIds) }) 
        : [];

      const added = newAssignees.filter(n => !oldAssignees.some(o => o.id === n.id));
      const removed = oldAssignees.filter(o => !newAssignees.some(n => n.id === o.id));

      for (const u of added) {
        const name = u.fullName || u.username;
        await this.logActivity(
          id, 
          user?.id || 4, 
          "UPDATED", 
          `Added assignee: ${name}`, 
          "assignee", 
          null, 
          name
        );
      }

      for (const u of removed) {
        const name = u.fullName || u.username;
        await this.logActivity(
          id, 
          user?.id || 4, 
          "UPDATED", 
          `Removed assignee: ${name}`, 
          "assignee", 
          name, 
          null
        );
      }
    }

    if (labelIds !== undefined) {
      const oldLabels = task.labels || [];
      const newLabels = labelIds.length > 0 
        ? await this.labelRepository.findBy({ id: In(labelIds) }) 
        : [];

      const added = newLabels.filter(n => !oldLabels.some(o => o.id === n.id));
      const removed = oldLabels.filter(o => !newLabels.some(n => n.id === o.id));

      for (const l of added) {
        await this.logActivity(
          id, 
          user?.id || 4, 
          "UPDATED", 
          `Added label: "${l.name}"`, 
          "label", 
          null, 
          l.name
        );
      }

      for (const l of removed) {
        await this.logActivity(
          id, 
          user?.id || 4, 
          "UPDATED", 
          `Removed label: "${l.name}"`, 
          "label", 
          l.name, 
          null
        );
      }
    }
    
    Object.assign(task, rest);

    if (assigneeIds !== undefined) {
      task.assignees = assigneeIds.length > 0 ? await this.userRepository.findBy({ id: In(assigneeIds) }) : [];
    }

    if (labelIds !== undefined) {
      task.labels = labelIds.length > 0 ? await this.labelRepository.findBy({ id: In(labelIds) }) : [];
    }

    // Prevent TypeORM from trying to sync these relations and causing null foreign key errors
    delete (task as any).activities;
    delete (task as any).checklists;
    delete (task as any).comments;
    delete (task as any).attachments;
    if (rest.priorityId !== undefined) {
      delete (task as any).priority;
    }

    const savedTask = await this.taskRepository.save(task);

    if (rest.status && rest.status !== oldStatus) {
      const getStatusName = (statusId: string) => {
        const col = task.workspace?.columns?.find((c: any) => c.id === statusId);
        return col ? col.title : statusId;
      };
      const oldStatusName = getStatusName(oldStatus);
      const newStatusName = getStatusName(rest.status);

      await this.logActivity(
        id, 
        user?.id || 4, 
        "STATUS_CHANGED", 
        `Changed status from "${oldStatusName}" to "${newStatusName}"`,
        "status",
        oldStatusName,
        newStatusName
      );
    }

    if ((rest.status && rest.status !== oldStatus) || (rest.position !== undefined && rest.position !== oldPosition)) {
      this.tasksGateway.emitTaskMoved(savedTask.workspaceId, savedTask.id, { newStatus: savedTask.status, newPosition: savedTask.position });
    }

    this.tasksGateway.emitTaskUpdated(savedTask.workspaceId, savedTask);

    return savedTask;
  }

  async moveTasksByStatus(workspaceId: number, oldStatus: string, newStatus: string, user?: RequestUser) {
    const workspace = await this.workspaceRepository.findOneBy({ id: workspaceId });
    const getStatusName = (statusId: string) => {
      const col = workspace?.columns?.find((c: any) => c.id === statusId);
      return col ? col.title : statusId;
    };
    const oldStatusName = getStatusName(oldStatus);
    const newStatusName = getStatusName(newStatus);

    const tasks = await this.taskRepository.find({ where: { workspaceId, status: oldStatus, isDeleted: false } });
    if (tasks.length === 0) return { count: 0 };

    for (const task of tasks) {
      task.status = newStatus;
      await this.taskRepository.save(task);
      this.tasksGateway.emitTaskMoved(workspaceId, task.id, { newStatus: task.status, newPosition: task.position });
      this.tasksGateway.emitTaskUpdated(workspaceId, task);
      await this.logActivity(
        task.id, 
        user?.id || 4, 
        "STATUS_CHANGED", 
        `Changed status from "${oldStatusName}" to "${newStatusName}" due to column deletion`,
        "status",
        oldStatusName,
        newStatusName
      );
    }

    return { count: tasks.length };
  }

  async remove(id: number, user?: RequestUser): Promise<void> {
    const task = await this.findOneOrFail(id);
    task.isDeleted = true;
    task.deletedAt = new Date();
    await this.taskRepository.save(task);
    await this.logActivity(
      id, 
      user?.id || 4, 
      "DELETED", 
      `Deleted task "${task.taskCode}"`,
      "task",
      task.taskCode,
      null
    );
    this.tasksGateway.emitTaskDeleted(task.workspaceId, id);
  }

  // --- Checklists ---
  async addChecklist(taskId: number, dto: CreateTaskChecklistDto, user?: RequestUser): Promise<TaskChecklist> {
    const task = await this.findOneOrFail(taskId);
    const checklist = this.checklistRepository.create({ ...dto, taskId });
    const saved = await this.checklistRepository.save(checklist);
    await this.logActivity(
      taskId, 
      user?.id || 4, 
      "CHECKLIST_ADDED", 
      `Added checklist item: "${dto.content}"`,
      "checklist",
      null,
      dto.content
    );
    this.tasksGateway.emitTaskUpdated(task.workspaceId, await this.findOneOrFail(taskId));
    return saved;
  }

  async updateChecklist(taskId: number, checklistId: number, dto: UpdateTaskChecklistDto, user?: RequestUser): Promise<TaskChecklist> {
    const task = await this.findOneOrFail(taskId);
    const checklist = await this.checklistRepository.findOne({ where: { id: checklistId, taskId, isDeleted: false } });
    if (!checklist) throw new NotFoundException("Checklist item not found");
    
    const oldContent = checklist.content;
    const oldIsDone = checklist.isDone;
    
    Object.assign(checklist, dto);
    const saved = await this.checklistRepository.save(checklist);
    
    let desc = `Updated checklist item: "${saved.content}"`;
    let oldVal = oldContent;
    let newVal = saved.content;

    if (dto.isDone !== undefined && dto.isDone !== oldIsDone) {
      if (saved.isDone) {
        desc = `Completed checklist item: "${saved.content}"`;
        oldVal = "Incomplete";
        newVal = "Complete";
      } else {
        desc = `Uncompleted checklist item: "${saved.content}"`;
        oldVal = "Complete";
        newVal = "Incomplete";
      }
    }

    await this.logActivity(taskId, user?.id || 4, "CHECKLIST_UPDATED", desc, "checklist", oldVal, newVal);
    this.tasksGateway.emitTaskUpdated(task.workspaceId, await this.findOneOrFail(taskId));
    return saved;
  }

  async removeChecklist(taskId: number, checklistId: number, user?: RequestUser): Promise<void> {
    const task = await this.findOneOrFail(taskId);
    const checklist = await this.checklistRepository.findOne({ where: { id: checklistId, taskId, isDeleted: false } });
    if (!checklist) throw new NotFoundException("Checklist item not found");
    checklist.isDeleted = true;
    checklist.deletedAt = new Date();
    await this.checklistRepository.save(checklist);
    await this.logActivity(
      taskId, 
      user?.id || 4, 
      "CHECKLIST_DELETED", 
      `Deleted checklist item: "${checklist.content}"`,
      "checklist",
      checklist.content,
      null
    );
    this.tasksGateway.emitTaskUpdated(task.workspaceId, await this.findOneOrFail(taskId));
  }

  async syncChecklists(taskId: number, dto: SyncTaskChecklistsDto, user?: RequestUser): Promise<TaskChecklist[]> {
    const task = await this.findOneOrFail(taskId);
    const currentChecklists = await this.checklistRepository.find({ where: { taskId, isDeleted: false } });

    const dtoIds = dto.checklists.map(c => c.id).filter(id => id && id > 0);
    
    // Items to delete
    const itemsToDelete = currentChecklists.filter(c => !dtoIds.includes(c.id));
    for (const item of itemsToDelete) {
      item.isDeleted = true;
      item.deletedAt = new Date();
      await this.checklistRepository.save(item);
      await this.logActivity(
        taskId, 
        user?.id || 4, 
        "CHECKLIST_DELETED", 
        `Deleted checklist item: "${item.content}"`,
        "checklist",
        item.content,
        null
      );
    }

    // Items to update and insert
    for (const itemDto of dto.checklists) {
      if (itemDto.id && itemDto.id > 0) {
        // Update
        const existing = currentChecklists.find(c => c.id === itemDto.id);
        if (existing && (existing.content !== itemDto.content || existing.isDone !== itemDto.isDone)) {
          const oldContent = existing.content;
          const oldIsDone = existing.isDone;
          existing.content = itemDto.content;
          existing.isDone = itemDto.isDone;
          await this.checklistRepository.save(existing);
          
          let desc = `Updated checklist item: "${existing.content}"`;
          let oldVal = oldContent;
          let newVal = existing.content;

          if (itemDto.isDone !== undefined && itemDto.isDone !== oldIsDone) {
            if (existing.isDone) {
              desc = `Completed checklist item: "${existing.content}"`;
              oldVal = "Incomplete";
              newVal = "Complete";
            } else {
              desc = `Uncompleted checklist item: "${existing.content}"`;
              oldVal = "Complete";
              newVal = "Incomplete";
            }
          }
          await this.logActivity(taskId, user?.id || 4, "CHECKLIST_UPDATED", desc, "checklist", oldVal, newVal);
        }
      } else {
        // Insert
        const newItem = this.checklistRepository.create({
          content: itemDto.content,
          isDone: itemDto.isDone,
          taskId
        });
        await this.checklistRepository.save(newItem);
        await this.logActivity(
          taskId, 
          user?.id || 4, 
          "CHECKLIST_ADDED", 
          `Added checklist item: "${newItem.content}"`,
          "checklist",
          null,
          newItem.content
        );
      }
    }

    this.tasksGateway.emitTaskUpdated(task.workspaceId, await this.findOneOrFail(taskId));
    return this.checklistRepository.find({ where: { taskId, isDeleted: false }, order: { id: "ASC" } });
  }

  // --- Comments ---
  async getComments(taskId: number, page: number = 1, limit: number = 5) {
    const [data, total] = await this.commentRepository.findAndCount({
      where: { taskId, isDeleted: false },
      relations: ["author"],
      order: { createdAt: "DESC" },
      skip: (page - 1) * limit,
      take: limit
    });
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async addComment(taskId: number, dto: CreateTaskCommentDto, user: RequestUser): Promise<TaskComment> {
    const task = await this.findOneOrFail(taskId);
    const comment = this.commentRepository.create({
      content: dto.content,
      taskId,
      authorId: user.id
    });
    const saved = await this.commentRepository.save(comment);
    
    // Fetch with author info
    const commentWithAuthor = await this.commentRepository.findOne({
      where: { id: saved.id },
      relations: ["author"]
    });
    if (!commentWithAuthor) throw new NotFoundException("Failed to fetch saved comment");
    
    const snippet = dto.content.substring(0, 30) + (dto.content.length > 30 ? '...' : '');
    await this.logActivity(
      taskId, 
      user.id, 
      "COMMENTED", 
      `Added comment: "${snippet}"`,
      "comment",
      null,
      dto.content
    );
    this.tasksGateway.emitCommentAdded(task.workspaceId, taskId, commentWithAuthor);
    return commentWithAuthor;
  }

  async updateComment(taskId: number, commentId: number, dto: UpdateTaskCommentDto): Promise<TaskComment> {
    const comment = await this.commentRepository.findOne({ where: { id: commentId, taskId, isDeleted: false } });
    if (!comment) throw new NotFoundException("Comment not found");
    Object.assign(comment, dto);
    return this.commentRepository.save(comment);
  }

  async removeComment(taskId: number, commentId: number, user?: RequestUser): Promise<void> {
    const comment = await this.commentRepository.findOne({ where: { id: commentId, taskId, isDeleted: false } });
    if (!comment) throw new NotFoundException("Comment not found");
    comment.isDeleted = true;
    comment.deletedAt = new Date();
    await this.commentRepository.save(comment);

    const snippet = comment.content.substring(0, 30) + (comment.content.length > 30 ? '...' : '');
    await this.logActivity(
      taskId, 
      user?.id || 4, 
      "COMMENT_DELETED", 
      `Deleted comment: "${snippet}"`,
      "comment",
      comment.content,
      null
    );
  }

  // --- Attachments ---
  async addAttachment(taskId: number, fileData: { fileName: string, fileUrl: string, publicId: string, fileType: string, fileSize: number }, user: RequestUser): Promise<TaskAttachment> {
    const task = await this.findOneOrFail(taskId);
    const attachment = this.attachmentRepository.create({
      ...fileData,
      taskId,
      uploadedById: user.id
    });
    const saved = await this.attachmentRepository.save(attachment);
    await this.logActivity(
      taskId, 
      user.id, 
      "ATTACHMENT_ADDED", 
      `Uploaded attachment: "${fileData.fileName}"`,
      "attachment",
      null,
      fileData.fileName
    );
    this.tasksGateway.emitTaskUpdated(task.workspaceId, await this.findOneOrFail(taskId));
    return saved;
  }

  async removeAttachment(taskId: number, attachmentId: number, user?: RequestUser): Promise<void> {
    const task = await this.findOneOrFail(taskId);
    const attachment = await this.attachmentRepository.findOne({ where: { id: attachmentId, taskId, isDeleted: false } });
    if (!attachment) throw new NotFoundException("Attachment not found");
    attachment.isDeleted = true;
    attachment.deletedAt = new Date();
    await this.attachmentRepository.save(attachment);

    await this.logActivity(
      taskId, 
      user?.id || 4, 
      "ATTACHMENT_DELETED", 
      `Deleted attachment: "${attachment.fileName}"`,
      "attachment",
      attachment.fileName,
      null
    );

    this.tasksGateway.emitTaskUpdated(task.workspaceId, await this.findOneOrFail(taskId));
  }

  async setAttachmentCover(taskId: number, attachmentId: number): Promise<void> {
    const task = await this.findOneOrFail(taskId);
    const attachment = await this.attachmentRepository.findOne({ where: { id: attachmentId, taskId, isDeleted: false } });
    if (!attachment) throw new NotFoundException("Attachment not found");

    // Unset current cover
    await this.attachmentRepository.update({ taskId, isDeleted: false }, { isCover: false });
    
    // Set new cover
    await this.attachmentRepository.update({ id: attachmentId }, { isCover: true });
    
    this.tasksGateway.emitTaskUpdated(task.workspaceId, await this.findOneOrFail(taskId));
  }

  // --- Activities ---
  async getActivities(taskId: number, page: number = 1, limit: number = 10) {
    const [data, total] = await this.activityRepository.findAndCount({
      where: { taskId },
      relations: ["user"],
      order: { createdAt: "DESC" },
      skip: (page - 1) * limit,
      take: limit
    });
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async logActivity(
    taskId: number, 
    userId: number, 
    action: string, 
    description: string, 
    fieldName?: string | null, 
    oldValue?: string | null, 
    newValue?: string | null,
    metadata?: any
  ) {
    const activity = this.activityRepository.create({
      taskId,
      userId,
      action,
      description,
      fieldName,
      oldValue,
      newValue,
      metadata
    });
    await this.activityRepository.save(activity);
  }
}
