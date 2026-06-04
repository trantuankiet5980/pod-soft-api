import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { DashboardController } from "./dashboard.controller";
import { DashboardService } from "./dashboard.service";
import { DashboardDailyMetric } from "./entities/dashboard-daily-metric.entity";

@Module({
  imports: [TypeOrmModule.forFeature([DashboardDailyMetric])],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}
