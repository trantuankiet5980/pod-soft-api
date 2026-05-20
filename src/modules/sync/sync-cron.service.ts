import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Cron } from "@nestjs/schedule";
import { SyncService } from "./sync.service";

@Injectable()
export class SyncCronService {
  private readonly logger = new Logger(SyncCronService.name);

  constructor(
    private readonly syncService: SyncService,
    private readonly configService: ConfigService,
  ) {}

  @Cron("*/10 * * * *")
  async syncTeeinblueEveryTenMinutes(): Promise<void> {
    if (!this.isCronEnabled()) return;
    try {
      const result = await this.syncService.syncTeeinblue();
      this.logger.log(`Teeinblue cron synced: ${JSON.stringify(result)}`);
    } catch (error) {
      this.logger.error(
        "Teeinblue cron failed",
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  @Cron("*/45 * * * *")
  async syncShopifyBackup(): Promise<void> {
    if (!this.isCronEnabled()) return;
    try {
      const result = await this.syncService.syncShopify();
      this.logger.log(`Shopify backup cron synced: ${JSON.stringify(result)}`);
    } catch (error) {
      this.logger.error(
        "Shopify backup cron failed",
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  @Cron("0 2 * * *")
  async reconcileDaily(): Promise<void> {
    if (!this.isCronEnabled()) return;
    try {
      const result = await this.syncService.fullReconcile(7);
      this.logger.log(`Daily reconcile synced: ${JSON.stringify(result)}`);
    } catch (error) {
      this.logger.error(
        "Daily reconcile failed",
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  private isCronEnabled(): boolean {
    return this.configService.get<boolean>("sync.cronEnabled") ?? true;
  }
}
