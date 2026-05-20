import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, In } from "typeorm";
import { Task } from "./entities/task.entity";
import { TaskChecklist } from "./entities/task-checklist.entity";
import { User } from "../users/entities/user.entity";
import { CreateTaskDto } from "./dto/create-task.dto";
import { UpdateTaskDto } from "./dto/update-task.dto";
import { TaskFilterDto } from "./dto/task-filter.dto";
import { RequestUser } from "../../common/types/request-user.interface";
import {
  CreateTaskChecklistDto,
  UpdateTaskChecklistDto,
} from "./dto/task-checklist.dto";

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
  ) {}

  async create(createTaskDto: CreateTaskDto, user: RequestUser): Promise<Task> {
    const { assigneeIds, ...rest } = createTaskDto;
    const task = this.taskRepository.create({
      ...rest,
      createdById: user?.id || 4, // Default to Alex (Manager) for demo
    });

    if (assigneeIds && assigneeIds.length > 0) {
      task.assignees = await this.userRepository.find({
        where: { id: In(assigneeIds) },
      });
    }

    return this.taskRepository.save(task);
  }

  async findAll(filterDto: TaskFilterDto) {
    const {
      page = 1,
      limit = 1000,
      search,
      status,
      tag,
      assigneeId,
      priority,
    } = filterDto;

    const query = this.taskRepository
      .createQueryBuilder("task")
      .leftJoinAndSelect(
        "task.checklists",
        "checklist",
        "checklist.isDeleted = false",
      )
      .leftJoinAndSelect("task.assignees", "assignee")
      .where("task.isDeleted = :isDeleted", { isDeleted: false });

    if (search) {
      query.andWhere("task.title ILIKE :search", { search: `%${search}%` });
    }
    if (status) query.andWhere("task.status = :status", { status });
    if (tag) query.andWhere("task.tag = :tag", { tag });
    if (priority) query.andWhere("task.priority = :priority", { priority });

    if (assigneeId) {
      query.innerJoin(
        "task.assignees",
        "filterAssignee",
        "filterAssignee.id = :assigneeId",
        { assigneeId },
      );
    }

    try {
      const [tasks, total] = await query
        .skip((page - 1) * limit)
        .take(limit)
        .orderBy("task.createdAt", "DESC")
        .getManyAndCount();

      return {
        data: tasks,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } catch (err) {
      this.logger.error(
        "Error fetching tasks",
        err instanceof Error ? err.stack : String(err),
      );
      throw err;
    }
  }

  async findOneOrFail(id: number): Promise<Task> {
    const task = await this.taskRepository.findOne({
      where: { id, isDeleted: false },
      relations: ["checklists", "assignees"],
    });
    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
    // Filter out deleted checklists
    if (task.checklists) {
      task.checklists = task.checklists.filter((c) => !c.isDeleted);
    }
    return task;
  }

  async update(id: number, updateTaskDto: UpdateTaskDto): Promise<Task> {
    const task = await this.findOneOrFail(id);
    const { assigneeIds, ...rest } = updateTaskDto;

    Object.assign(task, rest);

    if (assigneeIds !== undefined) {
      if (assigneeIds.length > 0) {
        task.assignees = await this.userRepository.find({
          where: { id: In(assigneeIds) },
        });
      } else {
        task.assignees = [];
      }
    }

    return this.taskRepository.save(task);
  }

  async remove(id: number): Promise<void> {
    const task = await this.findOneOrFail(id);
    task.isDeleted = true;
    task.deletedAt = new Date();
    await this.taskRepository.save(task);
  }

  async addChecklist(
    taskId: number,
    dto: CreateTaskChecklistDto,
  ): Promise<TaskChecklist> {
    await this.findOneOrFail(taskId);
    const checklist = this.checklistRepository.create({
      ...dto,
      taskId,
    });
    return this.checklistRepository.save(checklist);
  }

  async updateChecklist(
    taskId: number,
    checklistId: number,
    dto: UpdateTaskChecklistDto,
  ): Promise<TaskChecklist> {
    const checklist = await this.checklistRepository.findOne({
      where: { id: checklistId, taskId, isDeleted: false },
    });
    if (!checklist) throw new NotFoundException("Checklist item not found");

    Object.assign(checklist, dto);
    return this.checklistRepository.save(checklist);
  }

  async removeChecklist(taskId: number, checklistId: number): Promise<void> {
    const checklist = await this.checklistRepository.findOne({
      where: { id: checklistId, taskId, isDeleted: false },
    });
    if (!checklist) throw new NotFoundException("Checklist item not found");

    checklist.isDeleted = true;
    checklist.deletedAt = new Date();
    await this.checklistRepository.save(checklist);
  }
}
