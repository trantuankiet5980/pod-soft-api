import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CronWork } from "./entities/cron-work.entity";
import { CronJobsService } from "./cron-jobs.service";
import { SyncModule } from "../sync/sync.module";
import { CashFlowModule } from "../cash-flow/cash-flow.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([CronWork]),
    SyncModule,
    CashFlowModule,
  ],
  providers: [CronJobsService],
  exports: [CronJobsService],
})
export class CronJobsModule {}
