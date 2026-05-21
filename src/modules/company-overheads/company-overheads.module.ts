import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Order } from "../orders/entities/order.entity";
import { PnlItem } from "../pnl/entities/pnl-item.entity";
import { PnlModule } from "../pnl/pnl.module";
import { CompanyOverheadService } from "./company-overhead.service";
import { CompanyOverheadsController } from "./company-overheads.controller";
import { CompanyOverhead } from "./entities/company-overhead.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([CompanyOverhead, Order, PnlItem]),
    PnlModule,
  ],
  controllers: [CompanyOverheadsController],
  providers: [CompanyOverheadService],
  exports: [CompanyOverheadService],
})
export class CompanyOverheadsModule {}
