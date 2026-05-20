export interface TeeinbluePrintArea {
  url?: string;
  thumbnail?: string;
}

export interface TeeinblueVariant {
  id?: number | string;
  sku?: string;
  color?: string;
  size?: string;
}

export interface TeeinblueProperty {
  name?: string;
  key?: string;
  value?: unknown;
}

export interface TeeinblueLineItem {
  id: number | string;
  platform_linked_id?: number | string;
  campaign_id?: number | string;
  customization_id?: number | string;
  title?: string;
  quantity?: number;
  platform_sku?: string;
  sku?: string;
  variant?: TeeinblueVariant;
  print_areas?: TeeinbluePrintArea[];
  properties?: TeeinblueProperty[] | Record<string, unknown>;
}

export interface TeeinblueOrder {
  id: number | string;
  order_name?: string;
  platform_order_id?: number | string;
  total_price?: string | number;
  currency?: string;
  fulfillment_status?: string;
  financial_status?: string;
  tib_status?: string;
  created_at?: string;
  updated_at?: string;
  line_items?: TeeinblueLineItem[];
}

export interface TeeinblueOrdersResponse {
  data?: TeeinblueOrder[];
  orders?: TeeinblueOrder[];
}
