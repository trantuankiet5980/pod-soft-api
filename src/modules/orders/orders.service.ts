import {
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Order } from "./entities/order.entity";
import { OrderFinance } from "./entities/order-finance.entity";
import { CreateOrderDto } from "./dto/create-order.dto";
import { UpdateOrderDto } from "./dto/update-order.dto";
import { OrderFilterDto } from "./dto/order-filter.dto";

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderFinance)
    private readonly financeRepository: Repository<OrderFinance>,
  ) {}

  async create(createOrderDto: CreateOrderDto): Promise<Order> {
    const existing = await this.orderRepository.findOne({
      where: {
        platformId: createOrderDto.platformId,
        orderCode: createOrderDto.orderCode,
      },
    });
    if (existing) {
      throw new ConflictException(
        "Order code already exists for this platform",
      );
    }
    const order = this.orderRepository.create(createOrderDto);
    return this.orderRepository.save(order);
  }

  async findAll(filterDto: OrderFilterDto) {
    const {
      page = 1,
      limit = 20,
      search,
      platformId,
      status,
      startDate,
      endDate,
    } = filterDto;

    const query = this.orderRepository
      .createQueryBuilder("order")
      .where("order.isDeleted = :isDeleted", { isDeleted: false });

    if (search) {
      query.andWhere(
        "order.orderCode ILIKE :search OR order.customerName ILIKE :search",
        { search: `%${search}%` },
      );
    }
    if (platformId)
      query.andWhere("order.platformId = :platformId", { platformId });
    if (status) query.andWhere("order.status = :status", { status });
    if (startDate)
      query.andWhere("order.orderDate >= :startDate", { startDate });
    if (endDate) query.andWhere("order.orderDate <= :endDate", { endDate });

    const [orders, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy("order.orderDate", "DESC")
      .getManyAndCount();

    return {
      data: orders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOneOrFail(id: number): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id, isDeleted: false },
    });
    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }
    return order;
  }

  async update(id: number, updateOrderDto: UpdateOrderDto): Promise<Order> {
    const order = await this.findOneOrFail(id);
    Object.assign(order, updateOrderDto);
    return this.orderRepository.save(order);
  }

  async remove(id: number): Promise<void> {
    const order = await this.findOneOrFail(id);
    order.isDeleted = true;
    order.deletedAt = new Date();
    await this.orderRepository.save(order);
  }

  async getFinances(orderId: number): Promise<OrderFinance> {
    await this.findOneOrFail(orderId);
    let finance = await this.financeRepository.findOne({ where: { orderId } });
    if (!finance) {
      // Create empty finance record if it doesn't exist
      finance = this.financeRepository.create({ orderId });
      await this.financeRepository.save(finance);
    }
    return finance;
  }
}
