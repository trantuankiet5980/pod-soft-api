import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios, { AxiosInstance } from "axios";
import { ApiRetryService } from "../common/api-retry.service";
import { normalizeShopifyOrder } from "./shopify-normalizer";
import {
  ShopifyOrder,
  ShopifyOrderResponse,
  ShopifyOrdersResponse,
} from "./shopify.types";

@Injectable()
export class ShopifyService {
  private readonly client: AxiosInstance;

  constructor(
    private readonly configService: ConfigService,
    private readonly apiRetryService: ApiRetryService,
  ) {
    const shopDomain = this.configService.get<string>("shopify.shopDomain");
    const apiVersion =
      this.configService.get<string>("shopify.apiVersion") ?? "2026-01";
    const accessToken = this.configService.get<string>("shopify.accessToken");

    this.client = axios.create({
      baseURL: shopDomain
        ? `https://${shopDomain}/admin/api/${apiVersion}`
        : undefined,
      headers: {
        "X-Shopify-Access-Token": accessToken ?? "",
        "Content-Type": "application/json",
      },
      timeout: 30000,
    });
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
}
