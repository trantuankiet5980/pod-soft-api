import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { OrdersModule } from "../orders/orders.module";
import { PnlModule } from "../pnl/pnl.module";
import { SupplierSkuCost } from "./entities/supplier-sku-cost.entity";
import { SupplierCostService } from "./supplier-cost.service";
import { SupplierCostsController } from "./supplier-costs.controller";
import { SuppliersController } from "./suppliers.controller";

@Module({
  imports: [
    TypeOrmModule.forFeature([SupplierSkuCost]),
    OrdersModule,
    PnlModule,
  ],
  controllers: [SupplierCostsController, SuppliersController],
  providers: [SupplierCostService],
  exports: [SupplierCostService],
})
export class SuppliersModule {}
