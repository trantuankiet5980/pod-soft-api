export interface ShopifyProperty {
  name?: string;
  value?: unknown;
}

export interface ShopifyDiscountAllocation {
  amount?: string;
}

export interface ShopifyLineItem {
  id: number | string;
  sku?: string;
  title?: string;
  variant_title?: string;
  quantity?: number;
  price?: string;
  product_id?: number | string;
  variant_id?: number | string;
  properties?: ShopifyProperty[];
  image?: { src?: string };
  discount_allocations?: ShopifyDiscountAllocation[];
}

export interface ShopifyShippingLine {
  price?: string;
}

export interface ShopifyRefundLineItem {
  line_item_id?: number | string;
  subtotal?: string;
  total_tax?: string;
}

export interface ShopifyRefund {
  transactions?: Array<{ amount?: string }>;
  refund_line_items?: ShopifyRefundLineItem[];
}

export interface ShopifyFulfillment {
  tracking_number?: string;
  tracking_numbers?: string[];
  tracking_url?: string;
  tracking_urls?: string[];
  status?: string;
  shipment_status?: string;
}

export interface ShopifyOrder {
  id: number | string;
  name?: string;
  order_number?: number | string;
  created_at?: string;
  updated_at?: string;
  processed_at?: string;
  financial_status?: string;
  fulfillment_status?: string;
  currency?: string;
  subtotal_price?: string;
  total_price?: string;
  total_discounts?: string;
  total_tax?: string;
  shipping_lines?: ShopifyShippingLine[];
  discount_codes?: Array<Record<string, unknown>>;
  refunds?: ShopifyRefund[];
  fulfillments?: ShopifyFulfillment[];
  line_items?: ShopifyLineItem[];
  customer?: {
    first_name?: string;
    last_name?: string;
    email?: string;
  };
  shipping_address?: {
    address1?: string;
    address2?: string;
    city?: string;
    province_code?: string;
    province?: string;
    zip?: string;
    country_code?: string;
    country?: string;
  };
  cancelled_at?: string | null;
  cancel_reason?: string;
  test?: boolean | string;
  tags?: string;
  note?: string;
  source_name?: string;
}

export interface ShopifyOrdersResponse {
  orders: ShopifyOrder[];
}

export interface ShopifyOrderResponse {
  order: ShopifyOrder;
}
