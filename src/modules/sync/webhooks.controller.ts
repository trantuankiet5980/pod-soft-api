import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Post,
  Req,
  UnauthorizedException,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ConfigService } from "@nestjs/config";
import { createHmac, timingSafeEqual } from "crypto";
import { Request } from "express";
import { Public } from "../../common/decorators/public.decorator";
import { SyncService } from "./sync.service";

type RawRequest = Request & { rawBody?: Buffer };

@ApiTags("shopify-webhooks")
@ApiBearerAuth()
@Public()
@Controller("webhooks/shopify")
export class WebhooksController {
  constructor(
    private readonly syncService: SyncService,
    private readonly configService: ConfigService,
  ) {}

  @Post("orders-create")
  @ApiOperation({ summary: "Shopify orders/create webhook" })
  ordersCreate(
    @Body() payload: Record<string, unknown>,
    @Req() request: RawRequest,
    @Headers("x-shopify-hmac-sha256") hmac?: string,
  ) {
    return this.handleWebhook(payload, request, hmac);
  }

  @Post("orders-updated")
  @ApiOperation({ summary: "Shopify orders/updated webhook" })
  ordersUpdated(
    @Body() payload: Record<string, unknown>,
    @Req() request: RawRequest,
    @Headers("x-shopify-hmac-sha256") hmac?: string,
  ) {
    return this.handleWebhook(payload, request, hmac);
  }

  @Post("orders-cancelled")
  @ApiOperation({ summary: "Shopify orders/cancelled webhook" })
  ordersCancelled(
    @Body() payload: Record<string, unknown>,
    @Req() request: RawRequest,
    @Headers("x-shopify-hmac-sha256") hmac?: string,
  ) {
    return this.handleWebhook(payload, request, hmac);
  }

  @Post("refunds-create")
  @ApiOperation({ summary: "Shopify refunds/create webhook" })
  refundsCreate(
    @Body() payload: Record<string, unknown>,
    @Req() request: RawRequest,
    @Headers("x-shopify-hmac-sha256") hmac?: string,
  ) {
    return this.handleWebhook(payload, request, hmac);
  }

  @Post("fulfillments-create")
  @ApiOperation({ summary: "Shopify fulfillments/create webhook" })
  fulfillmentsCreate(
    @Body() payload: Record<string, unknown>,
    @Req() request: RawRequest,
    @Headers("x-shopify-hmac-sha256") hmac?: string,
  ) {
    return this.handleWebhook(payload, request, hmac);
  }

  private async handleWebhook(
    payload: Record<string, unknown>,
    request: RawRequest,
    hmac?: string,
  ) {
    this.verifyHmac(request, hmac);
    const shopifyOrderId = this.extractShopifyOrderId(payload);
    const result = await this.syncService.syncShopifyOrder(shopifyOrderId);
    return { ok: true, shopifyOrderId, ...result };
  }

  private extractShopifyOrderId(payload: Record<string, unknown>): string {
    const id = payload.id ?? payload.order_id;
    if (!id)
      throw new BadRequestException(
        "Webhook payload does not contain Shopify order id",
      );
    return String(id);
  }

  private verifyHmac(request: RawRequest, hmac?: string): void {
    const secret = this.configService.get<string>("shopify.webhookSecret");
    if (!secret) return;
    if (!hmac) throw new UnauthorizedException("Missing Shopify HMAC");

    const rawBody =
      request.rawBody ?? Buffer.from(JSON.stringify(request.body ?? {}));
    const digest = createHmac("sha256", secret)
      .update(rawBody)
      .digest("base64");
    const expected = Buffer.from(digest, "utf8");
    const actual = Buffer.from(hmac, "utf8");
    if (
      expected.length !== actual.length ||
      !timingSafeEqual(expected, actual)
    ) {
      throw new UnauthorizedException("Invalid Shopify HMAC");
    }
  }
}
