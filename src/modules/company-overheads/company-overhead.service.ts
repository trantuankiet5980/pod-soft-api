import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import Decimal from "decimal.js";
import { In, Repository } from "typeorm";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { OrderItem } from "../orders/entities/order-item.entity";
import { Order } from "../orders/entities/order.entity";
import { PnlItem } from "../pnl/entities/pnl-item.entity";
import { PnlService } from "../pnl/pnl.service";
import { CreateCompanyOverheadDto } from "./dto/create-company-overhead.dto";
import { UpdateCompanyOverheadDto } from "./dto/update-company-overhead.dto";
import { CompanyOverhead } from "./entities/company-overhead.entity";

type CompanyOverheadNormalizableDto = Omit<
  Partial<CreateCompanyOverheadDto>,
  "platform" | "note"
> & {
  platform?: string | null;
  note?: string | null;
};

@Injectable()
export class CompanyOverheadService {
  constructor(
    @InjectRepository(CompanyOverhead)
    private readonly overheadRepository: Repository<CompanyOverhead>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(PnlItem)
    private readonly pnlItemRepository: Repository<PnlItem>,
    private readonly pnlService: PnlService,
  ) {}

  async create(dto: CreateCompanyOverheadDto): Promise<CompanyOverhead> {
    const entity = this.overheadRepository.create(this.normalizeDto(dto));
    const saved = await this.overheadRepository.save(entity);
    await this.recalculateDate(saved.overheadDate);
    return saved;
  }

  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponseDto<CompanyOverhead>> {
    const { page = 1, limit = 20, search } = paginationDto;
    const query = this.overheadRepository
      .createQueryBuilder("overhead")
      .where("overhead.deleted_at IS NULL");

    if (search) {
      query.andWhere(
        "(overhead.platform ILIKE :search OR overhead.note ILIKE :search)",
        { search: `%${search}%` },
      );
    }

    const [data, total] = await query
      .orderBy("overhead.overheadDate", "DESC")
      .addOrderBy("overhead.id", "DESC")
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOneOrFail(id: number): Promise<CompanyOverhead> {
    const entity = await this.overheadRepository.findOne({ where: { id } });
    if (!entity)
      throw new NotFoundException(`Company overhead with ID ${id} not found`);
    return entity;
  }

  async update(
    id: number,
    dto: UpdateCompanyOverheadDto,
  ): Promise<CompanyOverhead> {
    const entity = await this.findOneOrFail(id);
    const previousDate = entity.overheadDate;
    Object.assign(entity, this.normalizeDto({ ...entity, ...dto }));
    const saved = await this.overheadRepository.save(entity);

    await this.recalculateDate(previousDate);
    if (previousDate !== saved.overheadDate)
      await this.recalculateDate(saved.overheadDate);
    return saved;
  }

  async remove(id: number): Promise<void> {
    const entity = await this.findOneOrFail(id);
    await this.overheadRepository.softDelete(id);
    await this.recalculateDate(entity.overheadDate);
  }

  async recalculateDate(overheadDate: string): Promise<{
    overheadDate: string;
    companyOverhead: number;
    affectedOrders: number;
    affectedItems: number;
  }> {
    const normalizedDate = this.dateOnly(overheadDate);
    const orders = await this.findOrdersForDate(normalizedDate);
    const orderIds = orders.map((order) => order.id);
    const itemIds = orders.flatMap(
      (order) => order.items?.map((item) => item.id) ?? [],
    );

    if (itemIds.length) {
      await this.pnlItemRepository.update(
        { orderItemId: In(itemIds) },
        { appFee: 0 },
      );
    }
    await this.pnlService.recalculateOrders(orderIds);

    const overheads = await this.overheadRepository.find({
      where: { overheadDate: normalizedDate },
    });
    const overheadByItemId = new Map<number, Decimal>();

    for (const overhead of overheads) {
      const matchingOrders = orders.filter((order) =>
        this.matchesPlatform(order, overhead.platform),
      );
      const items = matchingOrders.flatMap((order) => order.items ?? []);
      const totalRevenue = items.reduce(
        (sum, item) => sum.plus(this.itemRevenue(item)),
        new Decimal(0),
      );
      if (!items.length) continue;

      for (const item of items) {
        const ratio = totalRevenue.gt(0)
          ? this.itemRevenue(item).div(totalRevenue)
          : new Decimal(1).div(items.length);
        const allocated = this.money(overhead.amount).mul(ratio);
        overheadByItemId.set(
          item.id,
          (overheadByItemId.get(item.id) ?? new Decimal(0)).plus(allocated),
        );
      }
    }

    for (const [orderItemId, appFee] of overheadByItemId.entries()) {
      const pnl = await this.pnlItemRepository.findOne({
        where: { orderItemId },
      });
      if (!pnl) continue;

      pnl.appFee = this.toNumber(appFee);
      pnl.profit = this.toNumber(
        this.money(pnl.revenue)
          .plus(this.money(pnl.shippingRevenue))
          .minus(this.money(pnl.discountAllocated))
          .minus(this.money(pnl.refundAllocated))
          .minus(this.money(pnl.productCost))
          .minus(this.money(pnl.shippingCost))
          .minus(this.money(pnl.paymentFee))
          .minus(this.money(pnl.adCost))
          .minus(appFee),
      );
      await this.pnlItemRepository.save(pnl);
    }

    const totalOverhead = overheads.reduce(
      (sum, overhead) => sum.plus(this.money(overhead.amount)),
      new Decimal(0),
    );
    return {
      overheadDate: normalizedDate,
      companyOverhead: this.toNumber(totalOverhead),
      affectedOrders: orders.length,
      affectedItems: overheadByItemId.size,
    };
  }

  private async findOrdersForDate(overheadDate: string): Promise<Order[]> {
    return this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.items", "items")
      .where("order.isDeleted = :isDeleted", { isDeleted: false })
      .andWhere("order.orderDate = :overheadDate", { overheadDate })
      .getMany();
  }

  private normalizeDto<T extends CompanyOverheadNormalizableDto>(
    dto: T,
  ): T & { platform?: string; note?: string } {
    return {
      ...dto,
      overheadDate: dto.overheadDate
        ? this.dateOnly(dto.overheadDate)
        : dto.overheadDate,
      platform: dto.platform?.trim() || undefined,
      currency: dto.currency?.trim() || "USD",
      note: dto.note?.trim() || undefined,
    };
  }

  private matchesPlatform(order: Order, platform?: string | null): boolean {
    const normalized = platform?.trim().toLowerCase();
    if (!normalized || normalized === "all") return true;
    if (normalized === "shopify") return Boolean(order.shopifyOrderId);
    if (normalized === "teeinblue") return Boolean(order.teeinblueOrderId);
    return String(order.platformId ?? "").toLowerCase() === normalized;
  }

  private itemRevenue(item: OrderItem): Decimal {
    return this.money(item.price).mul(item.quantity);
  }

  private money(value: unknown): Decimal {
    if (value === null || value === undefined || value === "")
      return new Decimal(0);
    return new Decimal(String(value));
  }

  private toNumber(value: Decimal): number {
    return Number(value.toDecimalPlaces(2).toString());
  }

  private dateOnly(value: string): string {
    return value.split("T")[0];
  }
}
