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
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { CashFlowService } from "./cash-flow.service";
import { CreateCashFlowTransactionDto } from "./dto/request/create-cash-flow-transaction.dto";
import { UpdateCashFlowTransactionDto } from "./dto/request/update-cash-flow-transaction.dto";
import { CashFlowFilterDto } from "./dto/request/cash-flow-filter.dto";
import { UpdateStatusDto } from "./dto/request/update-status.dto";
import { CashFlowTransactionResponseDto } from "./dto/response/cash-flow-transaction.response.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";

@ApiTags("cash-flow-transactions")
@ApiBearerAuth()
@Controller("cash-flow/transactions")
export class CashFlowTransactionsController {
  constructor(private readonly cashFlowService: CashFlowService) {}

  @Post()
  @ApiOperation({ summary: "Create a new cash flow record" })
  @ApiResponse({ status: 201, type: CashFlowTransactionResponseDto })
  async create(
    @Body() createCashFlowDto: CreateCashFlowTransactionDto,
  ): Promise<CashFlowTransactionResponseDto> {
    const cashFlow = await this.cashFlowService.create(createCashFlowDto);
    return plainToInstance(CashFlowTransactionResponseDto, cashFlow);
  }

  @Get()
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
  @ApiOperation({ summary: "Get cash flow by ID" })
  @ApiResponse({ status: 200, type: CashFlowTransactionResponseDto })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<CashFlowTransactionResponseDto> {
    const cashFlow = await this.cashFlowService.findOneOrFail(id);
    return plainToInstance(CashFlowTransactionResponseDto, cashFlow);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update a cash flow record" })
  @ApiResponse({ status: 200, type: CashFlowTransactionResponseDto })
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateCashFlowDto: UpdateCashFlowTransactionDto,
  ): Promise<CashFlowTransactionResponseDto> {
    const cashFlow = await this.cashFlowService.update(id, updateCashFlowDto);
    return plainToInstance(CashFlowTransactionResponseDto, cashFlow);
  }

  @Patch(":id/status")
  @ApiOperation({ summary: "Update cash flow status" })
  @ApiResponse({ status: 200, type: CashFlowTransactionResponseDto })
  async updateStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateStatusDto,
  ): Promise<CashFlowTransactionResponseDto> {
    const cashFlow = await this.cashFlowService.updateStatus(id, dto.status);
    return plainToInstance(CashFlowTransactionResponseDto, cashFlow);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft delete a cash flow record" })
  @ApiResponse({ status: 204 })
  async remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    await this.cashFlowService.remove(id);
  }
}
