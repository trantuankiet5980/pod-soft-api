import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import {
  NormalizedOrder,
  NormalizedOrderItem,
} from "../integrations/common/platform-adapter.interface";
import { CreateOrderDto } from "./dto/create-order.dto";
import { OrderFilterDto } from "./dto/order-filter.dto";
import { UpdateOrderDto } from "./dto/update-order.dto";
import { OrderFinance } from "./entities/order-finance.entity";
import { OrderItem } from "./entities/order-item.entity";
import { Order } from "./entities/order.entity";
import { Platform } from "../platforms/entities/platform.entity";
import { PnlItem } from "../pnl/entities/pnl-item.entity";
import { SupplierSkuCost } from "../suppliers/entities/supplier-sku-cost.entity";

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderFinance)
    private readonly financeRepository: Repository<OrderFinance>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    @InjectRepository(Platform)
    private readonly platformRepository: Repository<Platform>,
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
    const platformCode = await this.resolvePlatformCode(
      createOrderDto.platformId,
    );
    const order = this.orderRepository.create({
      ...createOrderDto,
      platformCode,
    });
    const savedOrder = await this.orderRepository.save(order);
    return this.findOneOrFail(savedOrder.id);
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
      .leftJoinAndSelect("order.platform", "platform")
      .leftJoinAndSelect("order.items", "items")
      .where("order.isDeleted = :isDeleted", { isDeleted: false });

    if (search) {
      query.andWhere(
        `(
          order.orderCode ILIKE :search
          OR order.orderName ILIKE :search
          OR order.platformOrderId ILIKE :search
          OR order.shopifyOrderId ILIKE :search
          OR order.teeinblueOrderId ILIKE :search
          OR order.customerName ILIKE :search
          OR items.title ILIKE :search
          OR items.platformSku ILIKE :search
          OR items.shopifySku ILIKE :search
          OR items.teeinblueSku ILIKE :search
          OR items.supplierSku ILIKE :search
        )`,
        { search: `%${search}%` },
      );
    }
    if (platformId) {
      query.andWhere("order.platformId = :platformId", { platformId });
    }
    if (status) query.andWhere("order.status = :status", { status });
    if (startDate) {
      query.andWhere("order.orderDate >= :startDate", { startDate });
    }
    if (endDate) query.andWhere("order.orderDate <= :endDate", { endDate });

    const [orders, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy("order.orderDate", "DESC")
      .getManyAndCount();

    await this.attachSupplierCosts(orders);
    await this.attachPnlItemCosts(orders);

    return {
      data: orders.map((order) => this.attachRefundStatus(order)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOneOrFail(id: number): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id, isDeleted: false },
      relations: ["platform", "items"],
    });
    if (!order) {
      throw new NotFoundException(`Order #${id} not found`);
    }

    await this.attachSupplierCosts([order]);
    await this.attachPnlItemCosts([order]);

    return this.attachRefundStatus(order);
  }

  async update(id: number, updateOrderDto: UpdateOrderDto): Promise<Order> {
    const order = await this.findOneOrFail(id);
    const platformCode =
      updateOrderDto.platformId === undefined
        ? order.platformCode
        : await this.resolvePlatformCode(updateOrderDto.platformId);
    Object.assign(order, updateOrderDto, { platformCode });
    await this.orderRepository.save(order);
    return this.findOneOrFail(id);
  }

  async remove(id: number): Promise<void> {
    const order = await this.findOneOrFail(id);
    order.isDeleted = true;
    order.deletedAt = new Date();
    await this.orderRepository.save(order);
  }

  async findByShopifyOrderId(shopifyOrderId: string): Promise<Order | null> {
    return this.orderRepository.findOne({
      where: { shopifyOrderId, isDeleted: false },
      relations: ["items"],
    });
  }

  async findByTeeinblueOrderId(
    teeinblueOrderId: string,
  ): Promise<Order | null> {
    return this.orderRepository.findOne({
      where: { teeinblueOrderId, isDeleted: false },
      relations: ["items"],
    });
  }

  async upsertShopifyOrder(normalizedOrder: NormalizedOrder): Promise<Order> {
    if (!normalizedOrder.shopifyOrderId) {
      throw new ConflictException("Shopify order id is required");
    }

    const platformId = await this.findOrCreatePlatformId(
      normalizedOrder.platformName,
    );
    let order = await this.findByShopifyOrderId(normalizedOrder.shopifyOrderId);
    if (!order) {
      order = this.orderRepository.create({
        platformId,
        platformCode: normalizedOrder.platformCode,
        platformOrderId: normalizedOrder.platformOrderId,
        platformOrderName: normalizedOrder.platformOrderName,
        shopifyOrderId: normalizedOrder.shopifyOrderId,
        orderCode: normalizedOrder.orderName,
        orderDate: normalizedOrder.createdAt,
      });
    }

    Object.assign(order, {
      platformId,
      platformCode: normalizedOrder.platformCode,
      platformOrderId: normalizedOrder.platformOrderId,
      platformOrderName: normalizedOrder.platformOrderName,
      orderCode: normalizedOrder.orderName,
      orderName: normalizedOrder.orderName,
      customerName: normalizedOrder.customerName ?? order.customerName,
      shippingAddress: normalizedOrder.shippingAddress ?? order.shippingAddress,
      financialStatus: normalizedOrder.financialStatus,
      fulfillmentStatus: normalizedOrder.fulfillmentStatus,
      shipmentStatus: normalizedOrder.shipmentStatus,
      currency: normalizedOrder.currency,
      subtotalPrice: normalizedOrder.subtotalPrice,
      totalPrice: normalizedOrder.totalPrice,
      totalRevenue: normalizedOrder.totalPrice,
      shippingPrice: normalizedOrder.shippingPrice,
      discountTotal: normalizedOrder.discountTotal,
      refundTotal: normalizedOrder.refundTotal,
      taxTotal: normalizedOrder.taxTotal,
      orderDate: normalizedOrder.createdAt,
      status: this.deriveOrderStatus(order, normalizedOrder),
      platformUpdatedAt: normalizedOrder.updatedAt,
      lastPlatformSyncAt: new Date(),
      rawPlatform: normalizedOrder.rawPlatform,
      shopifyUpdatedAt: normalizedOrder.updatedAt,
      lastShopifySyncAt: new Date(),
      rawShopify: normalizedOrder.rawShopify,
    });

    const savedOrder = await this.orderRepository.save(order);
    await this.upsertShopifyItems(savedOrder.id, normalizedOrder.items);
    return this.findOneOrFail(savedOrder.id);
  }

  async applyTeeinblueOrder(normalizedOrder: NormalizedOrder): Promise<Order> {
    let order: Order | null = null;
    if (normalizedOrder.shopifyOrderId) {
      order = await this.findByShopifyOrderId(normalizedOrder.shopifyOrderId);
    }
    if (!order && normalizedOrder.teeinblueOrderId) {
      order = await this.findByTeeinblueOrderId(
        normalizedOrder.teeinblueOrderId,
      );
    }
    if (!order) {
      const platformId = await this.findOrCreatePlatformId(
        normalizedOrder.platformName,
      );
      order = this.orderRepository.create({
        platformId,
        platformCode: normalizedOrder.platformCode,
        platformOrderId: normalizedOrder.platformOrderId,
        platformOrderName: normalizedOrder.platformOrderName,
        shopifyOrderId: normalizedOrder.shopifyOrderId,
        teeinblueOrderId: normalizedOrder.teeinblueOrderId,
        orderCode: normalizedOrder.orderName,
        orderName: normalizedOrder.orderName,
        orderDate: normalizedOrder.createdAt,
      });
    }

    Object.assign(order, {
      shopifyOrderId: order.shopifyOrderId ?? normalizedOrder.shopifyOrderId,
      teeinblueOrderId:
        normalizedOrder.teeinblueOrderId ?? order.teeinblueOrderId,
      platformCode: order.platformCode ?? normalizedOrder.platformCode,
      platformOrderId: order.platformOrderId ?? normalizedOrder.platformOrderId,
      platformOrderName:
        order.platformOrderName ?? normalizedOrder.platformOrderName,
      orderName: order.orderName ?? normalizedOrder.orderName,
      orderCode: order.orderCode ?? normalizedOrder.orderName,
      financialStatus: order.financialStatus ?? normalizedOrder.financialStatus,
      fulfillmentStatus:
        normalizedOrder.fulfillmentStatus ?? order.fulfillmentStatus,
      shipmentStatus:
        normalizedOrder.shipmentStatus ?? order.shipmentStatus,
      currency: order.currency ?? normalizedOrder.currency,
      status: this.deriveOrderStatus(order, normalizedOrder, true),
      platformUpdatedAt: order.platformUpdatedAt ?? normalizedOrder.updatedAt,
      lastPlatformSyncAt: order.lastPlatformSyncAt ?? new Date(),
      rawPlatform: order.rawPlatform ?? normalizedOrder.rawPlatform,
      teeinblueUpdatedAt: normalizedOrder.updatedAt,
      lastTeeinblueSyncAt: new Date(),
      rawTeeinblue: normalizedOrder.rawTeeinblue,
    });

    const savedOrder = await this.orderRepository.save(order);
    await this.applyTeeinblueItems(savedOrder.id, normalizedOrder.items);
    return this.findOneOrFail(savedOrder.id);
  }

  async findOrdersNeedingTeeinblue(limit = 50): Promise<Order[]> {
    return this.orderRepository
      .createQueryBuilder("order")
      .leftJoin("order.items", "items")
      .where("order.isDeleted = :isDeleted", { isDeleted: false })
      .andWhere("order.shopifyOrderId IS NOT NULL")
      .andWhere("(order.teeinblueOrderId IS NULL OR items.supplierSku IS NULL)")
      .orderBy("order.lastTeeinblueSyncAt", "ASC", "NULLS FIRST")
      .take(limit)
      .getMany();
  }

  async findOrderIdsBySupplierSku(supplierSku: string): Promise<number[]> {
    const rows = await this.orderItemRepository
      .createQueryBuilder("item")
      .select("DISTINCT item.orderId", "orderId")
      .where("item.supplierSku = :supplierSku", { supplierSku })
      .getRawMany<{ orderId: number }>();
    return rows.map((row) => Number(row.orderId));
  }

  async findOrderIdsBySupplierSkus(supplierSkus: string[]): Promise<number[]> {
    const uniqueSkus = [...new Set(supplierSkus.filter(Boolean))];
    if (!uniqueSkus.length) return [];

    const orderIds = new Set<number>();
    for (const skuChunk of this.chunkArray(uniqueSkus, 5000)) {
      const rows = await this.orderItemRepository
        .createQueryBuilder("item")
        .select("DISTINCT item.orderId", "orderId")
        .where("item.supplierSku IN (:...supplierSkus)", {
          supplierSkus: skuChunk,
        })
        .getRawMany<{ orderId: number }>();
      rows.forEach((row) => orderIds.add(Number(row.orderId)));
    }

    return [...orderIds];
  }

  async getFinances(orderId: number): Promise<OrderFinance> {
    await this.findOneOrFail(orderId);
    let finance = await this.financeRepository.findOne({ where: { orderId } });
    if (!finance) {
      finance = this.financeRepository.create({ orderId });
      await this.financeRepository.save(finance);
    }
    return finance;
  }

  private async upsertShopifyItems(
    orderId: number,
    items: NormalizedOrderItem[],
  ): Promise<void> {
    for (const item of items) {
      let entity: OrderItem | null = null;
      if (item.shopifyLineItemId) {
        entity = await this.orderItemRepository.findOne({
          where: { shopifyLineItemId: item.shopifyLineItemId },
        });
      }
      if (!entity && item.platformLineItemId) {
        entity = await this.orderItemRepository.findOne({
          where: { orderId, platformLineItemId: item.platformLineItemId },
        });
      }
      if (!entity) {
        entity = this.orderItemRepository.create({
          orderId,
          platformLineItemId: item.platformLineItemId,
          shopifyLineItemId: item.shopifyLineItemId,
        });
      }

      Object.assign(entity, {
        orderId,
        platformLineItemId:
          item.platformLineItemId ?? entity.platformLineItemId,
        shopifyLineItemId: item.shopifyLineItemId ?? entity.shopifyLineItemId,
        title: item.title ?? entity.title,
        quantity: item.quantity,
        price: item.price,
        shopifySku: item.shopifySku ?? entity.shopifySku,
        platformSku: item.platformSku ?? entity.platformSku,
        variantId: item.variantId ?? entity.variantId,
        productImageUrl: item.productImageUrl ?? entity.productImageUrl,
        discountAllocated: item.discountAllocated ?? 0,
        refundAllocated: item.refundAllocated ?? 0,
        rawPlatform: item.rawPlatform ?? entity.rawPlatform,
        rawShopify: item.rawShopify,
      });

      await this.orderItemRepository.save(entity);
    }
  }

  private async applyTeeinblueItems(
    orderId: number,
    items: NormalizedOrderItem[],
  ): Promise<void> {
    for (const item of items) {
      const entity =
        (await this.findMatchingTeeinblueItem(orderId, item)) ??
        this.orderItemRepository.create({ orderId });

      Object.assign(entity, {
        orderId,
        platformLineItemId:
          entity.platformLineItemId ?? item.platformLineItemId,
        shopifyLineItemId: entity.shopifyLineItemId ?? item.shopifyLineItemId,
        teeinblueLineItemId:
          item.teeinblueLineItemId ?? entity.teeinblueLineItemId,
        campaignId: item.campaignId ?? entity.campaignId,
        customizationId: item.customizationId ?? entity.customizationId,
        title: entity.title ?? item.title,
        quantity: entity.quantity || item.quantity,
        teeinblueSku: item.teeinblueSku ?? entity.teeinblueSku,
        platformSku: item.platformSku ?? entity.platformSku,
        supplierSku: item.supplierSku ?? entity.supplierSku,
        variantId: item.variantId ?? entity.variantId,
        color: item.color ?? entity.color,
        size: item.size ?? entity.size,
        productImageUrl: item.productImageUrl ?? entity.productImageUrl,
        designUrl: item.designUrl ?? entity.designUrl,
        thumbnailUrl: item.thumbnailUrl ?? entity.thumbnailUrl,
        rawPlatform: entity.rawPlatform ?? item.rawPlatform,
        rawTeeinblue: item.rawTeeinblue,
      });

      await this.orderItemRepository.save(entity);
    }
  }

  private async findMatchingTeeinblueItem(
    orderId: number,
    item: NormalizedOrderItem,
  ): Promise<OrderItem | null> {
    if (item.teeinblueLineItemId) {
      const byTeeinblueLineId = await this.orderItemRepository.findOne({
        where: { orderId, teeinblueLineItemId: item.teeinblueLineItemId },
      });
      if (byTeeinblueLineId) return byTeeinblueLineId;
    }

    if (item.shopifyLineItemId) {
      const byShopifyLineId = await this.orderItemRepository.findOne({
        where: { orderId, shopifyLineItemId: item.shopifyLineItemId },
      });
      if (byShopifyLineId) return byShopifyLineId;
    }

    if (item.platformLineItemId) {
      const byPlatformLineId = await this.orderItemRepository.findOne({
        where: { orderId, platformLineItemId: item.platformLineItemId },
      });
      if (byPlatformLineId) return byPlatformLineId;
    }

    if (item.platformSku && item.customizationId) {
      const byPlatformSkuAndCustomization =
        await this.orderItemRepository.findOne({
          where: {
            orderId,
            platformSku: item.platformSku,
            customizationId: item.customizationId,
          },
        });
      if (byPlatformSkuAndCustomization) return byPlatformSkuAndCustomization;
    }

    const sku = item.platformSku ?? item.teeinblueSku ?? item.supplierSku;
    if (!sku) return null;

    return this.orderItemRepository
      .createQueryBuilder("item")
      .where("item.orderId = :orderId", { orderId })
      .andWhere(
        "(item.shopifySku = :sku OR item.platformSku = :sku OR item.teeinblueSku = :sku OR item.supplierSku = :sku)",
        { sku },
      )
      .getOne();
  }

  private async findOrCreatePlatformId(platformName: string): Promise<number> {
    const existing = await this.platformRepository.findOne({
      where: { platformName },
    });
    if (existing) return existing.id;

    const platform = this.platformRepository.create({ platformName });
    return (await this.platformRepository.save(platform)).id;
  }

  private async resolvePlatformCode(
    platformId?: number,
  ): Promise<string | undefined> {
    if (!platformId) return undefined;

    const platform = await this.platformRepository.findOne({
      where: { id: platformId, isDeleted: false },
    });
    if (!platform) {
      throw new NotFoundException(`Platform #${platformId} not found`);
    }

    return platform.platformName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_");
  }

  private getItemSku(item: OrderItem): string | null {
    return (
      item.supplierSku ||
      item.shopifySku ||
      item.platformSku ||
      item.teeinblueSku ||
      null
    );
  }

  private async attachSupplierCosts(orders: Order[]): Promise<void> {
    const skus = Array.from(
      new Set(
        orders
          .flatMap((order) => order.items?.map((item) => this.getItemSku(item)) ?? [])
          .filter((sku): sku is string => Boolean(sku)),
      ),
    );

    if (!skus.length) return;

    const supplierCosts = await this.orderRepository.manager
      .getRepository(SupplierSkuCost)
      .find({
        where: { supplierSku: In(skus), isDeleted: false },
        order: { supplierSku: "ASC", effectiveFrom: "DESC" },
      });

    const costMap = new Map<
      string,
      { supplierName: string; baseCost: number; shippingCost: number }
    >();
    for (const row of supplierCosts) {
      if (costMap.has(row.supplierSku)) continue;
      costMap.set(row.supplierSku, {
        supplierName: row.supplierName,
        baseCost: Number(row.baseCost ?? 0),
        shippingCost: Number(row.shippingCost ?? 0),
      });
    }

    for (const order of orders) {
      for (const item of order.items ?? []) {
        const sku = this.getItemSku(item);
        if (!sku) continue;
        const costInfo = costMap.get(sku);
        if (!costInfo) continue;
        Object.assign(item, costInfo);
      }
    }
  }

  private async attachPnlItemCosts(orders: Order[]): Promise<void> {
    const itemIds = orders
      .flatMap((order) => order.items?.map((item) => item.id) ?? [])
      .filter((id) => Number.isFinite(Number(id)));

    if (!itemIds.length) return;

    const rows = await this.orderRepository.manager
      .getRepository(PnlItem)
      .find({
        where: { orderItemId: In(itemIds), isDeleted: false },
        select: ["orderItemId", "adCost"],
      });
    const adCostByItemId = new Map(
      rows.map((row) => [
        Number(row.orderItemId),
        Number(row.adCost ?? 0) || 0,
      ]),
    );

    for (const order of orders) {
      for (const item of order.items ?? []) {
        Object.assign(item, { adCost: adCostByItemId.get(item.id) ?? 0 });
      }
    }
  }

  private attachRefundStatus(order: Order): Order & { refundStatus?: string } {
    const transactionStatuses = Array.isArray(order.rawShopify?.refunds)
      ? order.rawShopify.refunds.flatMap((refund) => {
          if (!refund || typeof refund !== "object") return [];
          const transactions = (refund as Record<string, unknown>).transactions;
          if (!Array.isArray(transactions)) return [];
          return transactions
            .map((transaction) => {
              if (!transaction || typeof transaction !== "object") return "";
              const status = (transaction as Record<string, unknown>).status;
              return typeof status === "string" ? status.toLowerCase() : "";
            })
            .filter(Boolean);
        })
      : [];
    const hasRefund = Number(order.refundTotal ?? 0) > 0;
    const refundStatus = !hasRefund
      ? undefined
      : transactionStatuses.includes("pending")
      ? "pending"
      : transactionStatuses.some((status) =>
          ["failed", "failure", "error"].includes(status),
        )
      ? "failed"
      : "completed";

    return Object.assign(order, { refundStatus });
  }

  private deriveOrderStatus(
    order: Order,
    normalizedOrder: NormalizedOrder,
    teeinblueMatched = false,
  ): string {
    const financialStatus = normalizedOrder.financialStatus != null ? String(normalizedOrder.financialStatus).toLowerCase() : undefined;
    const fulfillmentStatus = normalizedOrder.fulfillmentStatus != null ? String(normalizedOrder.fulfillmentStatus).toLowerCase() : undefined;
    const raw = normalizedOrder.rawPlatform ?? normalizedOrder.rawShopify ?? {};

    if (raw.cancelled_at) return "Cancelled";
    if (
      financialStatus === "refunded" ||
      (normalizedOrder.refundTotal > 0 &&
        normalizedOrder.totalPrice > 0 &&
        normalizedOrder.refundTotal >= normalizedOrder.totalPrice)
    ) {
      return "Refunded";
    }
    if (fulfillmentStatus === "fulfilled" || fulfillmentStatus === "shipped") {
      return "Fulfilled";
    }
    if (
      teeinblueMatched ||
      normalizedOrder.teeinblueOrderId ||
      order.teeinblueOrderId
    ) {
      return "Ready To Fulfill";
    }
    if (financialStatus === "paid" || financialStatus === "partially_paid") {
      return "Awaiting Teeinblue";
    }
    return this.titleStatus(
      typeof normalizedOrder.fulfillmentStatus === "string"
        ? normalizedOrder.fulfillmentStatus
        : typeof normalizedOrder.financialStatus === "string"
        ? normalizedOrder.financialStatus
        : order.status ?? "Processing",
    );
  }

  private titleStatus(value: unknown): string {
    const str = typeof value === "string" ? value : String(value ?? "");
    return str
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  private chunkArray<T>(items: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let index = 0; index < items.length; index += size) {
      chunks.push(items.slice(index, index + size));
    }
    return chunks;
  }
}
