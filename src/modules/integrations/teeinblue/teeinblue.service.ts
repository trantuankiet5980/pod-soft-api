import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios, { AxiosInstance } from "axios";
import { ApiRetryService } from "../common/api-retry.service";
import { normalizeTeeinblueOrder } from "./teeinblue-normalizer";
import { TeeinblueOrder, TeeinblueOrdersResponse } from "./teeinblue.types";

@Injectable()
export class TeeinblueService {
  private readonly client: AxiosInstance;

  constructor(
    private readonly configService: ConfigService,
    private readonly apiRetryService: ApiRetryService,
  ) {
    const apiKey = this.configService.get<string>("teeinblue.apiKey");

    this.client = axios.create({
      baseURL: "https://api.teeinblue.com/openapi/v1",
      headers: {
        Authorization: `Bearer ${apiKey ?? ""}`,
        Accept: "application/json",
      },
      timeout: 30000,
    });
  }

  async listOrders(perPage = 50): Promise<TeeinblueOrder[]> {
    return this.apiRetryService.execute("Teeinblue list orders", async () => {
      const response = await this.client.get<
        TeeinblueOrdersResponse | TeeinblueOrder[]
      >("/orders", {
        params: { per_page: perPage },
      });
      if (Array.isArray(response.data)) return response.data;
      return response.data.data ?? response.data.orders ?? [];
    });
  }

  async getOrderDetail(teeinblueOrderId: string): Promise<TeeinblueOrder> {
    return this.apiRetryService.execute(
      `Teeinblue order ${teeinblueOrderId}`,
      async () => {
        const response = await this.client.get<
          TeeinblueOrder | { data: TeeinblueOrder }
        >(`/orders/${teeinblueOrderId}`);
        return "data" in response.data ? response.data.data : response.data;
      },
    );
  }

  normalizeOrder(order: TeeinblueOrder) {
    return normalizeTeeinblueOrder(order);
  }
}
