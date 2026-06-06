import { Injectable, NotFoundException, BadRequestException, Inject, forwardRef, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Employee, EmployeeStatus } from './entities/employee.entity';
import { AttendanceRecord, AttendanceStatus } from './entities/attendance-record.entity';
import { UpsertAttendanceDto } from './dto/upsert-attendance.dto';
import { AuditLog, AuditAction } from '../audit/entities/audit-log.entity';
import { UsersService } from '../users/users.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { UpdateMyProfileDto } from './dto/update-my-profile.dto';
import { EmployeeChangeHistory } from './entities/employee-change-history.entity';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class EmployeesService {
  private readonly logger = new Logger(EmployeesService.name);

  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(AttendanceRecord)
    private readonly attendanceRepository: Repository<AttendanceRecord>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
    @InjectRepository(EmployeeChangeHistory)
    private readonly historyRepository: Repository<EmployeeChangeHistory>,
    @Inject(forwardRef(() => UsersService))
    private readonly usersService: UsersService,
  ) {}

  async findOne(id: string): Promise<Employee> {
    const employee = await this.employeeRepository.findOne({
      where: { id, isDeleted: false },
      relations: ['user', 'contracts', 'department', 'position', 'teamManager'],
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

    // 1. Generate EmployeeCode: POD0001, POD0002...
    const lastEmployee = await this.employeeRepository.findOne({
      where: {},
      order: { employeeCode: 'DESC' },
    });
    
    let nextNum = 1;
    if (lastEmployee && lastEmployee.employeeCode && lastEmployee.employeeCode.startsWith('POD')) {
      const numPart = parseInt(lastEmployee.employeeCode.replace('POD', ''), 10);
      if (!isNaN(numPart)) {
        nextNum = numPart + 1;
      }
    }
    const employeeCode = `POD${String(nextNum).padStart(4, '0')}`;
    
    // 2. Generate nameNoAccent
    const nameNoAccent = createEmployeeDto.fullName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D");
      
    // 3. Create User account automatically with username=employeeCode and password=employeeCode
    let userId = null;
    try {
      const user = await this.usersService.create({
        username: employeeCode,
        passwordHash: employeeCode,
        fullName: createEmployeeDto.fullName,
        email: createEmployeeDto.companyEmail || createEmployeeDto.personalEmail || `${employeeCode.toLowerCase()}@pod.local`,
        citizenId: createEmployeeDto.nationalId || "UNKNOWN",
        position: createEmployeeDto.positionId ? String(createEmployeeDto.positionId) : "UNKNOWN",
      });
      userId = user.id;
    } catch (e) {
      this.logger.error("Failed to auto-create user for employee", e);
    }

    const newEmployee = this.employeeRepository.create({
      ...createEmployeeDto,
      employeeCode,
      nameNoAccent,
      userId,
    });

    const savedEmployee = await this.employeeRepository.save(newEmployee);

    const fieldsToLog = ['fullName', 'gender', 'dateOfBirth', 'phone', 'departmentId', 'positionId', 'startDate', 'status'];
    for (const field of fieldsToLog) {
      if ((savedEmployee as any)[field] !== undefined && (savedEmployee as any)[field] !== null) {
        await this.recordHistory(savedEmployee.id, 'CREATE', field, null, (savedEmployee as any)[field], changedByUserId);
      }
    }

    return savedEmployee;
  }

  private async recordHistory(
    employeeId: string,
    action: string,
    fieldName: string,
    oldValue: any,
    newValue: any,
    changedBy?: number,
  ) {
    const history = this.historyRepository.create({
      employeeId,
      action,
      fieldName,
      oldValue: oldValue ? String(oldValue) : null,
      newValue: newValue ? String(newValue) : null,
      changedBy: changedBy || 1, // Fallback to 1 (admin) to satisfy DB constraint
    });
    await this.historyRepository.save(history);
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
    
    await this.validateUniqueFields(updateEmployeeDto, id);

    if (updateEmployeeDto.fullName && updateEmployeeDto.fullName !== employee.fullName) {
      employee.nameNoAccent = updateEmployeeDto.fullName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D");
    }

    const fieldsToCheck = Object.keys(updateEmployeeDto);
    this.logger.log(`Update payload: ${JSON.stringify(updateEmployeeDto)}`);
    for (const field of fieldsToCheck) {
       const oldValue = (employee as any)[field];
       const newValue = (updateEmployeeDto as any)[field];
       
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

    Object.assign(employee, updateEmployeeDto);
    
    // Sync User's isActive based on Employee status
    if (updateEmployeeDto.status !== undefined && employee.userId) {
      const isStatusActive = 
        updateEmployeeDto.status === EmployeeStatus.ACTIVE || 
        updateEmployeeDto.status === EmployeeStatus.PROBATION;
      
      await this.usersService.update(employee.userId, { isActive: isStatusActive });
    }

    return this.employeeRepository.save(employee);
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
      relations: ['user', 'department', 'position', 'teamManager'],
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

      await this.auditLogRepository.save(this.auditLogRepository.create({
        action: AuditAction.DELETE,
        entity: 'AttendanceRecord',
        entityId: record.id,
        oldData,
        newData: { isDeleted: true },
        userId: userId || null,
        employeeId: employeeId,
      }));

      return { deleted: true };
    }

    if (record) {
      const oldData = { status: record.status, reason: record.reason };
      record.status = dto.status;
      record.reason = dto.reason || null;
      record.recordedById = userId || null; 
      await this.attendanceRepository.save(record);

      if (oldData.status !== record.status || oldData.reason !== record.reason) {
        await this.auditLogRepository.save(this.auditLogRepository.create({
          action: AuditAction.UPDATE,
          entity: 'AttendanceRecord',
          entityId: record.id,
          oldData,
          newData: { status: record.status, reason: record.reason },
          userId: userId || null,
          employeeId: employeeId,
        }));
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

      await this.auditLogRepository.save(this.auditLogRepository.create({
        action: AuditAction.CREATE,
        entity: 'AttendanceRecord',
        entityId: savedRecord.id,
        oldData: null,
        newData: { status: savedRecord.status, reason: savedRecord.reason },
        userId: userId || null,
        employeeId: employeeId,
      }));

      return savedRecord;
    }
  }
}
