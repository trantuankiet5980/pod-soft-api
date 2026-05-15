import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ThrottlerModule } from "@nestjs/throttler";
import { ScheduleModule } from "@nestjs/schedule";
import configuration from "./config/configuration";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { TasksModule } from "./modules/tasks/tasks.module";
import { PlatformsModule } from "./modules/platforms/platforms.module";
import { OrdersModule } from "./modules/orders/orders.module";
import { AccountsModule } from "./modules/accounts/accounts.module";
import { CashFlowModule } from "./modules/cash-flow/cash-flow.module";
import { ImportHistoryModule } from "./modules/import-history/import-history.module";

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    ThrottlerModule.forRoot([
      {
        name: "default",
        ttl: 60000,
        limit: 100,
      },
    ]),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: "postgres",
        url: configService.get<string>("database.url"),
        autoLoadEntities: true,
        synchronize: true, // Set to true to apply entity changes
        logging: process.env.NODE_ENV === "development",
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
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
