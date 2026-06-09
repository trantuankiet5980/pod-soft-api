import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, Query, Req } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiCookieAuth } from "@nestjs/swagger";
import { DepartmentsService } from "./departments.service";
import { Roles } from "../../common/decorators/roles.decorator";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AuthenticatedOnly } from "../../common/decorators/authenticated-only.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../authorization/entities/permission.entity";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { CreateDepartmentDto } from "./dto/create-department.dto";
import { UpdateDepartmentDto } from "./dto/update-department.dto";

@Controller('departments')
@ApiTags('Departments')
@ApiCookieAuth()
@ApiBearerAuth()
export class DepartmentsController {
  constructor(private readonly departmentsService: DepartmentsService) {}

  @Get()
  @Roles('Admin', 'Manager', 'Employee')
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Get all departments" })
  async findAll(@Query() query: PaginationDto, @Req() req: any) {
    return this.departmentsService.findAll(query, req.user);
  }

  @Get(":id/employees")
  @Roles('Admin', 'Manager', 'Employee')
  @AuthenticatedOnly()
  @ApiOperation({ summary: "Get employees in a department" })
  async findEmployees(@Param("id", ParseIntPipe) id: number) {
    return this.departmentsService.findEmployeesByDepartment(id);
  }

  @Post()
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({ summary: 'Create a department' })
  create(@Body() createDepartmentDto: CreateDepartmentDto) {
    return this.departmentsService.create(createDepartmentDto);
  }

  @Get(':id')
  @Roles('Admin', 'Manager', 'Employee')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Get a department by id' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.departmentsService.findOne(id);
  }

  @Patch(':id')
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({ summary: 'Update a department' })
  update(@Param('id', ParseIntPipe) id: number, @Body() updateDepartmentDto: UpdateDepartmentDto) {
    return this.departmentsService.update(id, updateDepartmentDto);
  }

  @Delete(':id')
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({ summary: 'Delete a department' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.departmentsService.remove(id);
  }
}
