import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { OrderItem } from "../orders/entities/order-item.entity";
import { Order } from "../orders/entities/order.entity";
import { SupplierSkuCost } from "../suppliers/entities/supplier-sku-cost.entity";
import { PnlItem } from "./entities/pnl-item.entity";
import { PnlController } from "./pnl.controller";
import { PnlService } from "./pnl.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderItem, PnlItem, SupplierSkuCost]),
  ],
  controllers: [PnlController],
  providers: [PnlService],
  exports: [PnlService],
})
export class PnlModule {}
