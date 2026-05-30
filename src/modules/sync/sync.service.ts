import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { LessThanOrEqual, Repository } from "typeorm";
import { mapWithConcurrency } from "../integrations/common/concurrency-limit.util";
import { ShopifyService } from "../integrations/shopify/shopify.service";
import { TeeinblueOrder } from "../integrations/teeinblue/teeinblue.types";
import { TeeinblueService } from "../integrations/teeinblue/teeinblue.service";
import { OrdersService } from "../orders/orders.service";
import { PnlService } from "../pnl/pnl.service";
import {
  SyncRequest,
  SyncRequestStatus,
  SyncRequestType,
} from "./entities/sync-request.entity";
import { SyncState } from "./entities/sync-state.entity";

const SHOPIFY_BACKUP_STATE = "shopify_backup";
const TEEINBLUE_STATE = "teeinblue_list";
const PNL_SETTLED_FINANCIAL_STATUSES = [
  "paid",
  "partially_paid",
  "partially_refunded",
];

export interface ShopifySyncSummary {
  synced: number;
  enqueuedTeeinblue: number;
  skippedTeeinblue: number;
}

export interface TeeinblueSyncSummary {
  listed: number;
  detailed: number;
  pendingProcessed: number;
}

export interface FullReconcileSummary {
  shopify: ShopifySyncSummary;
  teeinblue: TeeinblueSyncSummary;
}

interface ReconcileRangeOptions {
  startDate: Date;
  endDate: Date;
  mode: "created" | "updated";
}

@Injectable()
export class SyncService {
  // Optional sync queue lookups intentionally do not throw NotFoundException.
  private readonly logger = new Logger(SyncService.name);

  constructor(
    private readonly shopifyService: ShopifyService,
    private readonly teeinblueService: TeeinblueService,
    private readonly ordersService: OrdersService,
    private readonly pnlService: PnlService,
    private readonly configService: ConfigService,
    @InjectRepository(SyncState)
    private readonly syncStateRepository: Repository<SyncState>,
    @InjectRepository(SyncRequest)
    private readonly syncRequestRepository: Repository<SyncRequest>,
  ) {}

  async syncShopify(updatedAtMin?: Date): Promise<ShopifySyncSummary> {
    const fallbackUpdatedAtMin =
      updatedAtMin ?? (await this.getBackupUpdatedAtMin());
    const orders = await this.shopifyService.listOrders({
      updatedAtMin: fallbackUpdatedAtMin,
    });
    const result = await this.importShopifyOrders(orders);

    await this.updateSyncState(SHOPIFY_BACKUP_STATE, new Date(), null);
    return result;
  }

  private async importShopifyOrders(
    orders: Awaited<ReturnType<ShopifyService["listOrders"]>>,
  ): Promise<ShopifySyncSummary> {
    let synced = 0;
    let enqueuedTeeinblue = 0;
    let skippedTeeinblue = 0;

    for (const shopifyOrder of orders) {
      const normalized = this.shopifyService.normalizeOrder(shopifyOrder);
      const order = await this.ordersService.upsertShopifyOrder(normalized);
      synced += 1;

      if (!this.isPnlEligibleShopifyOrder(normalized)) {
        skippedTeeinblue += 1;
        continue;
      }

      await this.pnlService.recalculateOrder(order.id);
      if (normalized.shopifyOrderId) {
        await this.enqueueTeeinblueSync(normalized.shopifyOrderId);
        enqueuedTeeinblue += 1;
      }
    }

    return { synced, enqueuedTeeinblue, skippedTeeinblue };
  }

  async syncShopifyOrder(shopifyOrderId: string): Promise<{
    orderId?: number;
    synced: boolean;
    enqueuedTeeinblue: boolean;
    skippedReason?: string;
  }> {
    const shopifyOrder =
      await this.shopifyService.getOrderDetail(shopifyOrderId);
    const normalized = this.shopifyService.normalizeOrder(shopifyOrder);
    const order = await this.ordersService.upsertShopifyOrder(normalized);
    const skippedReason = this.getPnlIneligibleReason(normalized);
    if (skippedReason) {
      return {
        orderId: order.id,
        synced: true,
        enqueuedTeeinblue: false,
        skippedReason,
      };
    }

    await this.pnlService.recalculateOrder(order.id);
    await this.enqueueTeeinblueSync(shopifyOrderId);
    return { orderId: order.id, synced: true, enqueuedTeeinblue: true };
  }

  async syncTeeinblue(): Promise<TeeinblueSyncSummary> {
    const summaries = await this.teeinblueService.listOrders(50);
    const detailConcurrency =
      this.configService.get<number>("teeinblue.detailConcurrency") ?? 3;
    const detailTargets: TeeinblueOrder[] = [];

    for (const summary of summaries) {
      if (await this.shouldFetchTeeinblueDetail(summary)) {
        detailTargets.push(summary);
      }
    }

    await mapWithConcurrency(
      detailTargets,
      detailConcurrency,
      async (summary) => {
        await this.syncTeeinblueOrder(String(summary.id));
      },
    );

    const pendingProcessed = await this.processPendingTeeinblueRequests();
    await this.updateSyncState(TEEINBLUE_STATE, new Date(), null);

    return {
      listed: summaries.length,
      detailed: detailTargets.length,
      pendingProcessed,
    };
  }

  async syncTeeinblueOrder(
    teeinblueOrderId: string,
  ): Promise<{ orderId?: number; skipped?: boolean; skippedReason?: string }> {
    const detail = await this.teeinblueService.getOrderDetail(teeinblueOrderId);
    if (this.isTestTeeinblueOrder(detail)) {
      return { skipped: true, skippedReason: "teeinblue_test_order" };
    }

    const normalized = this.teeinblueService.normalizeOrder(detail);
    if (!normalized.shopifyOrderId) {
      return { skipped: true, skippedReason: "missing_shopify_order_id" };
    }

    const localOrder = await this.ordersService.findByShopifyOrderId(
      normalized.shopifyOrderId,
    );
    if (!localOrder) {
      return { skipped: true, skippedReason: "shopify_order_not_synced" };
    }
    const skippedReason = this.getPnlIneligibleReason(localOrder);
    if (skippedReason) {
      return { skipped: true, skippedReason };
    }

    const order = await this.ordersService.applyTeeinblueOrder(normalized);
    await this.pnlService.recalculateOrder(order.id);
    return { orderId: order.id };
  }

  async syncTeeinblueForShopifyOrder(
    shopifyOrderId: string,
    enqueueIfMissing = true,
  ): Promise<{ orderId?: number; matched: boolean }> {
    const summaries = await this.teeinblueService.listOrders(50);
    const matched = summaries.find((summary) => {
      return (
        String(summary.platform_order_id) === shopifyOrderId &&
        !this.isTestTeeinblueOrder(summary)
      );
    });
    if (!matched) {
      if (enqueueIfMissing) await this.enqueueTeeinblueSync(shopifyOrderId);
      return { matched: false };
    }

    const result = await this.syncTeeinblueOrder(String(matched.id));
    await this.markRequestsDone(shopifyOrderId);
    return { ...result, matched: true };
  }

  async enqueueTeeinblueSync(shopifyOrderId: string): Promise<void> {
    const existing = await this.syncRequestRepository.findOne({
      where: {
        type: SyncRequestType.TEEINBLUE_ORDER,
        shopifyOrderId,
        status: SyncRequestStatus.PENDING,
      },
    });
    if (existing) return;

    await this.syncRequestRepository.save(
      this.syncRequestRepository.create({
        type: SyncRequestType.TEEINBLUE_ORDER,
        shopifyOrderId,
        status: SyncRequestStatus.PENDING,
        nextRunAt: new Date(),
        payload: { shopifyOrderId },
      }),
    );
  }

  async fullReconcile(days = 7): Promise<FullReconcileSummary> {
    const updatedAtMin = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const shopify = await this.syncShopify(updatedAtMin);
    const teeinblue = await this.syncTeeinblue();
    return { shopify, teeinblue };
  }

  async reconcileRange(
    options: ReconcileRangeOptions,
  ): Promise<FullReconcileSummary> {
    const shopifyOrders =
      options.mode === "updated"
        ? await this.shopifyService.listOrders({
            updatedAtMin: options.startDate,
            updatedAtMax: options.endDate,
          })
        : await this.shopifyService.listOrders({
            createdAtMin: options.startDate,
            createdAtMax: options.endDate,
          });
    const shopify = await this.importShopifyOrders(shopifyOrders);
    const teeinblue = await this.syncTeeinblue();
    return { shopify, teeinblue };
  }

  private async shouldFetchTeeinblueDetail(
    summary: TeeinblueOrder,
  ): Promise<boolean> {
    const shopifyOrderId = summary.platform_order_id
      ? String(summary.platform_order_id)
      : undefined;
    const teeinblueOrderId = String(summary.id);
    const order = shopifyOrderId
      ? await this.ordersService.findByShopifyOrderId(shopifyOrderId)
      : await this.ordersService.findByTeeinblueOrderId(teeinblueOrderId);

    if (!order) return false;
    if (this.getPnlIneligibleReason(order)) return false;
    if (!order.teeinblueOrderId) return true;
    if (!order.lastTeeinblueSyncAt) return true;
    return order.items?.some((item) => !item.supplierSku) ?? true;
  }

  private isPnlEligibleShopifyOrder(order: {
    financialStatus?: string;
    rawShopify?: Record<string, unknown>;
  }): boolean {
    return !this.getPnlIneligibleReason(order);
  }

  private getPnlIneligibleReason(order: {
    financialStatus?: string;
    totalPrice?: number;
    refundTotal?: number;
    rawShopify?: Record<string, unknown>;
    items?: Array<unknown>;
  }): string | undefined {
    const raw = order.rawShopify ?? {};
    const financialStatus = order.financialStatus?.toLowerCase();
    const sourceName = String(raw.source_name ?? "").toLowerCase();
    const tags = String(raw.tags ?? "").toLowerCase();
    const note = String(raw.note ?? "").toLowerCase();
    const totalPrice = this.toNumber(raw.total_price ?? order.totalPrice);
    const refundTotal =
      this.getShopifyRefundTotal(raw) || this.toNumber(order.refundTotal);
    const lineItems = Array.isArray(raw.line_items)
      ? raw.line_items
      : order.items;

    if (!raw || Object.keys(raw).length === 0) return "shopify_not_verified";
    if (!PNL_SETTLED_FINANCIAL_STATUSES.includes(financialStatus ?? "")) {
      return financialStatus
        ? `financial_${financialStatus}`
        : "missing_financial_status";
    }
    if (raw.cancelled_at) return "cancelled";
    if (raw.test === true || raw.test === "true") return "shopify_test_order";
    if (this.hasInternalTestMarker(tags) || this.hasInternalTestMarker(note))
      return "tag_or_note_test";
    if (sourceName.includes("draft")) return "draft_order";
    if (sourceName.includes("manual")) return "manual_source_order";
    if (totalPrice <= 0) return "zero_total";
    if (refundTotal > 0 && refundTotal >= totalPrice) return "full_refund";
    if (!Array.isArray(lineItems) || lineItems.length === 0)
      return "missing_line_items";

    return undefined;
  }

  private isTestTeeinblueOrder(order: TeeinblueOrder): boolean {
    const raw = order as unknown as Record<string, unknown>;
    const orderName = String(order.order_name ?? "").toLowerCase();
    const note = String(raw.note ?? "").toLowerCase();
    const status = String(raw.status ?? "").toLowerCase();

    return (
      raw.test_order === true ||
      raw.test_order === "true" ||
      this.hasInternalTestMarker(orderName) ||
      this.hasInternalTestMarker(note) ||
      status === "test"
    );
  }

  private hasInternalTestMarker(value: string): boolean {
    return ["test", "fake", "internal"].some((marker) =>
      value.includes(marker),
    );
  }

  private getShopifyRefundTotal(raw: Record<string, unknown>): number {
    const refunds = Array.isArray(raw.refunds)
      ? (raw.refunds as Array<Record<string, unknown>>)
      : [];
    return refunds.reduce((refundSum, refund) => {
      const transactions = Array.isArray(refund.transactions)
        ? (refund.transactions as Array<Record<string, unknown>>)
        : [];
      const transactionTotal = transactions.reduce(
        (sum, transaction) => sum + this.toNumber(transaction.amount),
        0,
      );
      if (transactionTotal > 0) return refundSum + transactionTotal;

      const refundLineItems = Array.isArray(refund.refund_line_items)
        ? (refund.refund_line_items as Array<Record<string, unknown>>)
        : [];
      const lineTotal = refundLineItems.reduce((sum, line) => {
        return (
          sum + this.toNumber(line.subtotal) + this.toNumber(line.total_tax)
        );
      }, 0);
      return refundSum + lineTotal;
    }, 0);
  }

  private toNumber(value: unknown): number {
    if (value === null || value === undefined || value === "") return 0;
    const parsed = Number(String(value).replace(/[$,]/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private async processPendingTeeinblueRequests(limit = 25): Promise<number> {
    const requests = await this.syncRequestRepository.find({
      where: {
        type: SyncRequestType.TEEINBLUE_ORDER,
        status: SyncRequestStatus.PENDING,
        nextRunAt: LessThanOrEqual(new Date()),
      },
      order: { createdAt: "ASC" },
      take: limit,
    });

    let processed = 0;
    for (const request of requests) {
      try {
        request.status = SyncRequestStatus.PROCESSING;
        await this.syncRequestRepository.save(request);
        if (request.teeinblueOrderId) {
          await this.syncTeeinblueOrder(request.teeinblueOrderId);
        } else if (request.shopifyOrderId) {
          const localOrder = await this.ordersService.findByShopifyOrderId(
            request.shopifyOrderId,
          );
          const skippedReason = localOrder
            ? this.getPnlIneligibleReason(localOrder)
            : undefined;
          if (skippedReason) {
            request.payload = { ...(request.payload ?? {}), skippedReason };
          } else {
            const result = await this.syncTeeinblueForShopifyOrder(
              request.shopifyOrderId,
              false,
            );
            if (!result.matched) {
              throw new Error(
                `Teeinblue order for Shopify order ${request.shopifyOrderId} was not found yet`,
              );
            }
          }
        }
        request.status = SyncRequestStatus.DONE;
        request.lastError = null;
        processed += 1;
      } catch (error) {
        request.retryCount += 1;
        request.status =
          request.retryCount >= 5
            ? SyncRequestStatus.FAILED
            : SyncRequestStatus.PENDING;
        request.nextRunAt = new Date(
          Date.now() + Math.min(60, 2 ** request.retryCount) * 60 * 1000,
        );
        request.lastError =
          error instanceof Error ? error.message : String(error);
        this.logger.warn(
          `Teeinblue sync request ${request.id} failed: ${request.lastError}`,
        );
      }
      await this.syncRequestRepository.save(request);
    }

    return processed;
  }

  private async markRequestsDone(shopifyOrderId: string): Promise<void> {
    await this.syncRequestRepository.update(
      {
        shopifyOrderId,
        type: SyncRequestType.TEEINBLUE_ORDER,
        status: SyncRequestStatus.PENDING,
      },
      { status: SyncRequestStatus.DONE, lastError: null },
    );
  }

  private async getBackupUpdatedAtMin(): Promise<Date> {
    const state = await this.syncStateRepository.findOne({
      where: { key: SHOPIFY_BACKUP_STATE },
    });
    const lastSyncedAt = state?.lastSyncedAt
      ? new Date(state.lastSyncedAt)
      : new Date(Date.now() - 24 * 60 * 60 * 1000);
    return new Date(lastSyncedAt.getTime() - 60 * 60 * 1000);
  }

  private async updateSyncState(
    key: string,
    lastSyncedAt: Date,
    lastError: string | null,
  ): Promise<void> {
    let state = await this.syncStateRepository.findOne({ where: { key } });
    if (!state) state = this.syncStateRepository.create({ key });
    Object.assign(state, { lastSyncedAt, lastError });
    await this.syncStateRepository.save(state);
  }
}
