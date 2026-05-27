import { Controller, Get, Param, ParseIntPipe } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiCookieAuth } from "@nestjs/swagger";
import { DepartmentsService } from "./departments.service";
import { Roles } from "../../common/decorators/roles.decorator";
import { UserRole } from "./entities/user.entity";

@ApiTags("Departments")
@ApiCookieAuth()
@ApiBearerAuth()
@Controller("departments")
export class DepartmentsController {
  constructor(private readonly departmentsService: DepartmentsService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE)
  @ApiOperation({ summary: "Get all departments" })
  async findAll() {
    return this.departmentsService.findAll();
  }

  @Get(":id/employees")
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE)
  @ApiOperation({ summary: "Get employees in a department" })
  async findEmployees(@Param("id", ParseIntPipe) id: number) {
    return this.departmentsService.findEmployeesByDepartment(id);
  }
}
