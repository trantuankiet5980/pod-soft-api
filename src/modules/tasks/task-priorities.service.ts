import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TaskPriority } from "./entities/task-priority.entity";
import { CreateTaskPriorityDto } from "./dto/create-task-priority.dto";
import { UpdateTaskPriorityDto } from "./dto/update-task-priority.dto";
import { Task } from "./entities/task.entity";

@Injectable()
export class TaskPrioritiesService {
  constructor(
    @InjectRepository(TaskPriority)
    private readonly priorityRepository: Repository<TaskPriority>,
    @InjectRepository(Task)
    private readonly taskRepository: Repository<Task>
  ) {}

  async findAll() {
    return this.priorityRepository.find({
      where: { isDeleted: false },
      order: { level: "ASC" },
    });
  }

  async create(createDto: CreateTaskPriorityDto) {
    if (createDto.isDefault) {
      await this.clearDefaultPriority();
    }
    const priority = this.priorityRepository.create(createDto);
    return this.priorityRepository.save(priority);
  }

  async update(id: number, updateDto: UpdateTaskPriorityDto) {
    const priority = await this.findOne(id);
    
    if (updateDto.isDefault && !priority.isDefault) {
      await this.clearDefaultPriority();
    }

    Object.assign(priority, updateDto);
    return this.priorityRepository.save(priority);
  }

  async remove(id: number) {
    const priority = await this.findOne(id);
    
    // Check if priority is in use
    const count = await this.taskRepository.count({ where: { priorityId: id, isDeleted: false } });
    if (count > 0) {
      throw new BadRequestException("Cannot delete priority that is in use by tasks");
    }

    priority.isDeleted = true;
    priority.deletedAt = new Date();
    return this.priorityRepository.save(priority);
  }

  async setDefault(id: number) {
    const priority = await this.findOne(id);
    if (!priority.isDefault) {
      await this.clearDefaultPriority();
      priority.isDefault = true;
      await this.priorityRepository.save(priority);
    }
    return priority;
  }

  private async findOne(id: number) {
    const priority = await this.priorityRepository.findOne({ where: { id, isDeleted: false } });
    if (!priority) {
      throw new NotFoundException(`Task priority with ID ${id} not found`);
    }
    return priority;
  }

  private async clearDefaultPriority() {
    const defaultPriorities = await this.priorityRepository.find({ where: { isDefault: true, isDeleted: false } });
    for (const p of defaultPriorities) {
      p.isDefault = false;
      await this.priorityRepository.save(p);
    }
  }
}
