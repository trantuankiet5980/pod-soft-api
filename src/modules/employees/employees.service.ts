import { Injectable, NotFoundException, BadRequestException, Inject, forwardRef, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { Employee, EmployeeStatus } from './entities/employee.entity';
import { AttendanceRecord, AttendanceStatus } from './entities/attendance-record.entity';
import { UpsertAttendanceDto } from './dto/upsert-attendance.dto';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { UpdateMyProfileDto } from './dto/update-my-profile.dto';
import { EmployeeChangeHistory } from './entities/employee-change-history.entity';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Role } from '../authorization/entities/role.entity';
import { Group } from '../authorization/entities/group.entity';
import { UserRole } from '../authorization/entities/user-role.entity';
import { SystemLogsService } from '../system-logs/system-logs.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class EmployeesService {
  private readonly logger = new Logger(EmployeesService.name);

  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(AttendanceRecord)
    private readonly attendanceRepository: Repository<AttendanceRecord>,
    @InjectRepository(EmployeeChangeHistory)
    private readonly historyRepository: Repository<EmployeeChangeHistory>,
    @Inject(forwardRef(() => UsersService))
    private readonly usersService: UsersService,
    private readonly systemLogsService: SystemLogsService,
  ) {}

  async findOne(id: string): Promise<Employee> {
    const employee = await this.employeeRepository.findOne({
      where: { id, isDeleted: false },
      relations: [
        'user',
        'user.userRoles',
        'user.userRoles.role',
        'user.groups',
        'user.groups.groupRoles',
        'user.groups.groupRoles.role',
        'contracts',
        'department',
        'position',
        'teamManager',
      ],
    });

    if (!employee) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }

    return employee;
  }

  async findAll(paginationDto: PaginationDto & { departmentId?: number, status?: string }) {
    const { page = 1, limit = 20, search, departmentId, status } = paginationDto;
    const query = this.employeeRepository.createQueryBuilder("employee")
      .leftJoinAndSelect("employee.user", "user")
      .leftJoinAndSelect("employee.department", "department")
      .leftJoinAndSelect("employee.position", "position")
      .leftJoinAndSelect("employee.teamManager", "teamManager")
      .where("employee.isDeleted = :isDeleted", { isDeleted: false });

    if (search) {
      query.andWhere(
        "(employee.fullName ILIKE :search OR employee.employeeCode ILIKE :search OR employee.phone ILIKE :search)",
        { search: `%${search}%` }
      );
    }
    
    if (departmentId) {
      query.andWhere("employee.departmentId = :departmentId", { departmentId });
    }
    
    if (status) {
      query.andWhere("employee.status = :status", { status });
    }

    const [data, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy("employee.createdAt", "DESC")
      .getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async create(createEmployeeDto: CreateEmployeeDto, changedByUserId?: number): Promise<Employee> {
    await this.validateUniqueFields(createEmployeeDto);

    return this.employeeRepository.manager.transaction(async (manager) => {
      const { roleIds, groupIds, ...employeePayload } = createEmployeeDto;
      const employeeCode = await this.generateEmployeeCode(manager);
      const user = await this.createLoginUserForEmployee(employeeCode, createEmployeeDto, manager);

      const newEmployee = manager.create(Employee, {
        ...employeePayload,
        employeeCode,
        nameNoAccent: this.toNameNoAccent(createEmployeeDto.fullName),
        userId: user.id,
      });

      const savedEmployee = await manager.save(Employee, newEmployee);
      await this.assignUserAccess(savedEmployee.id, user.id, roleIds, groupIds, changedByUserId ?? null, manager);

      const fieldsToLog = ['fullName', 'gender', 'dateOfBirth', 'phone', 'departmentId', 'positionId', 'startDate', 'status'];
      for (const field of fieldsToLog) {
        if ((savedEmployee as any)[field] !== undefined && (savedEmployee as any)[field] !== null) {
          await this.recordHistory(savedEmployee.id, 'CREATE', field, null, (savedEmployee as any)[field], changedByUserId, manager);
        }
      }

      return manager.findOneOrFail(Employee, {
        where: { id: savedEmployee.id },
        relations: [
          'user',
          'user.userRoles',
          'user.userRoles.role',
          'user.groups',
          'user.groups.groupRoles',
          'user.groups.groupRoles.role',
          'contracts',
          'department',
          'position',
          'teamManager',
        ],
      });
    });

  }

  private async generateEmployeeCode(manager: EntityManager): Promise<string> {
    const lastEmployee = await manager.findOne(Employee, {
      where: {},
      order: { employeeCode: 'DESC' },
    });

    let nextNum = 1;
    if (lastEmployee?.employeeCode?.startsWith('POD')) {
      const numPart = parseInt(lastEmployee.employeeCode.replace('POD', ''), 10);
      if (!isNaN(numPart)) {
        nextNum = numPart + 1;
      }
    }

    return `POD${String(nextNum).padStart(4, '0')}`;
  }

  private toNameNoAccent(fullName: string): string {
    return fullName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D");
  }

  private isLoginActiveStatus(status?: EmployeeStatus | null): boolean {
    const normalizedStatus = status ?? EmployeeStatus.PROBATION;
    return normalizedStatus === EmployeeStatus.ACTIVE || normalizedStatus === EmployeeStatus.PROBATION;
  }

  private async createLoginUserForEmployee(
    employeeCode: string,
    createEmployeeDto: CreateEmployeeDto,
    manager: EntityManager,
  ): Promise<User> {
    const email = createEmployeeDto.companyEmail || createEmployeeDto.personalEmail || `${employeeCode.toLowerCase()}@pod.local`;
    const existingUser = await manager.findOne(User, { where: { username: employeeCode } });
    if (existingUser) {
      throw new BadRequestException(`Username '${employeeCode}' is already in use.`);
    }

    if (email) {
      const existingEmail = await manager.findOne(User, { where: { email } });
      if (existingEmail) {
        throw new BadRequestException(`Email '${email}' is already in use.`);
      }
    }

    const user = manager.create(User, {
      username: employeeCode,
      passwordHash: await bcrypt.hash(employeeCode, 12),
      fullName: createEmployeeDto.fullName,
      email,
      citizenId: createEmployeeDto.nationalId || "",
      departmentId: createEmployeeDto.departmentId ?? null,
      position: createEmployeeDto.positionId ? String(createEmployeeDto.positionId) : "",
      isActive: this.isLoginActiveStatus(createEmployeeDto.status),
    });

    return manager.save(User, user);
  }

  private normalizeIds(ids?: number[] | null): number[] {
    return Array.from(
      new Set(
        (ids ?? [])
          .map((id) => Number(id))
          .filter((id) => Number.isInteger(id) && id > 0),
      ),
    );
  }

  private async assertAccessIdsExist(
    manager: EntityManager,
    roleIds: number[],
    groupIds: number[],
  ): Promise<void> {
    if (roleIds.length > 0) {
      const foundRoles = await manager
        .createQueryBuilder(Role, "role")
        .where("role.id IN (:...roleIds)", { roleIds })
        .getMany();
      const foundRoleIds = new Set(foundRoles.map((role) => role.id));
      const missingRoleIds = roleIds.filter((id) => !foundRoleIds.has(id));
      if (missingRoleIds.length > 0) {
        throw new BadRequestException(`Role IDs not found: ${missingRoleIds.join(", ")}`);
      }
    }

    if (groupIds.length > 0) {
      const foundGroups = await manager
        .createQueryBuilder(Group, "appGroup")
        .where("appGroup.id IN (:...groupIds)", { groupIds })
        .getMany();
      const foundGroupIds = new Set(foundGroups.map((group) => group.id));
      const missingGroupIds = groupIds.filter((id) => !foundGroupIds.has(id));
      if (missingGroupIds.length > 0) {
        throw new BadRequestException(`Group IDs not found: ${missingGroupIds.join(", ")}`);
      }
    }
  }

  private async assignUserAccess(
    employeeId: string,
    userId: number,
    roleIds: number[] | undefined,
    groupIds: number[] | undefined,
    assignedById: number | null,
    manager: EntityManager,
  ): Promise<void> {
    const uniqueRoleIds = this.normalizeIds(roleIds);
    const uniqueGroupIds = this.normalizeIds(groupIds);
    await this.assertAccessIdsExist(manager, uniqueRoleIds, uniqueGroupIds);

    if (uniqueRoleIds.length > 0) {
      const userRoles = uniqueRoleIds.map((roleId) =>
        manager.create(UserRole, {
          userId,
          roleId,
          assignedById,
        }),
      );
      await manager.save(UserRole, userRoles);
      await this.writeAccessAudit(manager, {
        employeeId,
        userId,
        changedById: assignedById,
        entity: "EmployeeAccessRole",
        action: "CREATE",
        oldItems: [],
        newItems: await this.getRoleSummaries(manager, uniqueRoleIds),
        addedItems: await this.getRoleSummaries(manager, uniqueRoleIds),
        removedItems: [],
      });
    }

    if (uniqueGroupIds.length > 0) {
      await manager
        .createQueryBuilder()
        .relation(User, "groups")
        .of(userId)
        .add(uniqueGroupIds);
      await this.writeAccessAudit(manager, {
        employeeId,
        userId,
        changedById: assignedById,
        entity: "EmployeeAccessGroup",
        action: "CREATE",
        oldItems: [],
        newItems: await this.getGroupSummaries(manager, uniqueGroupIds),
        addedItems: await this.getGroupSummaries(manager, uniqueGroupIds),
        removedItems: [],
      });
    }
  }

  private async getRoleSummaries(
    manager: EntityManager,
    roleIds: number[],
  ): Promise<Array<{ id: number; name: string; type: string }>> {
    if (roleIds.length === 0) return [];

    const roles = await manager
      .createQueryBuilder(Role, "role")
      .where("role.id IN (:...roleIds)", { roleIds })
      .orderBy("role.name", "ASC")
      .getMany();

    return roles.map((role) => ({
      id: role.id,
      name: role.name,
      type: role.type,
    }));
  }

  private async getGroupSummaries(
    manager: EntityManager,
    groupIds: number[],
  ): Promise<Array<{ id: number; name: string }>> {
    if (groupIds.length === 0) return [];

    const groups = await manager
      .createQueryBuilder(Group, "appGroup")
      .where("appGroup.id IN (:...groupIds)", { groupIds })
      .orderBy("appGroup.name", "ASC")
      .getMany();

    return groups.map((group) => ({
      id: group.id,
      name: group.name,
    }));
  }

  private async writeAccessAudit(
    manager: EntityManager,
    params: {
      employeeId: string;
      userId: number;
      changedById: number | null;
      entity: string;
      action: "CREATE" | "UPDATE" | "DELETE" | "TERMINATE" | "ACTIVATE";
      oldItems: unknown[];
      newItems: unknown[];
      addedItems: unknown[];
      removedItems: unknown[];
    },
  ): Promise<void> {
    if (params.addedItems.length === 0 && params.removedItems.length === 0) {
      return;
    }

    await this.systemLogsService.createLog(
      params.changedById,
      "Users & Roles",
      params.entity === "EmployeeAccessRole" ? "Employee Roles" : "Employee Groups",
      this.formatAccessAuditAction(params.entity, params.addedItems, params.removedItems),
      {
        entity: params.entity,
        entityId: params.userId,
        oldData: {
          employeeId: params.employeeId,
          userId: params.userId,
          items: params.oldItems,
        },
        newData: {
          employeeId: params.employeeId,
          userId: params.userId,
          items: params.newItems,
          added: params.addedItems,
          removed: params.removedItems,
        },
        metadata: {
          employeeId: params.employeeId,
          action: params.action,
        },
      },
    );
  }

  private formatAccessAuditAction(entity: string, addedItems: unknown[], removedItems: unknown[]): string {
    const label = entity === "EmployeeAccessRole" ? "roles" : "groups";
    const added = this.formatAccessAuditItems(addedItems);
    const removed = this.formatAccessAuditItems(removedItems);
    const parts = [];

    if (added) parts.push(`added ${label}: ${added}`);
    if (removed) parts.push(`removed ${label}: ${removed}`);

    return `Updated employee access (${parts.join("; ")})`;
  }

  private formatAccessAuditItems(items: unknown[]): string {
    return items
      .map((item) => {
        if (typeof item === "object" && item !== null && "name" in item) {
          return String((item as { name?: unknown }).name ?? "");
        }
        return "";
      })
      .filter(Boolean)
      .join(", ");
  }

  private async logAttendanceChange(
    userId: number | undefined,
    employeeId: string,
    action: "CREATE" | "UPDATE" | "DELETE",
    entityId: string | number,
    oldData: Record<string, unknown> | null,
    newData: Record<string, unknown> | null,
  ): Promise<void> {
    await this.systemLogsService.createLog(
      userId ?? null,
      "Employees",
      "Attendance",
      `${action} attendance record`,
      {
        entity: "AttendanceRecord",
        entityId,
        oldData,
        newData,
        metadata: { employeeId },
      },
    );
  }

  private async syncUserAccess(
    employeeId: string,
    userId: number,
    roleIds: number[] | undefined,
    groupIds: number[] | undefined,
    assignedById: number | null,
  ): Promise<void> {
    const manager = this.employeeRepository.manager;
    const uniqueRoleIds = roleIds === undefined ? undefined : this.normalizeIds(roleIds);
    const uniqueGroupIds = groupIds === undefined ? undefined : this.normalizeIds(groupIds);

    await this.assertAccessIdsExist(manager, uniqueRoleIds ?? [], uniqueGroupIds ?? []);

    if (uniqueRoleIds !== undefined) {
      const currentRoles = await manager.find(UserRole, {
        where: { userId },
        select: ["roleId"],
      });
      const currentRoleIds = currentRoles.map((role) => role.roleId);
      const roleIdsToRemove = currentRoleIds.filter((id) => !uniqueRoleIds.includes(id));
      const roleIdsToAdd = uniqueRoleIds.filter((id) => !currentRoleIds.includes(id));
      const oldRoles = await this.getRoleSummaries(manager, currentRoleIds);

      for (const roleId of roleIdsToRemove) {
        await manager.delete(UserRole, { userId, roleId });
      }

      if (roleIdsToAdd.length > 0) {
        await manager.save(
          UserRole,
          roleIdsToAdd.map((roleId) =>
            manager.create(UserRole, {
              userId,
              roleId,
              assignedById,
            }),
          ),
        );
      }

      await this.writeAccessAudit(manager, {
        employeeId,
        userId,
        changedById: assignedById,
        entity: "EmployeeAccessRole",
        action: "UPDATE",
        oldItems: oldRoles,
        newItems: await this.getRoleSummaries(manager, uniqueRoleIds),
        addedItems: await this.getRoleSummaries(manager, roleIdsToAdd),
        removedItems: await this.getRoleSummaries(manager, roleIdsToRemove),
      });
    }

    if (uniqueGroupIds !== undefined) {
      const currentGroups = await manager
        .createQueryBuilder()
        .select("ug.group_id", "groupId")
        .from("user_groups", "ug")
        .where("ug.user_id = :userId", { userId })
        .getRawMany<{ groupId: number }>();
      const currentGroupIds = currentGroups.map((group) => Number(group.groupId));
      const groupIdsToRemove = currentGroupIds.filter((id) => !uniqueGroupIds.includes(id));
      const groupIdsToAdd = uniqueGroupIds.filter((id) => !currentGroupIds.includes(id));
      const oldGroups = await this.getGroupSummaries(manager, currentGroupIds);

      if (groupIdsToAdd.length > 0 || groupIdsToRemove.length > 0) {
        await manager
          .createQueryBuilder()
          .relation(User, "groups")
          .of(userId)
          .addAndRemove(groupIdsToAdd, groupIdsToRemove);
      }

      await this.writeAccessAudit(manager, {
        employeeId,
        userId,
        changedById: assignedById,
        entity: "EmployeeAccessGroup",
        action: "UPDATE",
        oldItems: oldGroups,
        newItems: await this.getGroupSummaries(manager, uniqueGroupIds),
        addedItems: await this.getGroupSummaries(manager, groupIdsToAdd),
        removedItems: await this.getGroupSummaries(manager, groupIdsToRemove),
      });
    }
  }

  private async recordHistory(
    employeeId: string,
    action: string,
    fieldName: string,
    oldValue: any,
    newValue: any,
    changedBy?: number,
    manager?: EntityManager,
  ) {
    const repository = manager ? manager.getRepository(EmployeeChangeHistory) : this.historyRepository;
    const history = repository.create({
      employeeId,
      action,
      fieldName,
      oldValue: oldValue ? String(oldValue) : null,
      newValue: newValue ? String(newValue) : null,
      changedBy: changedBy ?? null,
    });
    await repository.save(history);
  }

  private async syncUserAccountFromEmployee(employee: Employee): Promise<void> {
    if (!employee.userId) {
      return;
    }

    await this.usersService.update(employee.userId, {
      fullName: employee.fullName,
      citizenId: employee.nationalId || "",
      departmentId: employee.departmentId ?? undefined,
      position: employee.positionId ? String(employee.positionId) : "",
      isActive: this.isLoginActiveStatus(employee.status),
    });
  }

  private async validateUniqueFields(dto: Partial<CreateEmployeeDto>, excludeEmployeeId?: string) {
    const fieldsToCheck = [
      { key: 'phone', label: 'Phone number' },
      { key: 'nationalId', label: 'Citizen ID' },
      { key: 'taxCode', label: 'Personal Tax Code' },
      { key: 'taxCodeOld', label: 'Old Tax Code' },
      { key: 'insuranceCode', label: 'Insurance Code' },
      { key: 'companyEmail', label: 'Company Email' },
      { key: 'personalEmail', label: 'Personal Email' },
    ];

    for (const field of fieldsToCheck) {
      const value = dto[field.key as keyof CreateEmployeeDto];
      if (value) {
        const query = this.employeeRepository.createQueryBuilder('employee')
          .where(`employee.${field.key} = :value`, { value })
          .andWhere('employee.isDeleted = false');
        
        if (excludeEmployeeId) {
          query.andWhere('employee.id != :excludeEmployeeId', { excludeEmployeeId });
        }
        
        const existing = await query.getOne();
        if (existing) {
          throw new BadRequestException(`${field.label} '${value}' is already in use by another employee.`);
        }
      }
    }
  }

  async update(id: string, updateEmployeeDto: UpdateEmployeeDto, changedByUserId?: number): Promise<Employee> {
    const employee = await this.findOne(id);
    const { roleIds, groupIds, ...employeeUpdateDto } = updateEmployeeDto;
    
    await this.validateUniqueFields(employeeUpdateDto, id);

    if (employeeUpdateDto.fullName && employeeUpdateDto.fullName !== employee.fullName) {
      employee.nameNoAccent = employeeUpdateDto.fullName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D");
    }

    const fieldsToCheck = Object.keys(employeeUpdateDto);
    this.logger.log(`Update payload: ${JSON.stringify(employeeUpdateDto)}`);
    for (const field of fieldsToCheck) {
       const oldValue = (employee as any)[field];
       const newValue = (employeeUpdateDto as any)[field];
       
       if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
          this.logger.log(`Field changed: ${field}. Old: ${oldValue} New: ${newValue}`);
          await this.recordHistory(
            employee.id, 
            'UPDATE', 
            field, 
            typeof oldValue === 'object' ? JSON.stringify(oldValue) : oldValue, 
            typeof newValue === 'object' ? JSON.stringify(newValue) : newValue,
            changedByUserId
          );
       }
    }

    Object.assign(employee, employeeUpdateDto);
    const savedEmployee = await this.employeeRepository.save(employee);
    await this.syncUserAccountFromEmployee(savedEmployee);
    if (savedEmployee.userId && (roleIds !== undefined || groupIds !== undefined)) {
      await this.syncUserAccess(savedEmployee.id, savedEmployee.userId, roleIds, groupIds, changedByUserId ?? null);
    }

    return savedEmployee;
  }

  async getHistory(employeeId: string, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const [data, total] = await this.historyRepository.findAndCount({
      where: { employeeId },
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async softDelete(id: string): Promise<void> {
    const employee = await this.findOne(id);
    employee.isDeleted = true;
    employee.deletedAt = new Date();
    await this.employeeRepository.save(employee);
    if (employee.userId) {
      await this.usersService.update(employee.userId, { isActive: false });
    }
  }

  async resetPassword(id: string, adminId: number, newPassword: string): Promise<void> {
    const employee = await this.findOne(id);
    if (!employee.userId) {
      throw new BadRequestException('Employee does not have an associated user account');
    }
    
    // Update user password to the provided new password
    await this.usersService.update(employee.userId, { passwordHash: newPassword });
    
    await this.recordHistory(
      employee.id,
      'UPDATE',
      'Password',
      '***',
      '***',
      adminId
    );
  }

  async findByUserId(userId: number): Promise<Employee> {
    const employee = await this.employeeRepository.findOne({
      where: { userId, isDeleted: false },
      relations: [
        'user',
        'user.userRoles',
        'user.userRoles.role',
        'user.groups',
        'user.groups.groupRoles',
        'user.groups.groupRoles.role',
        'department',
        'position',
        'teamManager',
      ],
    });

    if (!employee) {
      throw new NotFoundException(`Employee profile for user ${userId} not found`);
    }

    return employee;
  }

  async updateMyProfile(userId: number, updateMyProfileDto: UpdateMyProfileDto): Promise<Employee> {
    const employee = await this.findByUserId(userId);

    const fieldsToCheck = Object.keys(updateMyProfileDto);
    for (const field of fieldsToCheck) {
       const oldValue = (employee as any)[field];
       const newValue = (updateMyProfileDto as any)[field];
       
       if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
          await this.recordHistory(
            employee.id, 
            'UPDATE', 
            field, 
            typeof oldValue === 'object' ? JSON.stringify(oldValue) : oldValue, 
            typeof newValue === 'object' ? JSON.stringify(newValue) : newValue,
            userId
          );
       }
    }

    Object.assign(employee, updateMyProfileDto);
    return this.employeeRepository.save(employee);
  }

  private async resolveEmployeeId(identifier: string): Promise<string> {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identifier);
    if (isUuid) {
      return identifier;
    }
    
    // Attempt to find by userId
    const employee = await this.employeeRepository.findOne({
      where: { userId: parseInt(identifier, 10) }
    });
    
    if (!employee) {
      throw new NotFoundException(`Employee with identifier ${identifier} not found`);
    }
    
    return employee.id;
  }

  async getAllAttendanceSummary(month: number, year: number): Promise<AttendanceRecord[]> {
    const endDate = new Date(year, month, 0); // Last day of the month
    
    // Convert to YYYY-MM-DD string for comparison
    const startStr = `${year}-${String(month).padStart(2, '0')}-01`;
    const endStr = `${year}-${String(month).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;

    return this.attendanceRepository
      .createQueryBuilder('attendance')
      .leftJoinAndSelect('attendance.employee', 'employee')
      .where('attendance.date >= :startDate', { startDate: startStr })
      .andWhere('attendance.date <= :endDate', { endDate: endStr })
      .andWhere('attendance.isDeleted = false')
      .getMany();
  }

  async getAttendance(identifier: string, month: number, year: number): Promise<AttendanceRecord[]> {
    const employeeId = await this.resolveEmployeeId(identifier);
    const endDate = new Date(year, month, 0); // Last day of the month
    
    // Convert to YYYY-MM-DD string for comparison
    const startStr = `${year}-${String(month).padStart(2, '0')}-01`;
    const endStr = `${year}-${String(month).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;

    return this.attendanceRepository
      .createQueryBuilder('attendance')
      .where('attendance.employeeId = :employeeId', { employeeId })
      .andWhere('attendance.date >= :startDate', { startDate: startStr })
      .andWhere('attendance.date <= :endDate', { endDate: endStr })
      .andWhere('attendance.isDeleted = false')
      .getMany();
  }

  async upsertAttendance(identifier: string, dto: UpsertAttendanceDto, userId?: number): Promise<AttendanceRecord | { deleted: true }> {
    const employeeId = await this.resolveEmployeeId(identifier);

    // Check if record exists
    const record = await this.attendanceRepository.findOne({
      where: { employeeId, date: dto.date, isDeleted: false }
    });

    if (dto.status === AttendanceStatus.PRESENT && !dto.reason && record) {
      const oldData = { status: record.status, reason: record.reason };
      // If setting to PRESENT without a reason and it existed, we soft delete it
      record.isDeleted = true;
      record.deletedAt = new Date();
      await this.attendanceRepository.save(record);

      await this.logAttendanceChange(userId, employeeId, "DELETE", record.id, oldData, { isDeleted: true });

      return { deleted: true };
    }

    if (record) {
      const oldData = { status: record.status, reason: record.reason };
      record.status = dto.status;
      record.reason = dto.reason || null;
      record.recordedById = userId || null; 
      await this.attendanceRepository.save(record);

      if (oldData.status !== record.status || oldData.reason !== record.reason) {
        await this.logAttendanceChange(
          userId,
          employeeId,
          "UPDATE",
          record.id,
          oldData,
          { status: record.status, reason: record.reason },
        );
      }

      return record;
    } else {
      if (dto.status === AttendanceStatus.PRESENT && !dto.reason) {
        return { deleted: true };
      }
      const newRecord = this.attendanceRepository.create({
        employeeId,
        date: dto.date,
        status: dto.status,
        reason: dto.reason || null,
        recordedById: userId || null,
      });
      const savedRecord = await this.attendanceRepository.save(newRecord);

      await this.logAttendanceChange(
        userId,
        employeeId,
        "CREATE",
        savedRecord.id,
        null,
        { status: savedRecord.status, reason: savedRecord.reason },
      );

      return savedRecord;
    }
  }
}
