import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { ScheduleModule } from "@nestjs/schedule";
import { ThrottlerModule } from "@nestjs/throttler";
import { TypeOrmModule } from "@nestjs/typeorm";
import { MongooseModule } from "@nestjs/mongoose";
import configuration from "./config/configuration";
import { AccountsModule } from "./modules/accounts/accounts.module";
import { AdSpendsModule } from "./modules/ad-spends/ad-spends.module";
import { AuthModule } from "./modules/auth/auth.module";
import { CashFlowModule } from "./modules/cash-flow/cash-flow.module";
import { CompanyOverheadsModule } from "./modules/company-overheads/company-overheads.module";
import { ImportHistoryModule } from "./modules/import-history/import-history.module";
import { IntegrationsModule } from "./modules/integrations/integrations.module";
import { LayoutConfigModule } from "./modules/layout-config/layout-config.module";
import { NavItemsModule } from "./modules/nav-items/nav-items.module";
import { OrdersModule } from "./modules/orders/orders.module";
import { PlatformsModule } from "./modules/platforms/platforms.module";
import { PnlModule } from "./modules/pnl/pnl.module";
import { SupplierImportModule } from "./modules/supplier-import/supplier-import.module";
import { SuppliersModule } from "./modules/suppliers/suppliers.module";
import { SyncModule } from "./modules/sync/sync.module";
import { TasksModule } from "./modules/tasks/tasks.module";
import { TrelloModule } from "./modules/trello/trello.module";
import { UsersModule } from "./modules/users/users.module";
import { TeamsModule } from "./modules/teams/teams.module";
import { AssetsModule } from "./modules/assets/assets.module";
import { CronJobsModule } from "./modules/cron-jobs/cron-jobs.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";
import { AuthorizationModule } from "./modules/authorization/authorization.module";
import { SystemLogsModule } from "./modules/system-logs/system-logs.module";
import { PrintingHousesModule } from "./modules/printing-houses/printing-houses.module";
import { CsrfMiddleware } from "./common/middlewares/csrf.middleware";
import { EmployeesModule } from "./modules/employees/employees.module";
import { ContractsModule } from "./modules/contracts/contracts.module";
import { LeaveTypesModule } from './modules/leave-types/leave-types.module';
import { ApprovalWorkflowsModule } from './modules/approval-workflows/approval-workflows.module';
import { ReportsModule } from './modules/reports/reports.module';
import { FinanceDocumentTypesModule } from './modules/finance-document-types/finance-document-types.module';
import { FinanceDocumentsModule } from './modules/finance-documents/finance-documents.module';
import { PositionsModule } from './modules/positions/positions.module';
import { CloudinaryModule } from './modules/cloudinary/cloudinary.module';
import { ChatModule } from './modules/chat/chat.module';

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
        synchronize: false, // Schema managed by migrations — do NOT enable in production
        logging: process.env.NODE_ENV === "development",
      }),
      inject: [ConfigService],
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('mongodb.uri'),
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
    LayoutConfigModule,
    PnlModule,
    SuppliersModule,
    SupplierImportModule,
    SyncModule,
    AdSpendsModule,
    TeamsModule,
    TrelloModule,
    CompanyOverheadsModule,
    AssetsModule,
    DashboardModule,
    CronJobsModule,
    AuthorizationModule,
    NavItemsModule,
    SystemLogsModule,
    PrintingHousesModule,
    EmployeesModule,
    ContractsModule,
    LeaveTypesModule,
    ApprovalWorkflowsModule,
    ReportsModule,
    FinanceDocumentTypesModule,
    FinanceDocumentsModule,
    PositionsModule,
    CloudinaryModule,
    ChatModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CsrfMiddleware).forRoutes("*");
  }
}
