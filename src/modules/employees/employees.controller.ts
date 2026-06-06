import { Controller, Get, Param, Query, Post, Body, Patch, Delete, ParseUUIDPipe, UseGuards, Req, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { EmployeesService } from './employees.service';
import { Employee } from './entities/employee.entity';
import { UpsertAttendanceDto } from './dto/upsert-attendance.dto';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { UpdateMyProfileDto } from './dto/update-my-profile.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { AuthenticatedGuard } from '../auth/guards/authenticated.guard';
import { RequireAdminPermission } from '../../common/decorators/permissions.decorator';
import { AuthenticatedOnly } from '../../common/decorators/authenticated-only.decorator';
import { AdminModule, SystemAction, SystemFeature } from '../authorization/entities/permission.entity';

@ApiTags('Employees')
@ApiBearerAuth()
@Controller('employees')
@UseGuards(AuthenticatedGuard)
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({ summary: 'Get all employees with pagination and filters' })
  findAll(@Query() query: PaginationDto & { departmentId?: number, status?: string }) {
    return this.employeesService.findAll(query);
  }

  @Post()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({ summary: 'Create a new employee' })
  create(@Body() createEmployeeDto: CreateEmployeeDto, @Req() req: any) {
    return this.employeesService.create(createEmployeeDto, req.user?.id);
  }

  @Get('me')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Get current user employee profile' })
  findMe(@Req() req: any) {
    return this.employeesService.findByUserId(req.user.id);
  }

  @Patch('me')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Update current user employee profile' })
  updateMe(@Req() req: any, @Body() updateMyProfileDto: UpdateMyProfileDto) {
    return this.employeesService.updateMyProfile(req.user.id, updateMyProfileDto);
  }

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
  @ApiOperation({ summary: 'Get employee by id' })
  findOne(@Param('id') id: string): Promise<Employee> {
    return this.employeesService.findOne(id);
  }

  @Get(':employeeId/history')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({ summary: 'Get employee change history' })
  getHistory(
    @Param('employeeId') employeeId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const pageNumber = page ? parseInt(page, 10) : 1;
    const limitNumber = limit ? parseInt(limit, 10) : 10;
    return this.employeesService.getHistory(employeeId, pageNumber, limitNumber);
  }

  @Patch(':id')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({ summary: 'Update employee by id' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() updateEmployeeDto: UpdateEmployeeDto, @Req() req: any) {
    return this.employeesService.update(id, updateEmployeeDto, req.user?.id);
  }

  @Delete(':id')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({ summary: 'Delete employee by id' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.employeesService.softDelete(id);
  }

  @Post(':id/reset-password')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({ summary: 'Reset employee password' })
  resetPassword(
    @Param('id', ParseUUIDPipe) id: string, 
    @Body('newPassword') newPassword: string,
    @Req() req: any
  ) {
    if (!newPassword) {
       throw new BadRequestException('New password is required');
    }
    return this.employeesService.resetPassword(id, req.user?.id, newPassword);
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
