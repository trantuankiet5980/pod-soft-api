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
  ApiProperty,
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { CashFlowService } from "./cash-flow.service";
import { CreateCashFlowDto } from "./dto/create-cash-flow.dto";
import { UpdateCashFlowDto } from "./dto/update-cash-flow.dto";
import { CashFlowResponseDto } from "./dto/cash-flow-response.dto";
import { CashFlowFilterDto } from "./dto/cash-flow-filter.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { IsString, IsNotEmpty } from "class-validator";

export class UpdateStatusDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  status: string;
}

@ApiTags("cash-flow")
@ApiBearerAuth()
@Controller("cash-flow")
export class CashFlowController {
  constructor(private readonly cashFlowService: CashFlowService) {}

  @Post()
  @ApiOperation({ summary: "Create a new cash flow record" })
  @ApiResponse({ status: 201, type: CashFlowResponseDto })
  async create(
    @Body() createCashFlowDto: CreateCashFlowDto,
  ): Promise<CashFlowResponseDto> {
    const cashFlow = await this.cashFlowService.create(createCashFlowDto);
    return plainToInstance(CashFlowResponseDto, cashFlow);
  }

  @Get()
  @ApiOperation({ summary: "Get all cash flow records with filters" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<CashFlowResponseDto> })
  async findAll(@Query() filterDto: CashFlowFilterDto) {
    const result = await this.cashFlowService.findAll(filterDto);
    return {
      ...result,
      data: result.data.map((cf) => plainToInstance(CashFlowResponseDto, cf)),
    };
  }

  @Get(":id")
  @ApiOperation({ summary: "Get cash flow by ID" })
  @ApiResponse({ status: 200, type: CashFlowResponseDto })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<CashFlowResponseDto> {
    const cashFlow = await this.cashFlowService.findOneOrFail(id);
    return plainToInstance(CashFlowResponseDto, cashFlow);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update a cash flow record" })
  @ApiResponse({ status: 200, type: CashFlowResponseDto })
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateCashFlowDto: UpdateCashFlowDto,
  ): Promise<CashFlowResponseDto> {
    const cashFlow = await this.cashFlowService.update(id, updateCashFlowDto);
    return plainToInstance(CashFlowResponseDto, cashFlow);
  }

  @Patch(":id/status")
  @ApiOperation({ summary: "Update cash flow status" })
  @ApiResponse({ status: 200, type: CashFlowResponseDto })
  async updateStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateStatusDto,
  ): Promise<CashFlowResponseDto> {
    const cashFlow = await this.cashFlowService.updateStatus(id, dto.status);
    return plainToInstance(CashFlowResponseDto, cashFlow);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft delete a cash flow record" })
  @ApiResponse({ status: 204 })
  async remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    await this.cashFlowService.remove(id);
  }
}
