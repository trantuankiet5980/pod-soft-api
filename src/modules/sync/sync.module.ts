import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { IntegrationsModule } from "../integrations/integrations.module";
import { OrdersModule } from "../orders/orders.module";
import { PnlModule } from "../pnl/pnl.module";
import { SyncRequest } from "./entities/sync-request.entity";
import { SyncState } from "./entities/sync-state.entity";
import { SyncController } from "./sync.controller";
import { SyncService } from "./sync.service";
import { WebhooksController } from "./webhooks.controller";

@Module({
  imports: [
    TypeOrmModule.forFeature([SyncState, SyncRequest]),
    IntegrationsModule,
    OrdersModule,
    PnlModule,
  ],
  controllers: [SyncController, WebhooksController],
  providers: [SyncService],
  exports: [SyncService],
})
export class SyncModule {}
