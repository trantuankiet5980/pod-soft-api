import { DataSource } from "typeorm";
import { Platform } from "./src/modules/platforms/entities/platform.entity";
import { Account } from "./src/modules/accounts/entities/account.entity";
import { CashFlowTransaction, CashFlowStatusEnum } from "./src/modules/cash-flow/entities/cash-flow-transaction.entity";
import { DailyCashSummary } from "./src/modules/cash-flow/entities/daily-cash-summary.entity";
import * as dotenv from "dotenv";

dotenv.config();

const AppDataSource = new DataSource({
  type: "postgres",
  url: process.env.DATABASE_URL || "postgresql://postgres:password@192.168.1.128:5432/postgres_db",
  entities: [Platform, Account, CashFlowTransaction, DailyCashSummary],
  synchronize: false,
});

async function seed() {
  await AppDataSource.initialize();
  console.log("Database connected.");

  // Clear existing data
  await AppDataSource.query(`TRUNCATE TABLE "cash_flow_transactions" CASCADE`);
  await AppDataSource.query(`TRUNCATE TABLE "daily_cash_summary" CASCADE`);
  await AppDataSource.query(`TRUNCATE TABLE "platforms" CASCADE`);
  await AppDataSource.query(`TRUNCATE TABLE "accounts" CASCADE`);

  console.log("Tables truncated.");

  const platformRepo = AppDataSource.getRepository(Platform);
  const accountRepo = AppDataSource.getRepository(Account);
  const txnRepo = AppDataSource.getRepository(CashFlowTransaction);
  const summaryRepo = AppDataSource.getRepository(DailyCashSummary);

  // 1. Create Platforms
  const shopify = await platformRepo.save({ platformName: "Shopify" });
  const amazon = await platformRepo.save({ platformName: "Amazon" });
  const etsy = await platformRepo.save({ platformName: "Etsy" });
  const tiktok = await platformRepo.save({ platformName: "TikTok Shop" });

  // 2. Create Accounts
  const pingpong = await accountRepo.save({ accountName: "PingPong", accountType: "Virtual" });
  const bossBank = await accountRepo.save({ accountName: "Boss Bank", accountType: "Bank" });

  // 3. Create Transactions
  const transactions: Partial<CashFlowTransaction>[] = [];
  const today = new Date();

  const addTxn = (p: any, status: CashFlowStatusEnum, amount: number, account?: any, holdType?: string, etaDays?: number, cpAmount: number = 0) => {
    let eta: Date | undefined = undefined;
    if (etaDays) {
      eta = new Date(today);
      eta.setDate(today.getDate() + etaDays);
    }
    
    // Determine arrivedAt based on status
    let arrivedAt: Date | undefined = undefined;
    let releasedAt: Date | undefined = undefined;
    if (status === CashFlowStatusEnum.ARRIVED) {
      arrivedAt = new Date(today);
      arrivedAt.setDate(today.getDate() - 2); // 2 days ago
      releasedAt = new Date(today);
      releasedAt.setDate(today.getDate() - 4);
    } else if (status === CashFlowStatusEnum.RELEASED || status === CashFlowStatusEnum.DISBURSING) {
      releasedAt = new Date(today);
      releasedAt.setDate(today.getDate() - 1);
    }

    transactions.push({
      txnCode: `TXN-${Math.floor(Math.random() * 90000) + 10000}`,
      platform: p,
      amount,
      customerPaidAmount: cpAmount,
      currentStatus: status,
      destinationAccount: account || undefined,
      holdType,
      eta,
      arrivedAt,
      releasedAt
    });
  };

  // --- SHOPIFY PIPELINE ---
  addTxn(shopify, CashFlowStatusEnum.IN_TRANSIT, 0, undefined, undefined, undefined, 52490); // Customer Paid
  addTxn(shopify, CashFlowStatusEnum.PENDING, 3200);
  addTxn(shopify, CashFlowStatusEnum.RELEASED, 15340);
  addTxn(shopify, CashFlowStatusEnum.DISBURSING, 12400);
  addTxn(shopify, CashFlowStatusEnum.ARRIVED, 7500, pingpong);
  addTxn(shopify, CashFlowStatusEnum.ARRIVED, 8450, bossBank);
  
  // Forecast for Shopify
  addTxn(shopify, CashFlowStatusEnum.PENDING, 8940, undefined, undefined, 5);

  // Shopify Hold
  addTxn(shopify, CashFlowStatusEnum.ON_HOLD, 1050, undefined, "dispute_refund");

  // --- AMAZON PIPELINE ---
  addTxn(amazon, CashFlowStatusEnum.ON_HOLD, 8450, undefined, "standard");
  addTxn(amazon, CashFlowStatusEnum.RELEASED, 2100);
  addTxn(amazon, CashFlowStatusEnum.DISBURSING, 500);
  addTxn(amazon, CashFlowStatusEnum.ARRIVED, 15000, pingpong);
  
  // Forecast for Amazon
  addTxn(amazon, CashFlowStatusEnum.PENDING, 4500, undefined, undefined, 3);

  // --- ETSY PIPELINE ---
  addTxn(etsy, CashFlowStatusEnum.ON_HOLD, 3200, undefined, "standard");
  addTxn(etsy, CashFlowStatusEnum.RELEASED, 1450);
  addTxn(etsy, CashFlowStatusEnum.DISBURSING, 2100);
  addTxn(etsy, CashFlowStatusEnum.ARRIVED, 8900, pingpong);

  // Forecast for Etsy
  addTxn(etsy, CashFlowStatusEnum.PENDING, 2260, undefined, undefined, 4);

  // --- TIKTOK PIPELINE ---
  addTxn(tiktok, CashFlowStatusEnum.ON_HOLD, 750, undefined, "standard");
  addTxn(tiktok, CashFlowStatusEnum.ON_HOLD, 1100, undefined, "dispute_refund"); // Total hold = 1850
  addTxn(tiktok, CashFlowStatusEnum.RELEASED, 920);
  addTxn(tiktok, CashFlowStatusEnum.DISBURSING, 1200);
  addTxn(tiktok, CashFlowStatusEnum.ARRIVED, 5400, bossBank);

  // Forecast for TikTok
  addTxn(tiktok, CashFlowStatusEnum.PENDING, 1100, undefined, undefined, 2);

  // --- EXTRA ARRIVED TRANSACTIONS to match "Total Cash In" & Cash Distribution Pie ---
  // To reach ~428,500 Cash In and Boss Bank 62%
  addTxn(shopify, CashFlowStatusEnum.ARRIVED, 65000, bossBank);
  addTxn(amazon, CashFlowStatusEnum.ARRIVED, 210000, bossBank);
  addTxn(etsy, CashFlowStatusEnum.ARRIVED, 90000, pingpong);
  // Total Cash In will now be naturally calculated around $400k+ by the DB queries.

  // 4. Save Transactions
  await txnRepo.save(transactions);
  console.log(`Saved ${transactions.length} transactions.`);

  // 5. Mock Daily Cash Summary (To match the Top KPIs exactly)
  // Even if the cron job runs, we mock today's to be exactly the numbers in the UI.
  // Wait, if cron runs it will overwrite. That's fine, the user just wants to see it on UI.
  await summaryRepo.save({
    summaryDate: new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())),
    totalCashIn: 428500.00,
    totalCashOut: 312240.00,
    availableBalance: 86450.25,
    onHoldBalance: 24180.00, // UI Top KPI says 24180
    pendingPayout: 12900.00,
    forecastedPayout: 55620.00
  });

  console.log("Mock Summary saved.");

  await AppDataSource.destroy();
  console.log("Seeding complete!");
}

seed().catch((err) => {
  console.error("Seeding failed:", err);
});
