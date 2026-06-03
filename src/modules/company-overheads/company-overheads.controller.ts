import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseInterceptors,
  Req,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Roles } from "../../common/decorators/roles.decorator";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction } from "../authorization/entities/permission.entity";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { CompanyOverheadService } from "./company-overhead.service";
import { CreateCompanyOverheadDto } from "./dto/create-company-overhead.dto";
import { UpdateCompanyOverheadDto } from "./dto/update-company-overhead.dto";
import { CompanyOverhead } from "./entities/company-overhead.entity";
import { AuditLog } from "../../common/decorators/audit-log.decorator";
import { AuditLogInterceptor } from "../../common/interceptors/audit-log.interceptor";

@Controller("company-overheads")
@ApiTags("Company Overheads")
@ApiBearerAuth()
@Roles('Admin', 'Manager')
@UseInterceptors(AuditLogInterceptor)
export class CompanyOverheadsController {
  constructor(
    private readonly companyOverheadService: CompanyOverheadService,
  ) {}

  @Post()
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.CREATE)
  @ApiOperation({
    summary:
      "Create daily company overhead and recalculate P&L overhead allocation",
  })
  @ApiResponse({ status: 201, type: CompanyOverhead })
  @AuditLog("Finance & PnL", "Company Overheads", "Created overhead record")
  async create(@Body() dto: CreateCompanyOverheadDto, @Req() req: any): Promise<CompanyOverhead> {
    const overhead = await this.companyOverheadService.create(dto);
    req['auditLogAction'] = `Created overhead record for ${overhead.overheadDate}`;
    return overhead;
  }

  @Get()
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get company overhead entries" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<CompanyOverhead> })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.companyOverheadService.findAll(paginationDto);
  }

  @Get(":id")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get one company overhead entry" })
  @ApiResponse({ status: 200, type: CompanyOverhead })
  findOne(@Param("id", ParseIntPipe) id: number): Promise<CompanyOverhead> {
    return this.companyOverheadService.findOneOrFail(id);
  }

  @Patch(":id")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.EDIT)
  @ApiOperation({
    summary: "Update company overhead and recalculate affected P&L",
  })
  @ApiResponse({ status: 200, type: CompanyOverhead })
  @AuditLog("Finance & PnL", "Company Overheads", "Updated overhead record")
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateCompanyOverheadDto,
    @Req() req: any,
  ): Promise<CompanyOverhead> {
    const overhead = await this.companyOverheadService.update(id, dto);
    req['auditLogAction'] = `Updated overhead record for ${overhead.overheadDate}`;
    return overhead;
  }

  @Delete(":id")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.DELETE)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: "Delete company overhead and recalculate affected P&L",
  })
  @AuditLog("Finance & PnL", "Company Overheads", "Deleted overhead record")
  async remove(@Param("id", ParseIntPipe) id: number, @Req() req: any): Promise<void> {
    const overhead = await this.companyOverheadService.findOneOrFail(id);
    req['auditLogAction'] = `Deleted overhead record for ${overhead.overheadDate}`;
    await this.companyOverheadService.remove(id);
  }
}
