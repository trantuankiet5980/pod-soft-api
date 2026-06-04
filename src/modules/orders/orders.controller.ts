import { Roles } from "../../common/decorators/roles.decorator";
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
import { plainToInstance } from "class-transformer";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { AdminModule, SystemAction } from "../authorization/entities/permission.entity";
import { CreateOrderDto } from "./dto/create-order.dto";
import { OrderFilterDto } from "./dto/order-filter.dto";
import {
  OrderFinanceResponseDto,
  OrderResponseDto,
} from "./dto/order-response.dto";
import { UpdateOrderDto } from "./dto/update-order.dto";
import { OrdersService } from "./orders.service";
import { AuditLog } from "../../common/decorators/audit-log.decorator";
import { AuditLogInterceptor } from "../../common/interceptors/audit-log.interceptor";

@Roles('Admin', 'Manager', 'Employee')
@Controller("orders")
@ApiTags("Orders")
@ApiBearerAuth()
@Roles('Admin', 'Manager', 'Employee')
@UseInterceptors(AuditLogInterceptor)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @RequireAdminPermission(AdminModule.ORDER_MANAGEMENT, SystemAction.CREATE)
  @ApiOperation({ summary: "Create a new order" })
  @ApiResponse({ status: 201, type: OrderResponseDto })
  @AuditLog("Orders & Sync", "Orders", "Created order")
  async create(
    @Body() createOrderDto: CreateOrderDto,
    @Req() req: any,
  ): Promise<OrderResponseDto> {
    const order = await this.ordersService.create(createOrderDto);
    req['auditLogAction'] = `Created order ${order.orderName || order.orderCode || order.id}`;
    return plainToInstance(OrderResponseDto, order);
  }

  @Get()
  @RequireAdminPermission(AdminModule.ORDER_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get all orders with filters" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<OrderResponseDto> })
  async findAll(@Query() filterDto: OrderFilterDto) {
    const result = await this.ordersService.findAll(filterDto);
    return {
      ...result,
      data: result.data.map((order) =>
        plainToInstance(OrderResponseDto, order),
      ),
    };
  }

  @Get(":id")
  @RequireAdminPermission(AdminModule.ORDER_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get order by ID" })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<OrderResponseDto> {
    const order = await this.ordersService.findOneOrFail(id);
    return plainToInstance(OrderResponseDto, order);
  }

  @Patch(":id")
  @RequireAdminPermission(AdminModule.ORDER_MANAGEMENT, SystemAction.EDIT)
  @ApiOperation({ summary: "Update an order" })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  @AuditLog("Orders & Sync", "Orders", "Updated order")
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateOrderDto: UpdateOrderDto,
    @Req() req: any,
  ): Promise<OrderResponseDto> {
    const order = await this.ordersService.update(id, updateOrderDto);
    req['auditLogAction'] = `Updated order ${order.orderName || order.orderCode || order.id}`;
    return plainToInstance(OrderResponseDto, order);
  }

  @Delete(":id")
  @RequireAdminPermission(AdminModule.ORDER_MANAGEMENT, SystemAction.DELETE)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft delete an order" })
  @ApiResponse({ status: 204 })
  @AuditLog("Orders & Sync", "Orders", "Deleted order")
  async remove(@Param("id", ParseIntPipe) id: number, @Req() req: any): Promise<void> {
    const order = await this.ordersService.findOneOrFail(id);
    req['auditLogAction'] = `Deleted order ${order.orderName || order.orderCode || order.id}`;
    await this.ordersService.remove(id);
  }

  @Get(":id/finances")
  @RequireAdminPermission(AdminModule.ORDER_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get order finances" })
  @ApiResponse({ status: 200, type: OrderFinanceResponseDto })
  async getFinances(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<OrderFinanceResponseDto> {
    const finance = await this.ordersService.getFinances(id);
    return plainToInstance(OrderFinanceResponseDto, finance);
  }
}
