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
import { plainToInstance } from "class-transformer";
import { Public } from "../../common/decorators/public.decorator";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { CreateOrderDto } from "./dto/create-order.dto";
import { OrderFilterDto } from "./dto/order-filter.dto";
import {
  OrderFinanceResponseDto,
  OrderResponseDto,
} from "./dto/order-response.dto";
import { UpdateOrderDto } from "./dto/update-order.dto";
import { OrdersService } from "./orders.service";

@ApiTags("orders") // Swagger group for order APIs.
@ApiBearerAuth() // Swagger bearer auth for protected order endpoints.
@Controller("orders")
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({ summary: "Create a new order" })
  @ApiResponse({ status: 201, type: OrderResponseDto })
  async create(
    @Body() createOrderDto: CreateOrderDto,
  ): Promise<OrderResponseDto> {
    const order = await this.ordersService.create(createOrderDto);
    return plainToInstance(OrderResponseDto, order);
  }

  @Get()
  @Public()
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
  @Public()
  @ApiOperation({ summary: "Get order by ID" })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<OrderResponseDto> {
    const order = await this.ordersService.findOneOrFail(id);
    return plainToInstance(OrderResponseDto, order);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update an order" })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateOrderDto: UpdateOrderDto,
  ): Promise<OrderResponseDto> {
    const order = await this.ordersService.update(id, updateOrderDto);
    return plainToInstance(OrderResponseDto, order);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft delete an order" })
  @ApiResponse({ status: 204 })
  async remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    await this.ordersService.remove(id);
  }

  @Get(":id/finances")
  @ApiOperation({ summary: "Get order finances" })
  @ApiResponse({ status: 200, type: OrderFinanceResponseDto })
  async getFinances(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<OrderFinanceResponseDto> {
    const finance = await this.ordersService.getFinances(id);
    return plainToInstance(OrderFinanceResponseDto, finance);
  }
}
