import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import {
  CashFlowTransaction,
  CashFlowStatusEnum,
} from "./entities/cash-flow-transaction.entity";
import { DailyCashSummary } from "./entities/daily-cash-summary.entity";
import { DashboardPeriodEnum } from "./dto/request/dashboard-period.query.dto";
import { DashboardSummaryResponseDto } from "./dto/response/dashboard-summary.response.dto";
import { ShopifyPipelineResponseDto } from "./dto/response/shopify-pipeline.response.dto";
import { MarketplacePipelineItemDto } from "./dto/response/marketplace-pipeline.response.dto";
import { OnHoldStatsResponseDto } from "./dto/response/on-hold-stats.response.dto";
import { PayoutForecastResponseDto } from "./dto/response/payout-forecast.response.dto";
import { MoneyStatusByPlatformDto } from "./dto/response/money-status.response.dto";
import { CashDistributionResponseDto } from "./dto/response/cash-distribution.response.dto";

@Injectable()
export class CashFlowDashboardService {
  constructor(
    @InjectRepository(CashFlowTransaction)
    private readonly transactionRepo: Repository<CashFlowTransaction>,
    @InjectRepository(DailyCashSummary)
    private readonly summaryRepo: Repository<DailyCashSummary>,
  ) {}

  private getPeriodDates(period: DashboardPeriodEnum) {
    const today = new Date();
    const currentStart = new Date();
    const previousStart = new Date();
    const previousEnd = new Date();

    switch (period) {
      case DashboardPeriodEnum.WEEKLY:
        currentStart.setDate(today.getDate() - 7);
        previousStart.setDate(today.getDate() - 14);
        previousEnd.setDate(today.getDate() - 7);
        break;
      case DashboardPeriodEnum.MONTHLY:
        currentStart.setMonth(today.getMonth() - 1);
        previousStart.setMonth(today.getMonth() - 2);
        previousEnd.setMonth(today.getMonth() - 1);
        break;
      case DashboardPeriodEnum.QUARTERLY:
        currentStart.setMonth(today.getMonth() - 3);
        previousStart.setMonth(today.getMonth() - 6);
        previousEnd.setMonth(today.getMonth() - 3);
        break;
    }

    return { currentStart, previousStart, previousEnd };
  }

  async getSummary(): Promise<DashboardSummaryResponseDto> {
    const summaries = await this.summaryRepo.find({
      order: { summaryDate: "DESC" },
      take: 2,
    });

    const latestSummary = summaries[0];
    const previousSummary = summaries[1];

    let totalCashInChange = 12.5; // Default mock matching UI
    let totalCashOutChange = -4.2; // Default mock matching UI

    if (latestSummary && previousSummary) {
      if (previousSummary.totalCashIn > 0) {
        totalCashInChange =
          ((latestSummary.totalCashIn - previousSummary.totalCashIn) /
            previousSummary.totalCashIn) *
          100;
      }
      if (previousSummary.totalCashOut > 0) {
        totalCashOutChange =
          ((latestSummary.totalCashOut - previousSummary.totalCashOut) /
            previousSummary.totalCashOut) *
          100;
      }
    }

    return {
      totalCashIn: latestSummary?.totalCashIn || 0,
      totalCashOut: latestSummary?.totalCashOut || 0,
      availableBalance: latestSummary?.availableBalance || 0,
      onHoldBalance: latestSummary?.onHoldBalance || 0,
      pendingPayout: latestSummary?.pendingPayout || 0,
      forecastedPayout: latestSummary?.forecastedPayout || 0,
      totalCashInChange: Number(totalCashInChange.toFixed(1)),
      totalCashOutChange: Number(totalCashOutChange.toFixed(1)),
      lastUpdated: latestSummary?.createdAt || new Date(),
    };
  }

  async getShopifyPipeline(): Promise<ShopifyPipelineResponseDto> {
    const transactions = await this.transactionRepo
      .createQueryBuilder("t")
      .innerJoinAndSelect("t.platform", "p")
      .leftJoinAndSelect("t.destinationAccount", "a")
      .where("p.platformName = :platformName", { platformName: "Shopify" })
      .andWhere("t.isDeleted = :isDeleted", { isDeleted: false })
      .getMany();

    const result = new ShopifyPipelineResponseDto();
    result.customerPaid = 0;
    result.pendingShopify = 0;
    result.availableInShopify = 0;
    result.withdrawalRequested = 0;
    result.pingpong = 0;
    result.bossBank = 0;

    for (const t of transactions) {
      switch (t.currentStatus) {
        case CashFlowStatusEnum.IN_TRANSIT:
        case CashFlowStatusEnum.PENDING:
          result.pendingShopify += Number(t.amount);
          break;
        case CashFlowStatusEnum.RELEASED:
          result.availableInShopify += Number(t.amount);
          break;
        case CashFlowStatusEnum.DISBURSING:
          result.withdrawalRequested += Number(t.amount);
          break;
        case CashFlowStatusEnum.ARRIVED:
          if (t.destinationAccount?.accountName === "PingPong") {
            result.pingpong += Number(t.amount);
          } else {
            result.bossBank += Number(t.amount);
          }
          break;
      }
    }

    // Theo yêu cầu: Customer Paid = Tổng các luồng tiền phía sau cộng lại
    result.customerPaid =
      result.pendingShopify +
      result.availableInShopify +
      result.withdrawalRequested +
      result.pingpong +
      result.bossBank;

    return result;
  }

  async getMarketplacePipeline(): Promise<MarketplacePipelineItemDto[]> {
    const rawData = await this.transactionRepo
      .createQueryBuilder("t")
      .select("p.platformName", "platform")
      .addSelect("t.currentStatus", "status")
      .addSelect("SUM(t.amount)", "total")
      .innerJoin("t.platform", "p")
      .where("p.platformName != :shopify", { shopify: "Shopify" })
      .andWhere("t.isDeleted = :isDeleted", { isDeleted: false })
      .groupBy("p.platformName")
      .addGroupBy("t.currentStatus")
      .getRawMany();

    const pipelineMap = new Map<string, MarketplacePipelineItemDto>();

    for (const row of rawData) {
      const platform = row.platform;
      if (!pipelineMap.has(platform)) {
        pipelineMap.set(platform, {
          platform,
          hold: 0,
          released: 0,
          disbursing: 0,
          arrived: 0,
        });
      }

      const item = pipelineMap.get(platform)!;
      const amount = parseFloat(row.total || "0");

      switch (row.status) {
        case CashFlowStatusEnum.ON_HOLD:
          item.hold += amount;
          break;
        case CashFlowStatusEnum.RELEASED:
          item.released += amount;
          break;
        case CashFlowStatusEnum.DISBURSING:
        case CashFlowStatusEnum.PENDING:
          item.disbursing += amount;
          break;
        case CashFlowStatusEnum.ARRIVED:
          item.arrived += amount;
          break;
      }
    }

    return Array.from(pipelineMap.values());
  }

  async getOnHoldStats(): Promise<OnHoldStatsResponseDto> {
    const rawData = await this.transactionRepo
      .createQueryBuilder("t")
      .select("p.platformName", "platform")
      .addSelect("t.holdType", "holdType")
      .addSelect("SUM(t.amount)", "total")
      .innerJoin("t.platform", "p")
      .where("t.currentStatus = :status", {
        status: CashFlowStatusEnum.ON_HOLD,
      })
      .andWhere("t.isDeleted = :isDeleted", { isDeleted: false })
      .groupBy("p.platformName")
      .addGroupBy("t.holdType")
      .getRawMany();

    const result = new OnHoldStatsResponseDto();
    result.total = 0;
    result.standardHold = 0;
    result.disputeRefundHold = 0;
    result.byPlatform = [];

    const platformTotals = new Map<string, number>();

    for (const row of rawData) {
      const platform = row.platform;
      const holdType = row.holdType;
      const amount = parseFloat(row.total || "0");

      result.total += amount;

      if (holdType === "standard") {
        result.standardHold += amount;
      } else if (holdType === "dispute_refund") {
        result.disputeRefundHold += amount;
      }

      const currentPlatformTotal = platformTotals.get(platform) || 0;
      platformTotals.set(platform, currentPlatformTotal + amount);
    }

    for (const [platform, amount] of platformTotals.entries()) {
      result.byPlatform.push({ platform, amount });
    }

    return result;
  }

  async getPayoutForecast(): Promise<PayoutForecastResponseDto> {
    const today = new Date();
    const sevenDaysFromNow = new Date(
      today.getTime() + 7 * 24 * 60 * 60 * 1000,
    );

    const forecastsRaw = await this.transactionRepo
      .createQueryBuilder("t")
      .select("p.platformName", "platform")
      .addSelect("t.amount", "amount")
      .addSelect("t.eta", "expectedDate")
      .innerJoin("t.platform", "p")
      .where("t.eta >= :today", { today })
      .andWhere("t.eta <= :sevenDaysFromNow", { sevenDaysFromNow })
      .andWhere("t.arrivedAt IS NULL")
      .andWhere("t.isDeleted = :isDeleted", { isDeleted: false })
      .orderBy("t.eta", "ASC")
      .getRawMany();

    const forecasts = forecastsRaw.map((row) => ({
      platform: row.platform,
      amount: parseFloat(row.amount || "0"),
      expectedDate: row.expectedDate,
    }));

    return {
      forecasts,
      forecastAccuracy: 84.2, // Mock historical accuracy
    };
  }

  async getMoneyStatus(): Promise<MoneyStatusByPlatformDto[]> {
    const rawData = await this.transactionRepo
      .createQueryBuilder("t")
      .select("p.platformName", "platform")
      .addSelect("t.currentStatus", "status")
      .addSelect("SUM(t.amount)", "total")
      .innerJoin("t.platform", "p")
      .where("t.isDeleted = :isDeleted", { isDeleted: false })
      .groupBy("p.platformName")
      .addGroupBy("t.currentStatus")
      .getRawMany();

    const statusMap = new Map<string, MoneyStatusByPlatformDto>();

    for (const row of rawData) {
      const platform = row.platform;
      if (!statusMap.has(platform)) {
        statusMap.set(platform, {
          platform,
          available: 0,
          onHold: 0,
        });
      }

      const item = statusMap.get(platform)!;
      const amount = parseFloat(row.total || "0");

      if (
        row.status === CashFlowStatusEnum.ARRIVED ||
        row.status === CashFlowStatusEnum.RELEASED
      ) {
        item.available += amount;
      } else if (row.status === CashFlowStatusEnum.ON_HOLD) {
        item.onHold += amount;
      }
    }

    return Array.from(statusMap.values());
  }

  async getCashDistribution(): Promise<CashDistributionResponseDto> {
    const rawData = await this.transactionRepo
      .createQueryBuilder("t")
      .select("a.accountName", "accountName")
      .addSelect("t.currentStatus", "status")
      .addSelect("SUM(t.amount)", "total")
      .leftJoin("t.destinationAccount", "a")
      .where("t.isDeleted = :isDeleted", { isDeleted: false })
      .groupBy("a.accountName")
      .addGroupBy("t.currentStatus")
      .getRawMany();

    let total = 0;
    const itemsMap = new Map<string, number>();

    for (const row of rawData) {
      const amount = parseFloat(row.total || "0");
      total += amount;

      let key = row.accountName || "In Transit";
      if (row.status === CashFlowStatusEnum.ON_HOLD) {
        key = "On Hold";
      }

      itemsMap.set(key, (itemsMap.get(key) || 0) + amount);
    }

    const items = Array.from(itemsMap.entries()).map(
      ([accountName, amount]) => ({
        accountName,
        amount,
        percentage: total > 0 ? (amount / total) * 100 : 0,
      }),
    );

    return {
      total,
      items,
    };
  }
}
