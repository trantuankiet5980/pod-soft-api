import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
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

    const getSku = (item: any) => item.supplierSku || item.shopifySku || item.platformSku || item.teeinblueSku;
    const skus = Array.from(new Set(orders.flatMap(o => o.items.map(getSku)).filter(Boolean)));
    if (skus.length > 0) {
      const supplierCosts = await this.orderRepository.manager.query(`
        SELECT DISTINCT ON (supplier_sku) supplier_sku, supplier_name, base_cost, shipping_cost 
        FROM supplier_sku_costs 
        WHERE supplier_sku = ANY($1)
        ORDER BY supplier_sku, effective_from DESC
      `, [skus]);
      const costMap = new Map();
      for (const row of supplierCosts) {
        costMap.set(row.supplier_sku, { supplierName: row.supplier_name, baseCost: Number(row.base_cost), shippingCost: Number(row.shipping_cost || 0) });
      }
      for (const order of orders) {
        for (const item of order.items) {
          const sku = getSku(item);
          if (sku && costMap.has(sku)) {
            const costInfo = costMap.get(sku);
            (item as any).supplierName = costInfo.supplierName;
            (item as any).baseCost = costInfo.baseCost;
            (item as any).shippingCost = costInfo.shippingCost;
          }
        }
      }
    }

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
      relations: ["items"],
    });
    if (!order) {
      throw new NotFoundException(`Order #${id} not found`);
    }

    const getSku = (item: any) => item.supplierSku || item.shopifySku || item.platformSku || item.teeinblueSku;
    const skus = Array.from(new Set(order.items.map(getSku).filter(Boolean)));
    if (skus.length > 0) {
      const supplierCosts = await this.orderRepository.manager.query(`
        SELECT DISTINCT ON (supplier_sku) supplier_sku, supplier_name, base_cost, shipping_cost 
        FROM supplier_sku_costs 
        WHERE supplier_sku = ANY($1)
        ORDER BY supplier_sku, effective_from DESC
      `, [skus]);
      const costMap = new Map();
      for (const row of supplierCosts) {
        costMap.set(row.supplier_sku, { supplierName: row.supplier_name, baseCost: Number(row.base_cost), shippingCost: Number(row.shipping_cost || 0) });
      }
      for (const item of order.items) {
        const sku = getSku(item);
        if (sku && costMap.has(sku)) {
          const costInfo = costMap.get(sku);
          (item as any).supplierName = costInfo.supplierName;
          (item as any).baseCost = costInfo.baseCost;
          (item as any).shippingCost = costInfo.shippingCost;
        }
      }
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

  private deriveOrderStatus(
    order: Order,
    normalizedOrder: NormalizedOrder,
    teeinblueMatched = false,
  ): string {
    const financialStatus = normalizedOrder.financialStatus != null ? String(normalizedOrder.financialStatus).toLowerCase() : undefined;
    const fulfillmentStatus = normalizedOrder.fulfillmentStatus != null ? String(normalizedOrder.fulfillmentStatus).toLowerCase() : undefined;
    const raw = normalizedOrder.rawPlatform ?? normalizedOrder.rawShopify ?? {};

    if (raw.cancelled_at) return "Cancelled";
    if (financialStatus === "refunded") return "Refunded";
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
