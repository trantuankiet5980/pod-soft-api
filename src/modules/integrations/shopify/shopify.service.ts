import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios, { AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { ApiRetryService } from "../common/api-retry.service";
import { normalizeShopifyOrder } from "./shopify-normalizer";
import {
  ShopifyOrder,
  ShopifyOrderResponse,
  ShopifyOrdersResponse,
} from "./shopify.types";

interface ShopifyClientCredentialsResponse {
  access_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
}

@Injectable()
export class ShopifyService {
  private readonly client: AxiosInstance;
  private readonly shopDomain?: string;
  private readonly staticAccessToken?: string;
  private readonly clientId?: string;
  private readonly clientSecret?: string;
  private cachedAccessToken?: string;
  private accessTokenExpiresAt = 0;
  private tokenRefreshPromise?: Promise<string>;

  constructor(
    private readonly configService: ConfigService,
    private readonly apiRetryService: ApiRetryService,
  ) {
    this.shopDomain = this.clean(
      this.configService.get<string>("shopify.shopDomain"),
    );
    const apiVersion =
      this.configService.get<string>("shopify.apiVersion") ?? "2026-01";
    this.staticAccessToken = this.clean(
      this.configService.get<string>("shopify.accessToken"),
    );
    this.clientId = this.clean(
      this.configService.get<string>("shopify.clientId"),
    );
    this.clientSecret = this.clean(
      this.configService.get<string>("shopify.clientSecret"),
    );

    this.client = axios.create({
      baseURL: this.shopDomain
        ? `https://${this.shopDomain}/admin/api/${apiVersion}`
        : undefined,
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 30000,
    });
    this.client.interceptors.request.use((config) =>
      this.attachAccessToken(config),
    );
  }

  async listOrders(updatedAtMin?: Date, limit = 50): Promise<ShopifyOrder[]> {
    return this.apiRetryService.execute("Shopify list orders", async () => {
      const fetchByFinancialStatus = async (financialStatus: string) => {
        const response = await this.client.get<ShopifyOrdersResponse>(
          "/orders.json",
          {
            params: {
              status: "any",
              financial_status: financialStatus,
              limit,
              ...(updatedAtMin
                ? { updated_at_min: updatedAtMin.toISOString() }
                : {}),
            },
          },
        );
        return response.data.orders ?? [];
      };

      const orders = [
        ...(await fetchByFinancialStatus("paid")),
        ...(await fetchByFinancialStatus("partially_paid")),
      ];
      const byId = new Map(orders.map((order) => [String(order.id), order]));
      return [...byId.values()];
    });
  }

  async getOrderDetail(shopifyOrderId: string): Promise<ShopifyOrder> {
    return this.apiRetryService.execute(
      `Shopify order ${shopifyOrderId}`,
      async () => {
        const response = await this.client.get<ShopifyOrderResponse>(
          `/orders/${shopifyOrderId}.json`,
        );
        return response.data.order;
      },
    );
  }

  normalizeOrder(order: ShopifyOrder) {
    return normalizeShopifyOrder(order);
  }

  private async attachAccessToken(
    config: InternalAxiosRequestConfig,
  ): Promise<InternalAxiosRequestConfig> {
    const token = await this.getValidAccessToken();
    config.headers.set("X-Shopify-Access-Token", token);
    return config;
  }

  private async getValidAccessToken(): Promise<string> {
    if (this.cachedAccessToken && Date.now() < this.accessTokenExpiresAt) {
      return this.cachedAccessToken;
    }

    if (!this.clientId || !this.clientSecret) {
      if (this.staticAccessToken) return this.staticAccessToken;
      throw new Error(
        "Missing Shopify access configuration. Please specify SHOPIFY_ACCESS_TOKEN or SHOPIFY_CLIENT_ID/SHOPIFY_CLIENT_SECRET in .env.",
      );
    }

    if (!this.shopDomain) {
      throw new Error(
        "Missing Shopify shop domain. Please specify SHOPIFY_SHOP_DOMAIN in .env.",
      );
    }

    if (!this.tokenRefreshPromise) {
      this.tokenRefreshPromise = this.refreshAccessToken().finally(() => {
        this.tokenRefreshPromise = undefined;
      });
    }
    return this.tokenRefreshPromise;
  }

  private async refreshAccessToken(): Promise<string> {
    const response = await axios.post<ShopifyClientCredentialsResponse>(
      `https://${this.shopDomain}/admin/oauth/access_token`,
      {
        client_id: this.clientId,
        client_secret: this.clientSecret,
        grant_type: "client_credentials",
      },
      {
        headers: { "Content-Type": "application/json" },
        timeout: 30000,
      },
    );
    const accessToken = this.clean(response.data.access_token);
    if (!accessToken) {
      throw new Error(
        "Shopify client credentials response did not include access_token.",
      );
    }

    this.cachedAccessToken = accessToken;
    const expiresInSeconds = response.data.expires_in ?? 24 * 60 * 60;
    const refreshSkewMs = 5 * 60 * 1000;
    this.accessTokenExpiresAt =
      Date.now() + Math.max(expiresInSeconds * 1000 - refreshSkewMs, 60 * 1000);
    return accessToken;
  }

  private clean(value?: string): string | undefined {
    const trimmed = value?.trim();
    return trimmed || undefined;
  }
}
