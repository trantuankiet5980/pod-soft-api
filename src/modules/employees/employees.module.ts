import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmployeesService } from './employees.service';
import { EmployeesController } from './employees.controller';
import { Employee } from './entities/employee.entity';
import { AttendanceRecord } from './entities/attendance-record.entity';
import { AuditLog } from '../audit/entities/audit-log.entity';
import { UsersModule } from '../users/users.module';

import { EmployeeChangeHistory } from './entities/employee-change-history.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Employee, AttendanceRecord, AuditLog, EmployeeChangeHistory]),
    forwardRef(() => UsersModule),
  ],
  controllers: [EmployeesController],
  providers: [EmployeesService],
  exports: [EmployeesService],
})
export class EmployeesModule {}
