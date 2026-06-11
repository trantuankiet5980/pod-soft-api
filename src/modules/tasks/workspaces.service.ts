import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TaskWorkspace } from "./entities/task-workspace.entity";
import { CreateTaskWorkspaceDto } from "./dto/create-task-workspace.dto";
import { UpdateTaskWorkspaceDto } from "./dto/update-task-workspace.dto";
import { TaskWorkspaceMemberDto } from "./dto/task-workspace-member.dto";
import { User } from "../users/entities/user.entity";
import { Department } from "../users/entities/department.entity";
import { Group } from "../authorization/entities/group.entity";
import { Employee } from "../employees/entities/employee.entity";
import { TasksGateway } from "./tasks.gateway";
import { TaskLabel } from "./entities/task-label.entity";

@Injectable()
export class WorkspacesService {
  private readonly DEFAULT_COLUMNS = [
    { id: "To-do", title: "To Do", dot: "bg-slate-400" },
    { id: "In Progress", title: "In Progress", dot: "bg-blue-500" },
    { id: "In Review", title: "Waiting Approval", dot: "bg-amber-400" },
    { id: "Done", title: "Done", dot: "bg-green-500" }
  ];
  constructor(
    @InjectRepository(TaskWorkspace)
    private readonly workspaceRepository: Repository<TaskWorkspace>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(TaskLabel)
    private readonly labelRepository: Repository<TaskLabel>,
    private readonly tasksGateway: TasksGateway,
  ) {}

  async findAll(query: { departmentId?: number; groupId?: number } = {}, userId: number) {
    const qb = this.workspaceRepository.createQueryBuilder("workspace")
      .leftJoinAndSelect("workspace.members", "member")
      .leftJoinAndSelect("workspace.createdBy", "createdBy")
      .leftJoinAndSelect("workspace.department", "department")
      .leftJoinAndSelect("workspace.group", "group")
      .where("workspace.isDeleted = :isDeleted", { isDeleted: false });

    // Ensure user only sees workspaces they are a member of, or they created
    qb.andWhere("(member.id = :userId OR workspace.createdById = :userId)", { userId });

    if (query.departmentId) qb.andWhere("workspace.departmentId = :departmentId", { departmentId: query.departmentId });
    if (query.groupId) qb.andWhere("workspace.groupId = :groupId", { groupId: query.groupId });

    qb.orderBy("workspace.createdAt", "DESC");
    return qb.getMany();
  }

  async findOne(id: number) {
    const workspace = await this.workspaceRepository.findOne({
      where: { id, isDeleted: false },
      relations: ["members", "createdBy", "department", "group"],
    });

    if (!workspace) {
      throw new NotFoundException(`Workspace with ID ${id} not found`);
    }

    if (!workspace.columns) {
      workspace.columns = this.DEFAULT_COLUMNS;
    }

    return workspace;
  }

  async create(createDto: CreateTaskWorkspaceDto, userId: number) {
    if (!createDto.departmentId && !createDto.groupId) {
      throw new BadRequestException("Workspace must belong to either a department or a group");
    }
    if (createDto.departmentId && createDto.groupId) {
      throw new BadRequestException("Workspace cannot belong to both a department and a group");
    }

    const basePrefix = createDto.prefix.toUpperCase();
    let uniquePrefix = basePrefix;
    let counter = 1;
    while (true) {
      const existing = await this.workspaceRepository.findOne({ where: { prefix: uniquePrefix, isDeleted: false } });
      if (!existing) break;
      uniquePrefix = `${basePrefix}${counter}`;
      counter++;
    }

    const workspace = this.workspaceRepository.create({
      ...createDto,
      prefix: uniquePrefix,
      createdById: userId,
      taskCounter: 0,
      columns: this.DEFAULT_COLUMNS,
    });

    return this.workspaceRepository.save(workspace);
  }

  async update(id: number, updateDto: UpdateTaskWorkspaceDto) {
    const workspace = await this.findOne(id);
    Object.assign(workspace, updateDto);
    const saved = await this.workspaceRepository.save(workspace);
    if (updateDto.columns) {
      this.tasksGateway.emitWorkspaceUpdated(workspace.id, saved.columns);
    }
    return saved;
  }

  async remove(id: number) {
    const workspace = await this.findOne(id);
    workspace.isDeleted = true;
    workspace.deletedAt = new Date();
    return this.workspaceRepository.save(workspace);
  }

  async addMembers(id: number, dto: TaskWorkspaceMemberDto) {
    const workspace = await this.findOne(id);
    
    // Validating against department/group membership can be done here.
    const users = await this.userRepository.findByIds(dto.userIds);
    if (users.length !== dto.userIds.length) {
      throw new NotFoundException("Some users not found");
    }

    // Merge without duplicates
    const existingIds = workspace.members.map(m => m.id);
    const newUsers = users.filter(u => !existingIds.includes(u.id));
    
    workspace.members = [...workspace.members, ...newUsers];
    return this.workspaceRepository.save(workspace);
  }

  async removeMember(id: number, userId: number) {
    const workspace = await this.findOne(id);
    workspace.members = workspace.members.filter(m => m.id !== userId);
    return this.workspaceRepository.save(workspace);
  }

  async getAvailableMembers(id: number) {
    const workspace = await this.findOne(id);
    
    let candidates: User[] = [];
    if (workspace.departmentId) {
      const dept = await this.departmentRepository.findOne({
        where: { id: workspace.departmentId },
        relations: ["users"]
      });
      if (dept) {
        // Strictly check Employee table mapping since it's the source of truth for HR departments
        const employeesInDept = await this.userRepository.manager.find(Employee, {
          where: { departmentId: workspace.departmentId, isDeleted: false },
          relations: ["user"]
        });
        candidates = employeesInDept.map(e => e.user).filter(u => u && !u.isDeleted);
      }
    } else if (workspace.groupId) {
      const group = await this.groupRepository.findOne({
        where: { id: workspace.groupId },
        relations: ["users"]
      });
      if (group) candidates = group.users || [];
    }

    // Deduplicate candidates
    const uniqueCandidates = Array.from(new Map(candidates.map(c => [c.id, c])).values());

    const memberIds = workspace.members.map(m => m.id);
    return uniqueCandidates.filter(user => !memberIds.includes(user.id) && !user.isDeleted);
  }

  // --- Workspace Labels ---
  async getLabels(workspaceId: number): Promise<TaskLabel[]> {
    let labels = await this.labelRepository.find({
      where: { workspaceId, isDeleted: false },
      order: { id: "ASC" }
    });

    if (labels.length === 0) {
      const defaultLabels = [
        { name: "Pink", color: "#ec4899" },
        { name: "Test", color: "#f43f5e" },
        { name: "Yellow", color: "#eab308" },
        { name: "Green", color: "#22c55e" },
        { name: "Blue", color: "#3b82f6" },
        { name: "Purple", color: "#a855f7" }
      ];

      const createdLabels = defaultLabels.map(dl => this.labelRepository.create({
        ...dl,
        workspaceId
      }));

      labels = await this.labelRepository.save(createdLabels);
    }

    return labels;
  }

  async createLabel(workspaceId: number, data: { name: string, color: string }): Promise<TaskLabel> {
    const label = this.labelRepository.create({
      ...data,
      workspaceId
    });
    return this.labelRepository.save(label);
  }

  async updateLabel(workspaceId: number, labelId: number, data: { name?: string; color?: string }): Promise<TaskLabel> {
    const label = await this.labelRepository.findOne({
      where: { id: labelId, workspaceId, isDeleted: false }
    });
    if (!label) {
      throw new NotFoundException(`Label with ID ${labelId} not found in workspace ${workspaceId}`);
    }
    Object.assign(label, data);
    return this.labelRepository.save(label);
  }

  async removeLabel(workspaceId: number, labelId: number): Promise<void> {
    const label = await this.labelRepository.findOne({
      where: { id: labelId, workspaceId, isDeleted: false }
    });
    if (!label) {
      throw new NotFoundException(`Label with ID ${labelId} not found in workspace ${workspaceId}`);
    }
    label.isDeleted = true;
    label.deletedAt = new Date();
    await this.labelRepository.save(label);
  }
}
