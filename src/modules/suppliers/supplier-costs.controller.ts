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
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction } from "../authorization/entities/permission.entity";
import { CreateSupplierSkuCostDto } from "./dto/create-supplier-sku-cost.dto";
import { UpdateSupplierSkuCostDto } from "./dto/update-supplier-sku-cost.dto";
import { SupplierSkuCost } from "./entities/supplier-sku-cost.entity";
import { SupplierCostService } from "./supplier-cost.service";

@ApiTags("supplier-sku-costs")
@ApiBearerAuth()
@Controller("supplier-sku-costs")
@Roles('Admin', 'Manager')
export class SupplierCostsController {
  constructor(private readonly supplierCostService: SupplierCostService) {}

  @Post()
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.CREATE)
  @ApiOperation({ summary: "Create a supplier SKU cost" })
  @ApiResponse({ status: 201, type: SupplierSkuCost })
  create(@Body() dto: CreateSupplierSkuCostDto): Promise<SupplierSkuCost> {
    return this.supplierCostService.create(dto);
  }

  @Get()
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get supplier SKU costs" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<SupplierSkuCost> })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.supplierCostService.findAll(paginationDto);
  }

  @Get(":id")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get one supplier SKU cost" })
  @ApiResponse({ status: 200, type: SupplierSkuCost })
  findOne(@Param("id", ParseIntPipe) id: number): Promise<SupplierSkuCost> {
    return this.supplierCostService.findOneOrFail(id);
  }

  @Patch(":id")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.EDIT)
  @ApiOperation({ summary: "Update supplier SKU cost" })
  @ApiResponse({ status: 200, type: SupplierSkuCost })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateSupplierSkuCostDto,
  ): Promise<SupplierSkuCost> {
    return this.supplierCostService.update(id, dto);
  }

  @Delete(":id")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.DELETE)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete supplier SKU cost" })
  remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.supplierCostService.remove(id);
  }
}
