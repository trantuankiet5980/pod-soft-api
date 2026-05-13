import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './entities/task.entity';
import { TaskChecklist } from './entities/task-checklist.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskFilterDto } from './dto/task-filter.dto';
import { RequestUser } from '../../common/types/request-user.interface';
import { CreateTaskChecklistDto, UpdateTaskChecklistDto } from './dto/task-checklist.dto';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>,
    @InjectRepository(TaskChecklist)
    private readonly checklistRepository: Repository<TaskChecklist>,
  ) {}

  async create(createTaskDto: CreateTaskDto, user: RequestUser): Promise<Task> {
    const task = this.taskRepository.create({
      ...createTaskDto,
      createdById: user.id,
    });
    return this.taskRepository.save(task);
  }

  async findAll(filterDto: TaskFilterDto) {
    const { page = 1, limit = 20, search, status, tag, assigneeId, priority } = filterDto;
    
    const query = this.taskRepository.createQueryBuilder('task')
      .leftJoinAndSelect('task.checklists', 'checklist', 'checklist.isDeleted = false')
      .where('task.isDeleted = :isDeleted', { isDeleted: false });

    if (search) {
      query.andWhere('task.title ILIKE :search', { search: `%${search}%` });
    }
    if (status) query.andWhere('task.status = :status', { status });
    if (tag) query.andWhere('task.tag = :tag', { tag });
    if (assigneeId) query.andWhere('task.assigneeId = :assigneeId', { assigneeId });
    if (priority) query.andWhere('task.priority = :priority', { priority });

    const [tasks, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy('task.createdAt', 'DESC')
      .getManyAndCount();

    return {
      data: tasks,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOneOrFail(id: number): Promise<Task> {
    const task = await this.taskRepository.findOne({
      where: { id, isDeleted: false },
      relations: ['checklists'],
    });
    if (!task) {
      throw new NotFoundException(`Task with ID ${id} not found`);
    }
    // Filter out deleted checklists
    if (task.checklists) {
      task.checklists = task.checklists.filter(c => !c.isDeleted);
    }
    return task;
  }

  async update(id: number, updateTaskDto: UpdateTaskDto): Promise<Task> {
    const task = await this.findOneOrFail(id);
    Object.assign(task, updateTaskDto);
    return this.taskRepository.save(task);
  }

  async remove(id: number): Promise<void> {
    const task = await this.findOneOrFail(id);
    task.isDeleted = true;
    task.deletedAt = new Date();
    await this.taskRepository.save(task);
  }

  async addChecklist(taskId: number, dto: CreateTaskChecklistDto): Promise<TaskChecklist> {
    await this.findOneOrFail(taskId);
    const checklist = this.checklistRepository.create({
      ...dto,
      taskId,
    });
    return this.checklistRepository.save(checklist);
  }

  async updateChecklist(taskId: number, checklistId: number, dto: UpdateTaskChecklistDto): Promise<TaskChecklist> {
    const checklist = await this.checklistRepository.findOne({
      where: { id: checklistId, taskId, isDeleted: false },
    });
    if (!checklist) throw new NotFoundException('Checklist item not found');
    
    Object.assign(checklist, dto);
    return this.checklistRepository.save(checklist);
  }

  async removeChecklist(taskId: number, checklistId: number): Promise<void> {
    const checklist = await this.checklistRepository.findOne({
      where: { id: checklistId, taskId, isDeleted: false },
    });
    if (!checklist) throw new NotFoundException('Checklist item not found');
    
    checklist.isDeleted = true;
    checklist.deletedAt = new Date();
    await this.checklistRepository.save(checklist);
  }
}
