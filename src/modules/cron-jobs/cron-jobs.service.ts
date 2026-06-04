import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Cron } from "@nestjs/schedule";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";
import * as cronParser from "cron-parser";
import * as fs from "fs";
import * as path from "path";
import { CronWork, CronWorkStatus } from "./entities/cron-work.entity";
import { SyncService } from "../sync/sync.service";
import { CashFlowSummaryService } from "../cash-flow/cash-flow-summary.service";
import { DashboardService } from "../dashboard/dashboard.service";

@Injectable()
export class CronJobsService {
  private readonly logger = new Logger(CronJobsService.name);

  constructor(
    @InjectRepository(CronWork)
    private readonly cronWorkRepo: Repository<CronWork>,
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
    private readonly syncService: SyncService,
    private readonly cashFlowSummaryService: CashFlowSummaryService,
    private readonly dashboardService: DashboardService,
  ) {}

  @Cron("*/5 * * * *")
  async handleSchedulerTick(): Promise<void> {
    if (!this.isCronEnabled()) {
      this.logger.log("Scheduler tick skipped because cron is disabled globally.");
      return;
    }

    this.logger.log("Starting scheduler tick...");
    try {
      // Fetch due works and transition them to RUNNING atomically inside the same transaction
      const worksToRun = await this.dataSource.transaction(async (manager) => {
        const repo = manager.getRepository(CronWork);
        const dueWorks = await repo.createQueryBuilder("work")
          .where("work.next_run_at <= :now", { now: new Date() })
          .andWhere("work.status != :running", { running: CronWorkStatus.RUNNING })
          .andWhere("work.deletedAt IS NULL")
          .setLock("pessimistic_write")
          .setOnLocked("skip_locked")
          .getMany();

        if (dueWorks.length === 0) {
          return [];
        }

        // Transition status to RUNNING for all due works inside this transaction
        const lockedWorks: CronWork[] = [];
        for (const work of dueWorks) {
          work.status = CronWorkStatus.RUNNING;
          work.lastRunAt = new Date();
          work.runCount += 1;
          work.lastErrorMessage = null;
          work.lastErrorStack = null;
          const savedWork = await repo.save(work);
          lockedWorks.push(savedWork);
        }

        return lockedWorks;
      });

      if (worksToRun.length === 0) {
        this.logger.log("No due works found in this tick.");
        return;
      }

      this.logger.log(`Locked and starting execution for ${worksToRun.length} due works.`);

      // 2. Trigger each work asynchronously (Fire-and-forget)
      for (const work of worksToRun) {
        this.executeWorkAsynchronously(work.id).catch((err) => {
          this.logger.error(
            `Unhandled error executing work ID ${work.id}`,
            err instanceof Error ? err.stack : String(err),
          );
        });
      }
    } catch (error) {
      this.logger.error(
        "Failed to run scheduler tick",
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  async executeWorkAsynchronously(workId: number): Promise<void> {
    const work = await this.cronWorkRepo.findOne({ where: { id: workId } });
    if (!work) {
      return;
    }

    const startTime = Date.now();
    this.logger.log(`Executing work "${work.name}" (Run #${work.runCount})...`);

    try {
      // Dispatch and execute the long-running logic outside of database transactions
      await this.dispatchWork(work.name);

      // Success: update status to COMPLETED
      await this.dataSource.transaction(async (manager) => {
        const repo = manager.getRepository(CronWork);
        const activeWork = await repo.findOneOrFail({ where: { id: workId } });

        activeWork.status = CronWorkStatus.COMPLETED;
        activeWork.retryCount = 0;

        // Calculate next run date
        if (activeWork.maxRuns !== null && activeWork.runCount >= activeWork.maxRuns) {
          activeWork.nextRunAt = null;
          this.logger.log(
            `Work "${activeWork.name}" reached max runs (${activeWork.maxRuns}). Next run scheduled: NONE.`,
          );
        } else {
          activeWork.nextRunAt = this.calculateNextRun(activeWork.cronExpression);
          this.logger.log(
            `Work "${activeWork.name}" completed successfully in ${Date.now() - startTime}ms. Next run: ${activeWork.nextRunAt?.toISOString()}`,
          );
        }

        await repo.save(activeWork);
      });
    } catch (executionError: any) {
      this.logger.error(
        `Work "${work.name}" failed`,
        executionError instanceof Error ? executionError.stack : String(executionError),
      );

      // Failure: update status to FAILED and handle retry / backoff
      try {
        await this.dataSource.transaction(async (manager) => {
          const repo = manager.getRepository(CronWork);
          const activeWork = await repo.findOneOrFail({ where: { id: workId } });

          activeWork.status = CronWorkStatus.FAILED;
          activeWork.retryCount += 1;
          activeWork.lastErrorMessage =
            executionError instanceof Error ? executionError.message : String(executionError);
          activeWork.lastErrorStack =
            executionError instanceof Error ? executionError.stack ?? null : null;

          if (activeWork.retryCount < activeWork.maxRetries) {
            // Apply retry backoff: retryCount * 5 minutes delay
            const delayMinutes = activeWork.retryCount * 5;
            const nextRun = new Date();
            nextRun.setMinutes(nextRun.getMinutes() + delayMinutes);
            activeWork.nextRunAt = nextRun;
            this.logger.warn(
              `Work "${activeWork.name}" failed. Retry #${activeWork.retryCount}/${activeWork.maxRetries} scheduled in ${delayMinutes} minutes (${nextRun.toISOString()})`,
            );
          } else {
            // Reached max retries: disable/stop scheduled runs
            activeWork.nextRunAt = null;
            this.logger.error(
              `Work "${activeWork.name}" failed and reached max retries (${activeWork.maxRetries}). Next run scheduled: NONE.`,
            );
          }

          await repo.save(activeWork);
        });
      } catch (saveError) {
        this.logger.error(
          `Failed to save error status for work ID ${workId}`,
          saveError instanceof Error ? saveError.stack : String(saveError),
        );
      }
    }
  }

  private async dispatchWork(name: string): Promise<void> {
    switch (name) {
      case "sync-teeinblue":
        await this.syncService.syncTeeinblue();
        break;
      case "sync-shopify":
        await this.syncService.syncShopify();
        break;
      case "reconcile-daily":
        await this.syncService.fullReconcile(7);
        break;
      case "cash-flow-summary":
        await this.cashFlowSummaryService.calculateDailySummary();
        break;
      case "dashboard-daily-metrics":
        await this.dashboardService.refreshRecentDashboardMetrics(
          this.getDashboardRefreshDays(),
        );
        break;
      case "db-backup":
        await this.backupDatabase();
        break;
      default:
        throw new Error(`Unknown cron work dispatcher name: "${name}"`);
    }
  }

  private async backupDatabase(): Promise<void> {
    this.logger.log("Starting full database backup...");

    try {
      // Get all tables in public schema
      const tablesQuery = await this.dataSource.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      `);

      const backupData: Record<string, any[]> = {};

      for (const row of tablesQuery) {
        const tableName = row.table_name;
        // Skip migrations table to keep backups clean
        if (tableName === "migrations") {
          continue;
        }
        
        const records = await this.dataSource.query(`SELECT * FROM "${tableName}"`);
        backupData[tableName] = records;
      }

      const backupDir = path.join(process.cwd(), "backups");
      if (!fs.existsSync(backupDir)) {
        fs.mkdirSync(backupDir, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const backupFilePath = path.join(backupDir, `backup-${timestamp}.json`);

      fs.writeFileSync(
        backupFilePath,
        JSON.stringify(
          {
            timestamp: new Date().toISOString(),
            tables: backupData,
          },
          null,
          2,
        ),
        "utf8",
      );

      this.logger.log(`Full database backup successfully saved to: ${backupFilePath}`);
    } catch (backupError) {
      this.logger.error("Failed to perform database backup", backupError instanceof Error ? backupError.stack : String(backupError));
      throw backupError;
    }
  }

  private calculateNextRun(expression: string): Date {
    try {
      const interval = cronParser.parseExpression(expression, { currentDate: new Date() });
      return interval.next().toDate();
    } catch (parserError) {
      this.logger.error(`Failed to parse cron expression "${expression}"`, parserError);
      // Default fallback: 1 hour from now if expression is somehow invalid
      const fallback = new Date();
      fallback.setHours(fallback.getHours() + 1);
      return fallback;
    }
  }

  private isCronEnabled(): boolean {
    return this.configService.get<boolean>("sync.cronEnabled") ?? true;
  }

  private getDashboardRefreshDays(): number {
    const days = this.configService.get<number>("dashboard.refreshDays") ?? 30;
    if (!Number.isFinite(days)) return 30;
    return Math.min(Math.max(Math.trunc(days), 1), 3650);
  }
}
