import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Employee } from './entities/employee.entity';
import { AttendanceRecord, AttendanceStatus } from './entities/attendance-record.entity';
import { UpsertAttendanceDto } from './dto/upsert-attendance.dto';
import { AuditLog, AuditAction } from '../audit/entities/audit-log.entity';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(AttendanceRecord)
    private readonly attendanceRepository: Repository<AttendanceRecord>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  async findOne(id: string): Promise<Employee> {
    const employee = await this.employeeRepository.findOne({
      where: { id },
      relations: ['user', 'contracts'],
    });

    if (!employee) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }

    return employee;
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
