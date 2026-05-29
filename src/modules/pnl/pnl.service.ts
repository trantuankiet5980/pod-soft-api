import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import Decimal from "decimal.js";
import { In, Repository } from "typeorm";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { OrderItem } from "../orders/entities/order-item.entity";
import { Order } from "../orders/entities/order.entity";
import { SupplierSkuCost } from "../suppliers/entities/supplier-sku-cost.entity";
import { ManualMapPnlItemDto } from "./dto/manual-map-pnl-item.dto";
import { PnlAuditFilterDto } from "./dto/pnl-audit-filter.dto";
import {
  PnlAuditItemResponseDto,
  PnlAuditOrderResponseDto,
  PnlAuditStatus,
} from "./dto/pnl-audit-response.dto";
import { PnlOrderFilterDto } from "./dto/pnl-order-filter.dto";
import {
  PnlItemResponseDto,
  PnlOrderResponseDto,
} from "./dto/pnl-order-response.dto";
import {
  PnlSummaryPlatformDto,
  PnlSummaryResponseDto,
  PnlSummarySkuDto,
  PnlSummarySupplierDto,
  PnlSummaryTotalsDto,
  PnlSummaryTrendDto,
} from "./dto/pnl-summary-response.dto";
import { PnlItem } from "./entities/pnl-item.entity";

interface ItemCostAssignment {
  item: OrderItem;
  cost: SupplierSkuCost | null;
}

interface PnlAggregateBucket {
  orderIds: Set<number>;
  itemCount: number;
  revenue: Decimal;
  productCost: Decimal;
  adCost: Decimal;
  shippingCost: Decimal;
  platformFee: Decimal;
  grossProfit: Decimal;
  netProfit: Decimal;
  title?: string;
}

@Injectable()
export class PnlService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    @InjectRepository(PnlItem)
    private readonly pnlItemRepository: Repository<PnlItem>,
    @InjectRepository(SupplierSkuCost)
    private readonly supplierCostRepository: Repository<SupplierSkuCost>,
  ) {}

  async recalculateOrder(orderId: number): Promise<void> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId, isDeleted: false },
      relations: ["items"],
    });
    if (!order) return;

    const itemRevenue = order.items.reduce((sum, item) => {
      return sum.plus(this.money(item.price).mul(item.quantity));
    }, new Decimal(0));
    const explicitDiscountTotal = order.items.reduce(
      (sum, item) => sum.plus(this.money(item.discountAllocated)),
      new Decimal(0),
    );
    const explicitRefundTotal = order.items.reduce(
      (sum, item) => sum.plus(this.money(item.refundAllocated)),
      new Decimal(0),
    );
    const costAssignments: ItemCostAssignment[] = [];
    const orderCostDate = this.toDateOnly(order.orderDate);

    for (const item of order.items) {
      costAssignments.push({
        item,
        cost: await this.findBestSupplierCost(item, orderCostDate),
      });
    }

    const costByItemId = new Map(
      costAssignments.map((assignment) => [
        assignment.item.id,
        assignment.cost,
      ]),
    );
    const shippingCostByItemId =
      this.calculateOrderShippingCosts(costAssignments);

    for (const item of order.items) {
      const revenue = this.money(item.price).mul(item.quantity);
      const ratio = itemRevenue.gt(0)
        ? revenue.div(itemRevenue)
        : new Decimal(0);
      const shippingRevenue = this.money(order.shippingPrice).mul(ratio);
      const discountAllocated = explicitDiscountTotal.gt(0)
        ? this.money(item.discountAllocated)
        : this.money(order.discountTotal).mul(ratio);
      const refundAllocated = explicitRefundTotal.gt(0)
        ? this.money(item.refundAllocated)
        : this.money(order.refundTotal).mul(ratio);
      const cost = costByItemId.get(item.id) ?? null;

      const productCost = cost
        ? this.money(cost.baseCost).mul(item.quantity)
        : new Decimal(0);
      const shippingCost = shippingCostByItemId.get(item.id) ?? new Decimal(0);

      let pnl = await this.pnlItemRepository.findOne({
        where: { orderItemId: item.id },
      });
      if (!pnl) {
        pnl = this.pnlItemRepository.create({ orderItemId: item.id });
      }

      const paymentFee = this.money(pnl.paymentFee);
      const adCost = this.money(pnl.adCost);
      const appFee = this.money(pnl.appFee);
      const profit = revenue
        .plus(shippingRevenue)
        .minus(discountAllocated)
        .minus(refundAllocated)
        .minus(productCost)
        .minus(shippingCost)
        .minus(paymentFee)
        .minus(adCost)
        .minus(appFee);

      Object.assign(pnl, {
        revenue: this.toNumber(revenue),
        shippingRevenue: this.toNumber(shippingRevenue),
        discountAllocated: this.toNumber(discountAllocated),
        refundAllocated: this.toNumber(refundAllocated),
        productCost: this.toNumber(productCost),
        shippingCost: this.toNumber(shippingCost),
        paymentFee: this.toNumber(paymentFee),
        adCost: this.toNumber(adCost),
        appFee: this.toNumber(appFee),
        profit: this.toNumber(profit),
        missingCost: Boolean(item.supplierSku && !cost),
        supplierCostId: cost?.id ?? null,
      });

      await this.pnlItemRepository.save(pnl);
    }
  }

  async recalculateOrders(orderIds: number[]): Promise<void> {
    for (const orderId of [...new Set(orderIds)]) {
      await this.recalculateOrder(orderId);
    }
  }

  async findOrders(
    filter: PnlOrderFilterDto,
  ): Promise<PaginatedResponseDto<PnlOrderResponseDto>> {
    const { page = 1, limit = 20 } = filter;
    const query = this.createPnlOrdersQuery(filter);

    const [orders, total] = await query
      .orderBy("order.orderDate", "DESC")
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const data = await this.buildPnlOrderResponses(orders);
    const filteredData =
      filter.missingCost === undefined
        ? data
        : data.filter((order) =>
            filter.missingCost
              ? order.missingCostCount > 0
              : order.missingCostCount === 0,
          );

    return {
      data: filteredData,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findSummary(filter: PnlOrderFilterDto): Promise<PnlSummaryResponseDto> {
    const orders = await this.createPnlOrdersQuery(filter)
      .orderBy("order.orderDate", "ASC")
      .addOrderBy("order.id", "ASC")
      .getMany();

    const itemIds = orders.flatMap((order) =>
      order.items.map((item) => item.id),
    );
    const pnlItems = itemIds.length
      ? await this.pnlItemRepository.find({
          where: { orderItemId: In(itemIds) },
          relations: ["supplierCost"],
        })
      : [];
    const pnlByItemId = new Map(pnlItems.map((pnl) => [pnl.orderItemId, pnl]));

    const totals = this.emptySummaryBucket();
    const trends = new Map<string, PnlAggregateBucket>();
    const platforms = new Map<string, PnlAggregateBucket>();
    const skus = new Map<string, PnlAggregateBucket>();
    const suppliers = new Map<string, PnlAggregateBucket>();
    const issueOrderIds = {
      missingCost: new Set<number>(),
      missingSupplierSku: new Set<number>(),
      missingAds: new Set<number>(),
      negativeProfit: new Set<number>(),
    };
    let missingCostItems = 0;
    let missingSupplierSkuItems = 0;

    for (const order of orders) {
      const date = this.toDateOnly(order.orderDate);
      const platform = this.resolvePlatformName(order);
      const trendBucket = this.getBucket(trends, date);
      const platformBucket = this.getBucket(platforms, platform);
      let orderAdCost = new Decimal(0);
      let orderProfit = new Decimal(0);

      for (const item of order.items) {
        const pnl = pnlByItemId.get(item.id);
        const revenue = this.money(pnl?.revenue)
          .plus(this.money(pnl?.shippingRevenue))
          .minus(this.money(pnl?.discountAllocated))
          .minus(this.money(pnl?.refundAllocated));
        const productCost = this.money(pnl?.productCost);
        const adCost = this.money(pnl?.adCost);
        const shippingCost = this.money(pnl?.shippingCost);
        const platformFee = this.money(pnl?.paymentFee).plus(
          this.money(pnl?.appFee),
        );
        const grossProfit = revenue.minus(productCost).minus(shippingCost);
        const netProfit = this.money(pnl?.profit);
        const supplierSku =
          item.supplierSku ||
          item.shopifySku ||
          item.platformSku ||
          "Missing SKU";
        const supplierName =
          pnl?.supplierCost?.supplierName ??
          (item.supplierSku ? "Unmatched Cost" : "Missing SKU");

        const buckets = [
          totals,
          trendBucket,
          platformBucket,
          this.getBucket(skus, supplierSku),
          this.getBucket(suppliers, supplierName),
        ];

        for (const bucket of buckets) {
          this.addItemToSummaryBucket(bucket, order.id, {
            revenue,
            productCost,
            adCost,
            shippingCost,
            platformFee,
            grossProfit,
            netProfit,
            title: item.title ?? undefined,
          });
        }

        if (!item.supplierSku) {
          missingSupplierSkuItems += 1;
          issueOrderIds.missingSupplierSku.add(order.id);
        }
        if (
          item.supplierSku &&
          (!pnl || pnl.missingCost || !pnl.supplierCostId)
        ) {
          missingCostItems += 1;
          issueOrderIds.missingCost.add(order.id);
        }

        orderAdCost = orderAdCost.plus(adCost);
        orderProfit = orderProfit.plus(netProfit);
      }

      if (orderAdCost.eq(0)) issueOrderIds.missingAds.add(order.id);
      if (orderProfit.lt(0)) issueOrderIds.negativeProfit.add(order.id);
    }

    return {
      totals: this.toSummaryTotals(totals),
      issues: {
        missingCostOrders: issueOrderIds.missingCost.size,
        missingCostItems,
        missingSupplierSkuOrders: issueOrderIds.missingSupplierSku.size,
        missingSupplierSkuItems,
        missingAdsOrders: issueOrderIds.missingAds.size,
        negativeProfitOrders: issueOrderIds.negativeProfit.size,
      },
      trends: [...trends.entries()].map(([date, bucket]) =>
        this.toSummaryTrend(date, bucket),
      ),
      platforms: [...platforms.entries()].map(([platform, bucket]) =>
        this.toSummaryPlatform(platform, bucket),
      ),
      topSkus: this.toSummarySkus(skus, "desc"),
      bottomSkus: this.toSummarySkus(skus, "asc"),
      suppliers: this.toSummarySuppliers(suppliers),
    };
  }

  async findOrder(orderId: number): Promise<PnlOrderResponseDto> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId, isDeleted: false },
      relations: ["items"],
    });
    if (!order)
      throw new NotFoundException(`Order with ID ${orderId} not found`);
    const [response] = await this.buildPnlOrderResponses([order]);
    return response;
  }

  async findAuditOrders(
    filter: PnlAuditFilterDto,
  ): Promise<PaginatedResponseDto<PnlAuditOrderResponseDto>> {
    const { page = 1, limit = 20 } = filter;
    const query = this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.items", "items")
      .where("order.isDeleted = :isDeleted", { isDeleted: false })
      .andWhere("order.shopifyOrderId IS NOT NULL")
      .andWhere("order.teeinblueOrderId IS NOT NULL")
      .andWhere('"order"."raw_shopify" IS NOT NULL')
      .andWhere('"order"."raw_teeinblue" IS NOT NULL')
      .andWhere(this.matchedShopifyTeeinblueItemExistsSql());

    if (filter.search) {
      query.andWhere(
        "(order.orderCode ILIKE :search OR order.orderName ILIKE :search OR order.shopifyOrderId ILIKE :search OR order.teeinblueOrderId ILIKE :search OR items.supplierSku ILIKE :search OR items.shopifySku ILIKE :search)",
        {
          search: `%${filter.search}%`,
        },
      );
    }
    if (filter.startDate)
      query.andWhere("order.orderDate >= :startDate", {
        startDate: filter.startDate,
      });
    if (filter.endDate)
      query.andWhere("order.orderDate <= :endDate", {
        endDate: filter.endDate,
      });
    if (filter.financialStatus === "paid_or_partially_paid") {
      query.andWhere("order.financialStatus IN (:...financialStatuses)", {
        financialStatuses: ["paid", "partially_paid", "partially_refunded"],
      });
    } else if (filter.financialStatus) {
      query.andWhere("order.financialStatus = :financialStatus", {
        financialStatus: filter.financialStatus,
      });
    }
    if (filter.fulfillmentStatus) {
      if (filter.fulfillmentStatus === "unfulfilled") {
        query.andWhere("order.fulfillmentStatus IS NULL");
      } else {
        query.andWhere("order.fulfillmentStatus = :fulfillmentStatus", {
          fulfillmentStatus: filter.fulfillmentStatus,
        });
      }
    }
    if (!filter.includeCancelled) {
      query.andWhere(
        `("order"."raw_shopify" IS NOT NULL AND ("order"."raw_shopify"->>'cancelled_at' IS NULL OR "order"."raw_shopify"->>'cancelled_at' = ''))`,
      );
    }
    if (!filter.includeTest) {
      query.andWhere(
        `(
          "order"."raw_shopify" IS NOT NULL
          AND COALESCE("order"."raw_shopify"->>'test', 'false') != 'true'
          AND COALESCE("order"."raw_shopify"->>'tags', '') NOT ILIKE '%test%'
          AND COALESCE("order"."raw_shopify"->>'tags', '') NOT ILIKE '%fake%'
          AND COALESCE("order"."raw_shopify"->>'tags', '') NOT ILIKE '%internal%'
          AND COALESCE("order"."raw_shopify"->>'note', '') NOT ILIKE '%test%'
          AND COALESCE("order"."raw_shopify"->>'note', '') NOT ILIKE '%fake%'
          AND COALESCE("order"."raw_shopify"->>'note', '') NOT ILIKE '%internal%'
          AND COALESCE("order"."raw_shopify"->>'source_name', '') NOT ILIKE '%draft%'
          AND COALESCE("order"."raw_shopify"->>'source_name', '') NOT ILIKE '%manual%'
        )`,
      );
    }
    if (!filter.includeUnverifiedShopify) {
      query.andWhere('"order"."raw_shopify" IS NOT NULL');
      query.andWhere("order.totalPrice > 0");
      query.andWhere("order.refundTotal < order.totalPrice");
      query.andWhere(
        `EXISTS (
          SELECT 1
          FROM order_items audit_items
          WHERE audit_items.order_id = "order"."id"
            AND audit_items.quantity > 0
        )`,
      );
    }

    const orders = await query
      .orderBy("order.orderDate", "DESC")
      .addOrderBy("order.id", "DESC")
      .getMany();

    let data = await this.buildPnlAuditResponses(orders);
    if (filter.status)
      data = data.filter((order) => order.status === filter.status);
    if (filter.issuesOnly) data = data.filter((order) => order.status !== "ok");

    const total = data.length;
    const pagedData = data.slice((page - 1) * limit, page * limit);

    return {
      data: pagedData,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async recalculateAndFindAuditOrder(
    orderId: number,
  ): Promise<PnlAuditOrderResponseDto> {
    await this.recalculateOrder(orderId);
    return this.findAuditOrder(orderId);
  }

  async findAuditOrder(orderId: number): Promise<PnlAuditOrderResponseDto> {
    const order = await this.orderRepository.findOne({
      where: { id: orderId, isDeleted: false },
      relations: ["items"],
    });
    if (!order)
      throw new NotFoundException(`Order with ID ${orderId} not found`);
    const [response] = await this.buildPnlAuditResponses([order]);
    return response;
  }

  async manualMapItem(
    orderItemId: number,
    dto: ManualMapPnlItemDto,
  ): Promise<PnlAuditOrderResponseDto> {
    const item = await this.orderItemRepository.findOne({
      where: { id: orderItemId },
      relations: ["order"],
    });
    if (!item || item.order?.isDeleted)
      throw new NotFoundException(
        `Order item with ID ${orderItemId} not found`,
      );

    const supplierSku = this.truncate(
      this.cleanString(dto.supplierSku) ?? item.supplierSku,
      255,
    );
    if (!supplierSku) {
      throw new BadRequestException(
        "supplierSku is required when the item has not been mapped yet",
      );
    }

    item.supplierSku = supplierSku;
    item.color = this.cleanString(dto.color) ?? item.color;
    item.size = this.cleanString(dto.size) ?? item.size;
    await this.orderItemRepository.save(item);

    const hasCostInput =
      dto.baseCost !== undefined ||
      dto.shippingCost !== undefined ||
      dto.additionalShippingCost !== undefined;
    if (hasCostInput) {
      await this.upsertManualSupplierCost(item, dto, supplierSku);
    }

    await this.recalculateOrder(item.orderId);
    return this.findAuditOrder(item.orderId);
  }

  private createPnlOrdersQuery(filter: PnlOrderFilterDto) {
    const query = this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.items", "items")
      .leftJoinAndSelect("order.platform", "platform")
      .where("order.isDeleted = :isDeleted", { isDeleted: false })
      .andWhere("order.shopifyOrderId IS NOT NULL")
      .andWhere("order.teeinblueOrderId IS NOT NULL")
      .andWhere('"order"."raw_shopify" IS NOT NULL')
      .andWhere('"order"."raw_teeinblue" IS NOT NULL')
      .andWhere(this.matchedShopifyTeeinblueItemExistsSql());

    if (filter.search) {
      query.andWhere(
        `(
          order.orderCode ILIKE :search
          OR order.orderName ILIKE :search
          OR order.shopifyOrderId ILIKE :search
          OR order.teeinblueOrderId ILIKE :search
          OR items.title ILIKE :search
          OR items.supplierSku ILIKE :search
          OR items.shopifySku ILIKE :search
          OR items.teeinblueSku ILIKE :search
          OR items.platformSku ILIKE :search
        )`,
        {
          search: `%${filter.search}%`,
        },
      );
    }
    if (filter.platformId)
      query.andWhere("order.platformId = :platformId", {
        platformId: filter.platformId,
      });
    if (filter.platform && filter.platform.toLowerCase() !== "all platforms") {
      const platform = filter.platform.toLowerCase();
      if (platform === "shopify")
        query.andWhere("order.shopifyOrderId IS NOT NULL");
      else
        query.andWhere("LOWER(platform.platformName) = :platform", {
          platform,
        });
    }
    if (filter.startDate)
      query.andWhere("order.orderDate >= :startDate", {
        startDate: this.toDateOnly(filter.startDate),
      });
    if (filter.endDate)
      query.andWhere("order.orderDate <= :endDate", {
        endDate: this.toDateOnly(filter.endDate),
      });
    if (filter.supplierSku)
      query.andWhere("items.supplierSku = :supplierSku", {
        supplierSku: filter.supplierSku,
      });

    return query;
  }

  private emptySummaryBucket(): PnlAggregateBucket {
    return {
      orderIds: new Set<number>(),
      itemCount: 0,
      revenue: new Decimal(0),
      productCost: new Decimal(0),
      adCost: new Decimal(0),
      shippingCost: new Decimal(0),
      platformFee: new Decimal(0),
      grossProfit: new Decimal(0),
      netProfit: new Decimal(0),
    };
  }

  private getBucket(
    map: Map<string, PnlAggregateBucket>,
    key: string,
  ): PnlAggregateBucket {
    const bucket = map.get(key);
    if (bucket) return bucket;

    const nextBucket = this.emptySummaryBucket();
    map.set(key, nextBucket);
    return nextBucket;
  }

  private addItemToSummaryBucket(
    bucket: PnlAggregateBucket,
    orderId: number,
    values: {
      revenue: Decimal;
      productCost: Decimal;
      adCost: Decimal;
      shippingCost: Decimal;
      platformFee: Decimal;
      grossProfit: Decimal;
      netProfit: Decimal;
      title?: string;
    },
  ): void {
    bucket.orderIds.add(orderId);
    bucket.itemCount += 1;
    bucket.revenue = bucket.revenue.plus(values.revenue);
    bucket.productCost = bucket.productCost.plus(values.productCost);
    bucket.adCost = bucket.adCost.plus(values.adCost);
    bucket.shippingCost = bucket.shippingCost.plus(values.shippingCost);
    bucket.platformFee = bucket.platformFee.plus(values.platformFee);
    bucket.grossProfit = bucket.grossProfit.plus(values.grossProfit);
    bucket.netProfit = bucket.netProfit.plus(values.netProfit);
    bucket.title = bucket.title ?? values.title;
  }

  private toSummaryTotals(bucket: PnlAggregateBucket): PnlSummaryTotalsDto {
    const totalCost = bucket.productCost
      .plus(bucket.adCost)
      .plus(bucket.shippingCost)
      .plus(bucket.platformFee);
    return {
      orderCount: bucket.orderIds.size,
      itemCount: bucket.itemCount,
      revenue: this.toNumber(bucket.revenue),
      productCost: this.toNumber(bucket.productCost),
      adCost: this.toNumber(bucket.adCost),
      shippingCost: this.toNumber(bucket.shippingCost),
      platformFee: this.toNumber(bucket.platformFee),
      grossProfit: this.toNumber(bucket.grossProfit),
      netProfit: this.toNumber(bucket.netProfit),
      totalCost: this.toNumber(totalCost),
      acos: this.percent(bucket.adCost, bucket.revenue),
      roas: bucket.adCost.gt(0)
        ? this.toNumber(bucket.revenue.div(bucket.adCost))
        : 0,
      roi: this.percent(bucket.netProfit, totalCost),
      netMargin: this.percent(bucket.netProfit, bucket.revenue),
    };
  }

  private toSummaryTrend(
    date: string,
    bucket: PnlAggregateBucket,
  ): PnlSummaryTrendDto {
    return {
      date,
      orderCount: bucket.orderIds.size,
      revenue: this.toNumber(bucket.revenue),
      adCost: this.toNumber(bucket.adCost),
      grossProfit: this.toNumber(bucket.grossProfit),
      netProfit: this.toNumber(bucket.netProfit),
      acos: this.percent(bucket.adCost, bucket.revenue),
      netMargin: this.percent(bucket.netProfit, bucket.revenue),
    };
  }

  private toSummaryPlatform(
    platform: string,
    bucket: PnlAggregateBucket,
  ): PnlSummaryPlatformDto {
    const totalCost = bucket.productCost
      .plus(bucket.adCost)
      .plus(bucket.shippingCost)
      .plus(bucket.platformFee);
    return {
      platform,
      orderCount: bucket.orderIds.size,
      revenue: this.toNumber(bucket.revenue),
      totalCost: this.toNumber(totalCost),
      netProfit: this.toNumber(bucket.netProfit),
      acos: this.percent(bucket.adCost, bucket.revenue),
      netMargin: this.percent(bucket.netProfit, bucket.revenue),
    };
  }

  private toSummarySkus(
    map: Map<string, PnlAggregateBucket>,
    direction: "asc" | "desc",
  ): PnlSummarySkuDto[] {
    return [...map.entries()]
      .map(([supplierSku, bucket]) => {
        const totalCost = bucket.productCost
          .plus(bucket.adCost)
          .plus(bucket.shippingCost)
          .plus(bucket.platformFee);
        return {
          supplierSku,
          title: bucket.title ?? "Untitled item",
          orderCount: bucket.orderIds.size,
          itemCount: bucket.itemCount,
          revenue: this.toNumber(bucket.revenue),
          totalCost: this.toNumber(totalCost),
          netProfit: this.toNumber(bucket.netProfit),
          netMargin: this.percent(bucket.netProfit, bucket.revenue),
        };
      })
      .sort((left, right) =>
        direction === "desc"
          ? right.netProfit - left.netProfit
          : left.netProfit - right.netProfit,
      )
      .slice(0, 10);
  }

  private toSummarySuppliers(
    map: Map<string, PnlAggregateBucket>,
  ): PnlSummarySupplierDto[] {
    return [...map.entries()]
      .map(([supplierName, bucket]) => {
        const totalCost = bucket.productCost
          .plus(bucket.adCost)
          .plus(bucket.shippingCost)
          .plus(bucket.platformFee);
        return {
          supplierName,
          orderCount: bucket.orderIds.size,
          itemCount: bucket.itemCount,
          revenue: this.toNumber(bucket.revenue),
          totalCost: this.toNumber(totalCost),
          netProfit: this.toNumber(bucket.netProfit),
          netMargin: this.percent(bucket.netProfit, bucket.revenue),
        };
      })
      .sort((left, right) => right.netProfit - left.netProfit)
      .slice(0, 10);
  }

  private resolvePlatformName(order: Order): string {
    if (order.shopifyOrderId) return "Shopify";
    const platform = order.platform as unknown as
      | { name?: string; platformName?: string }
      | undefined;
    return platform?.platformName ?? platform?.name ?? "Unknown";
  }

  private async buildPnlOrderResponses(
    orders: Order[],
  ): Promise<PnlOrderResponseDto[]> {
    const itemIds = orders.flatMap((order) =>
      order.items.map((item) => item.id),
    );
    const pnlItems = itemIds.length
      ? await this.pnlItemRepository.find({
          where: { orderItemId: In(itemIds) },
        })
      : [];
    const pnlByItemId = new Map(pnlItems.map((pnl) => [pnl.orderItemId, pnl]));

    return orders.map((order) => {
      const items = order.items.map((item) =>
        this.toPnlItemResponse(item, pnlByItemId.get(item.id)),
      );
      const revenue = items.reduce(
        (sum, item) =>
          sum +
          item.revenue +
          item.shippingRevenue -
          item.discountAllocated -
          item.refundAllocated,
        0,
      );
      const cost = items.reduce((sum, item) => {
        return (
          sum +
          item.productCost +
          item.shippingCost +
          item.paymentFee +
          item.adCost +
          item.appFee
        );
      }, 0);
      const profit = items.reduce((sum, item) => sum + item.profit, 0);

      return {
        id: order.id,
        orderCode: order.orderCode,
        shopifyOrderId: order.shopifyOrderId,
        teeinblueOrderId: order.teeinblueOrderId,
        orderDate: order.orderDate,
        currency: order.currency,
        revenue: this.roundNumber(revenue),
        cost: this.roundNumber(cost),
        profit: this.roundNumber(profit),
        missingSupplierSkuCount: order.items.filter((item) => !item.supplierSku)
          .length,
        missingCostCount: items.filter((item) => item.missingCost).length,
        items,
      };
    });
  }

  private matchedShopifyTeeinblueItemExistsSql(): string {
    return `EXISTS (
      SELECT 1
      FROM order_items matched_items
      WHERE matched_items.order_id = "order"."id"
        AND matched_items.raw_shopify IS NOT NULL
        AND matched_items.raw_teeinblue IS NOT NULL
    )`;
  }

  private toPnlItemResponse(
    item: OrderItem,
    pnl?: PnlItem,
  ): PnlItemResponseDto {
    return {
      orderItemId: item.id,
      supplierCostId: pnl?.supplierCostId ?? undefined,
      title: item.title,
      supplierSku: item.supplierSku,
      quantity: item.quantity,
      revenue: Number(pnl?.revenue ?? 0),
      shippingRevenue: Number(pnl?.shippingRevenue ?? 0),
      discountAllocated: Number(pnl?.discountAllocated ?? 0),
      refundAllocated: Number(pnl?.refundAllocated ?? 0),
      productCost: Number(pnl?.productCost ?? 0),
      shippingCost: Number(pnl?.shippingCost ?? 0),
      paymentFee: Number(pnl?.paymentFee ?? 0),
      adCost: Number(pnl?.adCost ?? 0),
      appFee: Number(pnl?.appFee ?? 0),
      profit: Number(pnl?.profit ?? 0),
      missingCost: Boolean(pnl?.missingCost),
    };
  }

  private async buildPnlAuditResponses(
    orders: Order[],
  ): Promise<PnlAuditOrderResponseDto[]> {
    const itemIds = orders.flatMap((order) =>
      order.items.map((item) => item.id),
    );
    const pnlItems = itemIds.length
      ? await this.pnlItemRepository.find({
          where: { orderItemId: In(itemIds) },
        })
      : [];
    const pnlByItemId = new Map(pnlItems.map((pnl) => [pnl.orderItemId, pnl]));

    return orders.map((order) => {
      const sortedItems = [...order.items].sort(
        (left, right) => left.id - right.id,
      );
      const items = sortedItems.map((item) =>
        this.toPnlAuditItemResponse(item, pnlByItemId.get(item.id)),
      );
      const missingSupplierSkuCount = items.filter(
        (item) => item.missingSupplierSku,
      ).length;
      const missingCostCount = items.filter((item) => item.missingCost).length;
      const missingPnlCount = sortedItems.filter(
        (item) => !pnlByItemId.has(item.id),
      ).length;
      const mappedItemCount = items.filter((item) =>
        Boolean(item.supplierSku),
      ).length;
      const totalRevenue = items.reduce((sum, item) => {
        return (
          sum +
          item.revenue +
          item.shippingRevenue -
          item.discountAllocated -
          item.refundAllocated
        );
      }, 0);
      const totalCost = items.reduce((sum, item) => {
        return (
          sum +
          item.productCost +
          item.shippingCost +
          item.adCost +
          item.paymentFee +
          item.appFee
        );
      }, 0);
      const profit = items.reduce((sum, item) => sum + item.profit, 0);
      const status = this.resolveAuditStatus(
        order,
        missingSupplierSkuCount,
        missingCostCount,
        missingPnlCount,
      );

      return {
        orderId: order.id,
        orderCode: order.orderCode,
        orderName: order.orderName,
        orderDate: order.orderDate,
        shopifyOrderId: order.shopifyOrderId,
        teeinblueOrderId: order.teeinblueOrderId,
        financialStatus: order.financialStatus,
        fulfillmentStatus: order.fulfillmentStatus,
        currency: order.currency,
        itemCount: items.length,
        mappedItemCount,
        missingSupplierSkuCount,
        missingCostCount,
        missingPnlCount,
        totalRevenue: this.roundNumber(totalRevenue),
        totalCost: this.roundNumber(totalCost),
        profit: this.roundNumber(profit),
        status,
        items,
      };
    });
  }

  private toPnlAuditItemResponse(
    item: OrderItem,
    pnl?: PnlItem,
  ): PnlAuditItemResponseDto {
    const supplierSku = item.supplierSku ?? undefined;
    const missingSupplierSku = !supplierSku;
    const missingCost = Boolean(
      supplierSku && (!pnl || pnl.missingCost || !pnl.supplierCostId),
    );

    return {
      orderItemId: item.id,
      shopifyLineItemId: item.shopifyLineItemId ?? undefined,
      teeinblueLineItemId: item.teeinblueLineItemId ?? undefined,
      title: item.title ?? undefined,
      shopifySku: item.shopifySku ?? undefined,
      teeinblueSku: item.teeinblueSku ?? undefined,
      platformSku: item.platformSku ?? undefined,
      supplierSku,
      supplierCostId: pnl?.supplierCostId ?? undefined,
      quantity: item.quantity,
      price: Number(item.price ?? 0),
      revenue: Number(pnl?.revenue ?? 0),
      shippingRevenue: Number(pnl?.shippingRevenue ?? 0),
      discountAllocated: Number(pnl?.discountAllocated ?? 0),
      refundAllocated: Number(pnl?.refundAllocated ?? 0),
      productCost: Number(pnl?.productCost ?? 0),
      shippingCost: Number(pnl?.shippingCost ?? 0),
      adCost: Number(pnl?.adCost ?? 0),
      paymentFee: Number(pnl?.paymentFee ?? 0),
      appFee: Number(pnl?.appFee ?? 0),
      profit: Number(pnl?.profit ?? 0),
      missingSupplierSku,
      missingCost,
      hasShopifyRaw: Boolean(item.rawShopify),
      hasTeeinblueRaw: Boolean(item.rawTeeinblue),
      color: item.color ?? undefined,
      size: item.size ?? undefined,
      designUrl: item.designUrl ?? undefined,
      thumbnailUrl: item.thumbnailUrl ?? undefined,
    };
  }

  private resolveAuditStatus(
    order: Order,
    missingSupplierSkuCount: number,
    missingCostCount: number,
    missingPnlCount: number,
  ): PnlAuditStatus {
    if (missingSupplierSkuCount > 0) return "missing_mapping";
    if (missingCostCount > 0) return "missing_cost";
    if (missingPnlCount > 0 || !order.teeinblueOrderId) return "partial";
    return "ok";
  }

  private async upsertManualSupplierCost(
    item: OrderItem,
    dto: ManualMapPnlItemDto,
    supplierSku: string,
  ): Promise<void> {
    const supplierName =
      this.truncate(this.cleanString(dto.supplierName) ?? "Manual", 100) ??
      "Manual";
    const productType =
      this.truncate(
        this.cleanString(dto.productType) ?? "Manual P&L Override",
        255,
      ) ?? "Manual P&L Override";
    const color = this.truncate(
      this.cleanString(dto.color) ?? item.color ?? undefined,
      100,
    );
    const size = this.truncate(
      this.cleanString(dto.size) ?? item.size ?? undefined,
      100,
    );
    const currency =
      this.truncate(
        this.cleanString(dto.currency) ?? item.order?.currency ?? "USD",
        10,
      ) ?? "USD";
    const effectiveFrom =
      dto.effectiveFrom?.split("T")[0] ?? this.toDateOnly(item.order.orderDate);
    const sourceKey = this.buildSupplierCostSourceKey({
      supplierName,
      supplierSku,
      productType,
      color,
      size,
    });
    const versionKey = `${sourceKey}|${effectiveFrom}`;

    let cost = await this.supplierCostRepository.findOne({
      where: { versionKey },
    });
    if (!cost) {
      cost = this.supplierCostRepository.create({
        sourceKey,
        versionKey,
        supplierSku,
        supplierName,
        productType,
        color,
        size,
        baseCost: dto.baseCost ?? 0,
        shippingCost: dto.shippingCost ?? 0,
        additionalShippingCost: dto.additionalShippingCost ?? 0,
        currency,
        effectiveFrom,
        effectiveTo: null,
        active: true,
        rawSource: {
          source: "pnl_audit_manual_map",
          orderItemId: item.id,
          orderId: item.orderId,
        },
      });
    } else {
      Object.assign(cost, {
        supplierSku,
        supplierName,
        productType,
        color,
        size,
        baseCost: dto.baseCost ?? cost.baseCost,
        shippingCost: dto.shippingCost ?? cost.shippingCost,
        additionalShippingCost:
          dto.additionalShippingCost ?? cost.additionalShippingCost,
        currency,
        active: true,
        rawSource: {
          ...(cost.rawSource ?? {}),
          source: "pnl_audit_manual_map",
          orderItemId: item.id,
          orderId: item.orderId,
        },
      });
    }

    await this.supplierCostRepository.save(cost);
  }

  private calculateOrderShippingCosts(
    assignments: ItemCostAssignment[],
  ): Map<number, Decimal> {
    const shippingByItemId = new Map<number, Decimal>();
    const groups = new Map<string, ItemCostAssignment[]>();

    for (const assignment of assignments) {
      shippingByItemId.set(assignment.item.id, new Decimal(0));
      if (!assignment.cost || assignment.item.quantity <= 0) continue;

      const groupKey = this.shippingGroupKey(assignment.cost);
      const currentGroup = groups.get(groupKey) ?? [];
      currentGroup.push(assignment);
      groups.set(groupKey, currentGroup);
    }

    for (const group of groups.values()) {
      const sortedGroup = [...group].sort((left, right) => {
        return this.money(right.cost?.shippingCost)
          .minus(this.money(left.cost?.shippingCost))
          .toNumber();
      });
      let firstUnitAssigned = false;

      for (const assignment of sortedGroup) {
        const cost = assignment.cost;
        if (!cost) continue;

        const quantity = assignment.item.quantity;
        const firstItemCost = this.money(cost.shippingCost);
        const additionalItemCost = this.money(cost.additionalShippingCost);
        let shippingCost = new Decimal(0);

        if (!firstUnitAssigned) {
          shippingCost = firstItemCost.plus(
            additionalItemCost.mul(Math.max(quantity - 1, 0)),
          );
          firstUnitAssigned = true;
        } else {
          shippingCost = additionalItemCost.mul(quantity);
        }

        shippingByItemId.set(assignment.item.id, shippingCost);
      }
    }

    return shippingByItemId;
  }

  private shippingGroupKey(cost: SupplierSkuCost): string {
    return [cost.supplierName, cost.currency]
      .filter(Boolean)
      .join("|")
      .toLowerCase();
  }

  private async findBestSupplierCost(
    item: OrderItem,
    orderDate: string,
  ): Promise<SupplierSkuCost | null> {
    if (!item.supplierSku) return null;

    const query = this.supplierCostRepository
      .createQueryBuilder("cost")
      .where("cost.supplierSku = :supplierSku", {
        supplierSku: item.supplierSku,
      })
      .andWhere("cost.effectiveFrom <= :orderDate", { orderDate })
      .andWhere(
        "(cost.effectiveTo IS NULL OR cost.effectiveTo >= :orderDate)",
        { orderDate },
      );

    if (item.color || item.size) {
      query
        .orderBy(
          `CASE
          WHEN (:color != '' AND cost.color = :color) AND (:size != '' AND cost.size = :size) THEN 0
          WHEN (:size != '' AND cost.size = :size) THEN 1
          WHEN (:color != '' AND cost.color = :color) THEN 2
          ELSE 3
        END`,
          "ASC",
        )
        .setParameters({
          color: item.color ?? "",
          size: item.size ?? "",
        })
        .addOrderBy("cost.effectiveFrom", "DESC")
        .addOrderBy("cost.id", "DESC");
    } else {
      query.orderBy("cost.effectiveFrom", "DESC").addOrderBy("cost.id", "DESC");
    }

    return query.getOne();
  }

  private buildSupplierCostSourceKey(input: {
    supplierName?: string;
    supplierSku?: string;
    productType?: string;
    color?: string;
    size?: string;
  }): string {
    return [
      input.supplierName,
      input.supplierSku,
      input.productType,
      input.color,
      input.size,
    ]
      .map((value) => (value ?? "").toString().trim().toLowerCase())
      .join("|");
  }

  private cleanString(value?: string | null): string | undefined {
    const trimmed = value?.trim();
    return trimmed || undefined;
  }

  private truncate(
    value: string | undefined,
    maxLength: number,
  ): string | undefined {
    return value ? value.slice(0, maxLength) : undefined;
  }

  private toDateOnly(value: Date | string): string {
    if (value instanceof Date) {
      const year = value.getFullYear();
      const month = String(value.getMonth() + 1).padStart(2, "0");
      const day = String(value.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }
    return value.split("T")[0];
  }

  private money(value: unknown): Decimal {
    if (value === null || value === undefined || value === "")
      return new Decimal(0);
    return new Decimal(String(value));
  }

  private toNumber(value: Decimal): number {
    return Number(value.toDecimalPlaces(2).toString());
  }

  private percent(part: Decimal, total: Decimal): number {
    if (total.lte(0)) return 0;
    return this.toNumber(part.div(total).mul(100));
  }

  private roundNumber(value: number): number {
    return Number(new Decimal(value).toDecimalPlaces(2).toString());
  }
}
