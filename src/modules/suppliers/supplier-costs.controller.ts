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
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { Roles } from "../../common/decorators/roles.decorator";
import { CreateSupplierSkuCostDto } from "./dto/create-supplier-sku-cost.dto";
import { UpdateSupplierSkuCostDto } from "./dto/update-supplier-sku-cost.dto";
import { SupplierSkuCost } from "./entities/supplier-sku-cost.entity";
import { SupplierCostService } from "./supplier-cost.service";

@ApiTags("supplier-sku-costs")
@ApiBearerAuth()
@Roles('Admin', 'Manager')
@Controller("supplier-sku-costs")
export class SupplierCostsController {
  constructor(private readonly supplierCostService: SupplierCostService) {}

  @Post()
  @ApiOperation({ summary: "Create a supplier SKU cost" })
  @ApiResponse({ status: 201, type: SupplierSkuCost })
  create(@Body() dto: CreateSupplierSkuCostDto): Promise<SupplierSkuCost> {
    return this.supplierCostService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Get supplier SKU costs" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<SupplierSkuCost> })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.supplierCostService.findAll(paginationDto);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get one supplier SKU cost" })
  @ApiResponse({ status: 200, type: SupplierSkuCost })
  findOne(@Param("id", ParseIntPipe) id: number): Promise<SupplierSkuCost> {
    return this.supplierCostService.findOneOrFail(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update supplier SKU cost" })
  @ApiResponse({ status: 200, type: SupplierSkuCost })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateSupplierSkuCostDto,
  ): Promise<SupplierSkuCost> {
    return this.supplierCostService.update(id, dto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete supplier SKU cost" })
  remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.supplierCostService.remove(id);
  }
}
