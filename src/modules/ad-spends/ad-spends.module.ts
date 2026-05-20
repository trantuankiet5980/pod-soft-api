import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from '../orders/entities/order.entity';
import { PnlItem } from '../pnl/entities/pnl-item.entity';
import { PnlModule } from '../pnl/pnl.module';
import { AdSpendService } from './ad-spend.service';
import { AdSpendsController } from './ad-spends.controller';
import { AdSpend } from './entities/ad-spend.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AdSpend, Order, PnlItem]), PnlModule],
  controllers: [AdSpendsController],
  providers: [AdSpendService],
  exports: [AdSpendService],
})
export class AdSpendsModule {}
