export interface NormalizedOrderItem {
  platformLineItemId?: string;
  shopifyLineItemId?: string;
  teeinblueLineItemId?: string;
  campaignId?: string;
  customizationId?: string;
  title?: string;
  quantity: number;
  price: number;
  shopifySku?: string;
  teeinblueSku?: string;
  platformSku?: string;
  supplierSku?: string;
  variantId?: string;
  color?: string;
  size?: string;
  productImageUrl?: string;
  designUrl?: string;
  thumbnailUrl?: string;
  discountAllocated?: number;
  refundAllocated?: number;
  rawPlatform?: Record<string, unknown>;
  rawShopify?: Record<string, unknown>;
  rawTeeinblue?: Record<string, unknown>;
}

export interface NormalizedOrder {
  platformCode: string;
  platformName: string;
  platformOrderId?: string;
  platformOrderName?: string;
  shopifyOrderId?: string;
  teeinblueOrderId?: string;
  orderName: string;
  customerName?: string;
  shippingAddress?: string;
  financialStatus?: string;
  fulfillmentStatus?: string;
  shipmentStatus?: string;
  currency?: string;
  subtotalPrice: number;
  totalPrice: number;
  shippingPrice: number;
  discountTotal: number;
  refundTotal: number;
  taxTotal: number;
  createdAt: Date;
  updatedAt?: Date;
  rawPlatform?: Record<string, unknown>;
  rawShopify?: Record<string, unknown>;
  rawTeeinblue?: Record<string, unknown>;
  items: NormalizedOrderItem[];
}

export interface PlatformAdapter<TPayload> {
  normalizeOrder(payload: TPayload): NormalizedOrder;
}
