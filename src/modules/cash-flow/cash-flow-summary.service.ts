import { Injectable, Logger } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import {
  CashFlowTransaction,
  CashFlowStatusEnum,
} from "./entities/cash-flow-transaction.entity";
import { DailyCashSummary } from "./entities/daily-cash-summary.entity";
import { OrderFinance } from "../orders/entities/order-finance.entity";

@Injectable()
export class CashFlowSummaryService {
  private readonly logger = new Logger(CashFlowSummaryService.name);

  constructor(
    @InjectRepository(CashFlowTransaction)
    private readonly transactionRepo: Repository<CashFlowTransaction>,
    @InjectRepository(DailyCashSummary)
    private readonly summaryRepo: Repository<DailyCashSummary>,
    @InjectRepository(OrderFinance)
    private readonly orderFinanceRepo: Repository<OrderFinance>,
  ) {}

  // The user requested every 2 hours
  @Cron("0 */2 * * *")
  async handleCron() {
    await this.calculateDailySummary();
  }

  async calculateDailySummary() {
    this.logger.log("Starting daily cash summary calculation...");
    const startTime = Date.now();

    try {
      const today = new Date();
      // Set to beginning of today for the summary record
      const summaryDate = new Date(
        Date.UTC(
          today.getUTCFullYear(),
          today.getUTCMonth(),
          today.getUTCDate(),
        ),
      );

      // Calculate start and end of current month for total_cash_in and total_cash_out
      const startOfMonth = new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1),
      );
      const endOfMonth = new Date(
        Date.UTC(
          today.getUTCFullYear(),
          today.getUTCMonth() + 1,
          0,
          23,
          59,
          59,
          999,
        ),
      );

      // 1. Total Cash In: sum of arrived transactions in current month
      const totalCashInResult = await this.transactionRepo
        .createQueryBuilder("t")
        .select("SUM(t.amount)", "total")
        .where("t.isDeleted = :isDeleted", { isDeleted: false })
        .andWhere("t.arrivedAt >= :startOfMonth", { startOfMonth })
        .andWhere("t.arrivedAt <= :endOfMonth", { endOfMonth })
        .getRawOne();
      const totalCashIn = parseFloat(totalCashInResult?.total || "0");

      // 2. Total Cash Out: sum of base+ads+shipping+other from order_finances
      const totalCashOutResult = await this.orderFinanceRepo
        .createQueryBuilder("f")
        .select(
          "SUM(f.baseCost + f.adsCost + f.shippingCost + f.otherCost)",
          "total",
        )
        .innerJoin("f.order", "o")
        .where("o.isDeleted = :isDeleted", { isDeleted: false })
        .andWhere("o.orderDate >= :startOfMonth", { startOfMonth })
        .andWhere("o.orderDate <= :endOfMonth", { endOfMonth })
        .getRawOne();
      const totalCashOut = parseFloat(totalCashOutResult?.total || "0");

      // 3. Available Balance = In - Out
      const availableBalance = totalCashIn - totalCashOut;

      // 4. On-hold Balance: current_status = 'on_hold'
      const onHoldResult = await this.transactionRepo
        .createQueryBuilder("t")
        .select("SUM(t.amount)", "total")
        .where("t.isDeleted = :isDeleted", { isDeleted: false })
        .andWhere("t.currentStatus = :status", {
          status: CashFlowStatusEnum.ON_HOLD,
        })
        .getRawOne();
      const onHoldBalance = parseFloat(onHoldResult?.total || "0");

      // 5. Pending Payout: current_status in ('in_transit', 'pending', 'released', 'disbursing')
      const pendingResult = await this.transactionRepo
        .createQueryBuilder("t")
        .select("SUM(t.amount)", "total")
        .where("t.isDeleted = :isDeleted", { isDeleted: false })
        .andWhere("t.currentStatus IN (:...statuses)", {
          statuses: [
            CashFlowStatusEnum.IN_TRANSIT,
            CashFlowStatusEnum.PENDING,
            CashFlowStatusEnum.DISBURSING,
            CashFlowStatusEnum.RELEASED,
          ],
        })
        .getRawOne();
      const pendingPayout = parseFloat(pendingResult?.total || "0");

      // 6. Forecasted Payout: eta <= now + 7 days AND arrived_at IS NULL
      const sevenDaysFromNow = new Date(
        today.getTime() + 7 * 24 * 60 * 60 * 1000,
      );
      const forecastResult = await this.transactionRepo
        .createQueryBuilder("t")
        .select("SUM(t.amount)", "total")
        .where("t.isDeleted = :isDeleted", { isDeleted: false })
        .andWhere("t.eta <= :sevenDays", { sevenDays: sevenDaysFromNow })
        .andWhere("t.arrivedAt IS NULL")
        .getRawOne();
      const forecastedPayout = parseFloat(forecastResult?.total || "0");

      // 7. Upsert DailyCashSummary
      let summary = await this.summaryRepo.findOne({ where: { summaryDate } });
      if (!summary) {
        summary = this.summaryRepo.create({ summaryDate });
      }

      summary.totalCashIn = totalCashIn;
      summary.totalCashOut = totalCashOut;
      summary.availableBalance = availableBalance;
      summary.onHoldBalance = onHoldBalance;
      summary.pendingPayout = pendingPayout;
      summary.forecastedPayout = forecastedPayout;

      await this.summaryRepo.save(summary);

      const executionTimeMs = Date.now() - startTime;
      this.logger.log(
        `Daily cash summary updated successfully for ${summaryDate.toISOString().split("T")[0]} in ${executionTimeMs}ms`,
      );

      return {
        message: "Summary calculated successfully",
        summaryDate: summaryDate.toISOString().split("T")[0],
        executionTimeMs,
      };
    } catch (error) {
      this.logger.error(
        "Failed to calculate daily cash summary",
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }
}
