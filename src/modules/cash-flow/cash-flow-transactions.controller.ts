import { Roles } from "../../common/decorators/roles.decorator";
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
  UseInterceptors,
  Req,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction } from "../authorization/entities/permission.entity";
import { CashFlowService } from "./cash-flow.service";
import { CreateCashFlowTransactionDto } from "./dto/request/create-cash-flow-transaction.dto";
import { UpdateCashFlowTransactionDto } from "./dto/request/update-cash-flow-transaction.dto";
import { CashFlowFilterDto } from "./dto/request/cash-flow-filter.dto";
import { UpdateStatusDto } from "./dto/request/update-status.dto";
import { CashFlowTransactionResponseDto } from "./dto/response/cash-flow-transaction.response.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { AuditLog } from "../../common/decorators/audit-log.decorator";
import { AuditLogInterceptor } from "../../common/interceptors/audit-log.interceptor";

@Roles('Admin', 'Manager', 'Employee')
@Controller("cash-flow/transactions")
@ApiTags("Cash Flow Transactions")
@ApiBearerAuth()
@Roles('Admin', 'Manager', 'Employee')
@UseInterceptors(AuditLogInterceptor)
export class CashFlowTransactionsController {
  constructor(private readonly cashFlowService: CashFlowService) {}

  @Post()
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.CREATE)
  @ApiOperation({ summary: "Create a new cash flow record" })
  @ApiResponse({ status: 201, type: CashFlowTransactionResponseDto })
  @AuditLog("Finance & PnL", "Cash Flow Transactions", "Created cash flow transaction")
  async create(
    @Body() createCashFlowDto: CreateCashFlowTransactionDto,
    @Req() req: any,
  ): Promise<CashFlowTransactionResponseDto> {
    const cashFlow = await this.cashFlowService.create(createCashFlowDto);
    req['auditLogAction'] = `Created cash flow transaction ${cashFlow.txnCode || cashFlow.id}`;
    return plainToInstance(CashFlowTransactionResponseDto, cashFlow);
  }

  @Get()
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.VIEW)
  @ApiOperation({ summary: "Get all cash flow records with filters" })
  @ApiResponse({
    status: 200,
    type: PaginatedResponseDto<CashFlowTransactionResponseDto>,
  })
  async findAll(@Query() filterDto: CashFlowFilterDto) {
    const result = await this.cashFlowService.findAll(filterDto);
    return {
      ...result,
      data: result.data.map((cf) =>
        plainToInstance(CashFlowTransactionResponseDto, cf),
      ),
    };
  }

  @Get(":id")
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.VIEW)
  @ApiOperation({ summary: "Get cash flow by ID" })
  @ApiResponse({ status: 200, type: CashFlowTransactionResponseDto })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<CashFlowTransactionResponseDto> {
    const cashFlow = await this.cashFlowService.findOneOrFail(id);
    return plainToInstance(CashFlowTransactionResponseDto, cashFlow);
  }

  @Patch(":id")
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.EDIT)
  @ApiOperation({ summary: "Update a cash flow record" })
  @ApiResponse({ status: 200, type: CashFlowTransactionResponseDto })
  @AuditLog("Finance & PnL", "Cash Flow Transactions", "Updated cash flow transaction")
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateCashFlowDto: UpdateCashFlowTransactionDto,
    @Req() req: any,
  ): Promise<CashFlowTransactionResponseDto> {
    const cashFlow = await this.cashFlowService.update(id, updateCashFlowDto);
    req['auditLogAction'] = `Updated cash flow transaction ${cashFlow.txnCode || cashFlow.id}`;
    return plainToInstance(CashFlowTransactionResponseDto, cashFlow);
  }

  @Patch(":id/status")
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.EDIT)
  @ApiOperation({ summary: "Update cash flow status" })
  @ApiResponse({ status: 200, type: CashFlowTransactionResponseDto })
  @AuditLog("Finance & PnL", "Cash Flow Transactions", "Updated cash flow transaction status")
  async updateStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateStatusDto,
    @Req() req: any,
  ): Promise<CashFlowTransactionResponseDto> {
    const cashFlow = await this.cashFlowService.updateStatus(id, dto.status);
    req['auditLogAction'] = `Updated status for cash flow transaction ${cashFlow.txnCode || cashFlow.id}`;
    return plainToInstance(CashFlowTransactionResponseDto, cashFlow);
  }

  @Delete(":id")
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.DELETE)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft delete a cash flow record" })
  @ApiResponse({ status: 204 })
  @AuditLog("Finance & PnL", "Cash Flow Transactions", "Deleted cash flow transaction")
  async remove(@Param("id", ParseIntPipe) id: number, @Req() req: any): Promise<void> {
    const cashFlow = await this.cashFlowService.findOneOrFail(id);
    req['auditLogAction'] = `Deleted cash flow transaction ${cashFlow.txnCode || cashFlow.id}`;
    await this.cashFlowService.remove(id);
  }
}
