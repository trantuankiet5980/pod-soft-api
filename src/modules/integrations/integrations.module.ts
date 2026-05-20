import { Module } from "@nestjs/common";
import { ApiRetryService } from "./common/api-retry.service";
import { ShopifyService } from "./shopify/shopify.service";
import { TeeinblueService } from "./teeinblue/teeinblue.service";

@Module({
  providers: [ApiRetryService, ShopifyService, TeeinblueService],
  exports: [ApiRetryService, ShopifyService, TeeinblueService],
})
export class IntegrationsModule {}
