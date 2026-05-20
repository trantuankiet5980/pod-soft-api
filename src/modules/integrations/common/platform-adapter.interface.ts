export interface NormalizedOrderItem {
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
  designUrl?: string;
  thumbnailUrl?: string;
  discountAllocated?: number;
  refundAllocated?: number;
  rawShopify?: Record<string, unknown>;
  rawTeeinblue?: Record<string, unknown>;
}

export interface NormalizedOrder {
  shopifyOrderId?: string;
  teeinblueOrderId?: string;
  orderName: string;
  financialStatus?: string;
  fulfillmentStatus?: string;
  currency?: string;
  subtotalPrice: number;
  totalPrice: number;
  shippingPrice: number;
  discountTotal: number;
  refundTotal: number;
  taxTotal: number;
  createdAt: Date;
  updatedAt?: Date;
  rawShopify?: Record<string, unknown>;
  rawTeeinblue?: Record<string, unknown>;
  items: NormalizedOrderItem[];
}

export interface PlatformAdapter<TPayload> {
  normalizeOrder(payload: TPayload): NormalizedOrder;
}
