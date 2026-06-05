import {
  NormalizedOrder,
  NormalizedOrderItem,
} from "../common/platform-adapter.interface";
import {
  TeeinblueLineItem,
  TeeinblueOrder,
  TeeinblueProperty,
} from "./teeinblue.types";

function toNumber(value: unknown): number {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(String(value).replace(/[$,]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function toStringId(value: unknown): string | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  return String(value);
}

function readProperty(
  properties: TeeinblueLineItem["properties"],
  key: string,
): string | undefined {
  if (!properties) return undefined;

  if (!Array.isArray(properties)) {
    const value = properties[key];
    return value === null || value === undefined ? undefined : String(value);
  }

  const match = properties.find(
    (property: TeeinblueProperty) =>
      property.name === key || property.key === key,
  );
  if (!match || match.value === null || match.value === undefined)
    return undefined;
  return String(match.value);
}

function firstPrintArea(lineItem: TeeinblueLineItem): {
  designUrl?: string;
  thumbnailUrl?: string;
} {
  const area = lineItem.print_areas?.find(
    (printArea) => printArea.url || printArea.thumbnail,
  );
  return {
    designUrl: area?.url,
    thumbnailUrl: area?.thumbnail,
  };
}

export function getSupplierSku(
  lineItem: TeeinblueLineItem,
): string | undefined {
  return (
    lineItem.variant?.sku ||
    readProperty(lineItem.properties, "_tib_fulfilled_sku") ||
    lineItem.sku ||
    undefined
  );
}

export function normalizeTeeinblueOrder(
  order: TeeinblueOrder,
): NormalizedOrder {
  const items: NormalizedOrderItem[] = (order.line_items ?? []).map(
    (lineItem) => {
      const printArea = firstPrintArea(lineItem);

      return {
        platformLineItemId: toStringId(lineItem.platform_linked_id),
        shopifyLineItemId: toStringId(lineItem.platform_linked_id),
        teeinblueLineItemId: toStringId(lineItem.id),
        campaignId: toStringId(lineItem.campaign_id),
        customizationId: toStringId(lineItem.customization_id),
        title: lineItem.title,
        quantity: lineItem.quantity ?? 0,
        price: 0,
        teeinblueSku: lineItem.sku,
        platformSku: lineItem.platform_sku,
        supplierSku: getSupplierSku(lineItem),
        variantId: toStringId(lineItem.variant?.id),
        color: lineItem.variant?.color,
        size: lineItem.variant?.size,
        productImageUrl: printArea.thumbnailUrl ?? printArea.designUrl,
        designUrl: printArea.designUrl,
        thumbnailUrl: printArea.thumbnailUrl,
        rawPlatform: lineItem as unknown as Record<string, unknown>,
        rawTeeinblue: lineItem as unknown as Record<string, unknown>,
      };
    },
  );

  return {
    platformCode: "teeinblue",
    platformName: "Teeinblue",
    platformOrderId: String(order.id),
    platformOrderName: order.order_name ?? String(order.id),
    shopifyOrderId: toStringId(order.platform_order_id),
    teeinblueOrderId: String(order.id),
    orderName: order.order_name ?? String(order.id),
    financialStatus: order.financial_status,
    fulfillmentStatus: order.fulfillment_status ?? order.tib_status,
    shipmentStatus: undefined,
    currency: order.currency,
    subtotalPrice: toNumber(order.total_price),
    totalPrice: toNumber(order.total_price),
    shippingPrice: 0,
    discountTotal: 0,
    refundTotal: 0,
    taxTotal: 0,
    createdAt: order.created_at ? new Date(order.created_at) : new Date(),
    updatedAt: order.updated_at ? new Date(order.updated_at) : undefined,
    rawPlatform: order as unknown as Record<string, unknown>,
    rawTeeinblue: order as unknown as Record<string, unknown>,
    items,
  };
}
