import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import Decimal from "decimal.js";
import { In, Repository } from "typeorm";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { OrderItem } from "../orders/entities/order-item.entity";
import { Order } from "../orders/entities/order.entity";
import { PnlItem } from "../pnl/entities/pnl-item.entity";
import { PnlService } from "../pnl/pnl.service";
import { CreateAdSpendDto } from "./dto/create-ad-spend.dto";
import { UpdateAdSpendDto } from "./dto/update-ad-spend.dto";
import { AdSpend } from "./entities/ad-spend.entity";

type AdSpendNormalizableDto = Omit<
  Partial<CreateAdSpendDto>,
  "platform" | "store" | "campaignId" | "note"
> & {
  platform?: string | null;
  store?: string | null;
  campaignId?: string | null;
  note?: string | null;
};

@Injectable()
export class AdSpendService {
  constructor(
    @InjectRepository(AdSpend)
    private readonly adSpendRepository: Repository<AdSpend>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(PnlItem)
    private readonly pnlItemRepository: Repository<PnlItem>,
    private readonly pnlService: PnlService,
  ) {}

  async create(dto: CreateAdSpendDto): Promise<AdSpend> {
    const entity = this.adSpendRepository.create(this.normalizeDto(dto));
    const saved = await this.adSpendRepository.save(entity);
    await this.recalculateDate(saved.spendDate);
    return saved;
  }

  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponseDto<AdSpend>> {
    const { page = 1, limit = 20, search } = paginationDto;
    const query = this.adSpendRepository
      .createQueryBuilder("spend")
      .where("spend.deleted_at IS NULL");

    if (search) {
      query.andWhere(
        "(spend.channel ILIKE :search OR spend.platform ILIKE :search OR spend.store ILIKE :search OR spend.campaign_id ILIKE :search)",
        { search: `%${search}%` },
      );
    }

    const [data, total] = await query
      .orderBy("spend.spendDate", "DESC")
      .addOrderBy("spend.id", "DESC")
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

  async findOneOrFail(id: number): Promise<AdSpend> {
    const entity = await this.adSpendRepository.findOne({ where: { id } });
    if (!entity)
      throw new NotFoundException(`Ad spend with ID ${id} not found`);
    return entity;
  }

  async update(id: number, dto: UpdateAdSpendDto): Promise<AdSpend> {
    const entity = await this.findOneOrFail(id);
    const previousDate = entity.spendDate;
    Object.assign(entity, this.normalizeDto({ ...entity, ...dto }));
    const saved = await this.adSpendRepository.save(entity);

    await this.recalculateDate(previousDate);
    if (previousDate !== saved.spendDate)
      await this.recalculateDate(saved.spendDate);
    return saved;
  }

  async remove(id: number): Promise<void> {
    const entity = await this.findOneOrFail(id);
    await this.adSpendRepository.softDelete(id);
    await this.recalculateDate(entity.spendDate);
  }

  async recalculateDate(spendDate: string): Promise<{
    spendDate: string;
    adSpend: number;
    affectedOrders: number;
    affectedItems: number;
  }> {
    const normalizedDate = this.dateOnly(spendDate);
    const orders = await this.findOrdersForDate(normalizedDate);
    const orderIds = orders.map((order) => order.id);
    const itemIds = orders.flatMap(
      (order) => order.items?.map((item) => item.id) ?? [],
    );

    if (itemIds.length) {
      await this.pnlItemRepository.update(
        { orderItemId: In(itemIds) },
        { adCost: 0 },
      );
    }
    await this.pnlService.recalculateOrders(orderIds);

    const spends = await this.adSpendRepository.find({
      where: { spendDate: normalizedDate },
    });
    const adCostByItemId = new Map<number, Decimal>();

    for (const spend of spends) {
      const matchingOrders = orders.filter((order) =>
        this.matchesPlatform(order, spend.platform),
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
        const allocated = this.money(spend.amount).mul(ratio);
        adCostByItemId.set(
          item.id,
          (adCostByItemId.get(item.id) ?? new Decimal(0)).plus(allocated),
        );
      }
    }

    for (const [orderItemId, adCost] of adCostByItemId.entries()) {
      const pnl = await this.pnlItemRepository.findOne({
        where: { orderItemId },
      });
      if (!pnl) continue;

      pnl.adCost = this.toNumber(adCost);
      pnl.profit = this.toNumber(
        this.money(pnl.revenue)
          .plus(this.money(pnl.shippingRevenue))
          .minus(this.money(pnl.discountAllocated))
          .minus(this.money(pnl.refundAllocated))
          .minus(this.money(pnl.productCost))
          .minus(this.money(pnl.shippingCost))
          .minus(this.money(pnl.paymentFee))
          .minus(adCost)
          .minus(this.money(pnl.appFee)),
      );
      await this.pnlItemRepository.save(pnl);
    }

    const totalAdSpend = spends.reduce(
      (sum, spend) => sum.plus(this.money(spend.amount)),
      new Decimal(0),
    );
    return {
      spendDate: normalizedDate,
      adSpend: this.toNumber(totalAdSpend),
      affectedOrders: orders.length,
      affectedItems: adCostByItemId.size,
    };
  }

  private async findOrdersForDate(spendDate: string): Promise<Order[]> {
    return this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.items", "items")
      .where("order.isDeleted = :isDeleted", { isDeleted: false })
      .andWhere("order.orderDate = :spendDate", { spendDate })
      .getMany();
  }

  private normalizeDto<T extends AdSpendNormalizableDto>(
    dto: T,
  ): T & {
    platform?: string;
    store?: string;
    campaignId?: string;
    note?: string;
  } {
    return {
      ...dto,
      spendDate: dto.spendDate ? this.dateOnly(dto.spendDate) : dto.spendDate,
      channel: dto.channel?.trim(),
      platform: dto.platform?.trim() || undefined,
      store: dto.store?.trim() || undefined,
      campaignId: dto.campaignId?.trim() || undefined,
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
