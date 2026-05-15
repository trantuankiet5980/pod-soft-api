import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CashFlowService } from "./cash-flow.service";
import { CashFlowController } from "./cash-flow.controller";
import { CashFlowStatus } from "./entities/cash-flow-status.entity";

@Module({
  imports: [TypeOrmModule.forFeature([CashFlowStatus])],
  controllers: [CashFlowController],
  providers: [CashFlowService],
  exports: [CashFlowService],
})
export class CashFlowModule {}
