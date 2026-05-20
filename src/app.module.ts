import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import configuration from './config/configuration';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { TasksModule } from './modules/tasks/tasks.module';
import { PlatformsModule } from './modules/platforms/platforms.module';
import { OrdersModule } from './modules/orders/orders.module';
import { AccountsModule } from './modules/accounts/accounts.module';
import { CashFlowModule } from './modules/cash-flow/cash-flow.module';
import { ImportHistoryModule } from './modules/import-history/import-history.module';
import { IntegrationsModule } from './modules/integrations/integrations.module';
import { PnlModule } from './modules/pnl/pnl.module';
import { SuppliersModule } from './modules/suppliers/suppliers.module';
import { SupplierImportModule } from './modules/supplier-import/supplier-import.module';
import { SyncModule } from './modules/sync/sync.module';
import { AdSpendsModule } from './modules/ad-spends/ad-spends.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    ThrottlerModule.forRoot([{
      name: 'default',
      ttl: 60000,
      limit: 100,
    }]),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.get<string>('database.url'),
        autoLoadEntities: true,
        synchronize: false, // Use migrations
        logging: process.env.NODE_ENV === 'development',
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    UsersModule,
    TasksModule,
    PlatformsModule,
    OrdersModule,
    AccountsModule,
    CashFlowModule,
    ImportHistoryModule,
    IntegrationsModule,
    PnlModule,
    SuppliersModule,
    SupplierImportModule,
    SyncModule,
    AdSpendsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
