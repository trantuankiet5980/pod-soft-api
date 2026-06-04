import { Controller, Get, Param, Query, Post, Body, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { EmployeesService } from './employees.service';
import { Employee } from './entities/employee.entity';
import { UpsertAttendanceDto } from './dto/upsert-attendance.dto';
import { AuthenticatedGuard } from '../auth/guards/authenticated.guard';
import { RequireAdminPermission } from '../../common/decorators/permissions.decorator';
import { AdminModule, SystemAction, SystemFeature } from '../authorization/entities/permission.entity';

@ApiTags('Employees')
@ApiBearerAuth()
@Controller('employees')
@UseGuards(AuthenticatedGuard)
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get('attendance/summary')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.EMPLOYEE_MANAGEMENT)
  async getAllAttendanceSummary(
    @Query('month') month: string,
    @Query('year') year: string,
  ) {
    return this.employeesService.getAllAttendanceSummary(Number(month), Number(year));
  }

  @Get(':id')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.EMPLOYEE_MANAGEMENT)
  findOne(@Param('id') id: string): Promise<Employee> {
    return this.employeesService.findOne(id);
  }

  @Get(':employeeId/attendance')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.EMPLOYEE_MANAGEMENT)
  async getAttendance(
    @Param('employeeId') employeeId: string,
    @Query('month') month: string,
    @Query('year') year: string,
  ) {
    return this.employeesService.getAttendance(employeeId, Number(month), Number(year));
  }

  @Post(':employeeId/attendance')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.EMPLOYEE_MANAGEMENT)
  async upsertAttendance(
    @Param('employeeId') employeeId: string,
    @Body() dto: UpsertAttendanceDto,
    @Req() req: any
  ) {
    return this.employeesService.upsertAttendance(employeeId, dto, req.user?.id);
  }
}
