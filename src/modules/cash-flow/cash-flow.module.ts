import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CashFlowService } from "./cash-flow.service";
import { CashFlowTransactionsController } from "./cash-flow-transactions.controller";
import { CashFlowDashboardController } from "./cash-flow-dashboard.controller";
import { CashFlowTransaction } from "./entities/cash-flow-transaction.entity";
import { DailyCashSummary } from "./entities/daily-cash-summary.entity";
import { OrderFinance } from "../orders/entities/order-finance.entity";
import { CashFlowSummaryService } from "./cash-flow-summary.service";
import { CashFlowDashboardService } from "./cash-flow-dashboard.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CashFlowTransaction,
      DailyCashSummary,
      OrderFinance,
    ]),
  ],
  controllers: [CashFlowTransactionsController, CashFlowDashboardController],
  providers: [
    CashFlowService,
    CashFlowSummaryService,
    CashFlowDashboardService,
  ],
  exports: [CashFlowService, CashFlowSummaryService],
})
export class CashFlowModule {}
