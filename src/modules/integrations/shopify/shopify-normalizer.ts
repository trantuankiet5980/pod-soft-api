import {
  NormalizedOrder,
  NormalizedOrderItem,
} from "../common/platform-adapter.interface";
import { ShopifyLineItem, ShopifyOrder } from "./shopify.types";

function toNumber(value: unknown): number {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(String(value).replace(/[$,]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function toStringId(value: unknown): string | undefined {
  if (value === null || value === undefined || value === "") return undefined;
  return String(value);
}

function parseDate(value: string | undefined): Date {
  return value ? new Date(value) : new Date();
}

function readProperty(
  properties: ShopifyLineItem["properties"],
  keys: string[],
): string | undefined {
  const normalizedKeys = keys.map((key) => key.toLowerCase());
  const match = properties?.find((property) => {
    const name = property.name?.toLowerCase();
    return !!name && normalizedKeys.includes(name);
  });
  if (!match || match.value === null || match.value === undefined) {
    return undefined;
  }
  return String(match.value);
}

function getShopifyLineItemImage(
  lineItem: ShopifyLineItem,
): string | undefined {
  return (
    lineItem.image?.src ||
    readProperty(lineItem.properties, [
      "_preview",
      "preview",
      "image",
      "product image",
      "customization preview",
      "design preview",
    ])
  );
}

function customerName(order: ShopifyOrder): string | undefined {
  const parts = [
    order.customer?.first_name,
    order.customer?.last_name,
    order.customer?.email,
  ].filter(Boolean);
  return parts.length ? parts.join(" ") : undefined;
}

function shippingAddress(order: ShopifyOrder): string | undefined {
  const address = order.shipping_address;
  if (!address) return undefined;
  const parts = [
    address.address1,
    address.address2,
    address.city,
    address.province_code ?? address.province,
    address.zip,
    address.country_code ?? address.country,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : undefined;
}

function sumLineDiscounts(lineItem: ShopifyLineItem): number {
  return (lineItem.discount_allocations ?? []).reduce(
    (sum, allocation) => sum + toNumber(allocation.amount),
    0,
  );
}

function getRefundTotal(order: ShopifyOrder): number {
  return (order.refunds ?? []).reduce((refundSum, refund) => {
    const transactionTotal = (refund.transactions ?? []).reduce(
      (sum, transaction) => sum + toNumber(transaction.amount),
      0,
    );
    if (transactionTotal > 0) return refundSum + transactionTotal;

    return (
      refundSum +
      (refund.refund_line_items ?? []).reduce((sum, line) => {
        return sum + toNumber(line.subtotal) + toNumber(line.total_tax);
      }, 0)
    );
  }, 0);
}

function buildRefundByLine(order: ShopifyOrder): Map<string, number> {
  const refundByLine = new Map<string, number>();
  for (const refund of order.refunds ?? []) {
    for (const line of refund.refund_line_items ?? []) {
      const lineId = toStringId(line.line_item_id);
      if (!lineId) continue;
      const amount = toNumber(line.subtotal) + toNumber(line.total_tax);
      refundByLine.set(lineId, (refundByLine.get(lineId) ?? 0) + amount);
    }
  }
  return refundByLine;
}

export function normalizeShopifyOrder(order: ShopifyOrder): NormalizedOrder {
  const shippingPrice = (order.shipping_lines ?? []).reduce(
    (sum, line) => sum + toNumber(line.price),
    0,
  );
  const refundByLine = buildRefundByLine(order);
  const items: NormalizedOrderItem[] = (order.line_items ?? []).map(
    (lineItem) => {
      const lineItemId = toStringId(lineItem.id);

      return {
        platformLineItemId: lineItemId,
        shopifyLineItemId: lineItemId,
        title: [lineItem.title, lineItem.variant_title]
          .filter(Boolean)
          .join(" - "),
        quantity: lineItem.quantity ?? 0,
        price: toNumber(lineItem.price),
        shopifySku: lineItem.sku || undefined,
        platformSku: lineItem.sku || undefined,
        variantId: toStringId(lineItem.variant_id),
        productImageUrl: getShopifyLineItemImage(lineItem),
        discountAllocated: sumLineDiscounts(lineItem),
        refundAllocated: lineItemId ? (refundByLine.get(lineItemId) ?? 0) : 0,
        rawPlatform: lineItem as unknown as Record<string, unknown>,
        rawShopify: lineItem as unknown as Record<string, unknown>,
      };
    },
  );

  return {
    platformCode: "shopify",
    platformName: "Shopify",
    platformOrderId: String(order.id),
    platformOrderName: order.name ?? String(order.order_number ?? order.id),
    shopifyOrderId: String(order.id),
    orderName: order.name ?? String(order.id),
    customerName: customerName(order),
    shippingAddress: shippingAddress(order),
    financialStatus: order.financial_status,
    fulfillmentStatus: order.fulfillment_status ?? undefined,
    shipmentStatus: Array.isArray(order.fulfillments) 
      ? order.fulfillments.filter(f => f && f.shipment_status).pop()?.shipment_status ?? undefined 
      : undefined,
    currency: order.currency,
    subtotalPrice: toNumber(order.subtotal_price),
    totalPrice: toNumber(order.total_price),
    shippingPrice,
    discountTotal: toNumber(order.total_discounts),
    refundTotal: getRefundTotal(order),
    taxTotal: toNumber(order.total_tax),
    createdAt: parseDate(order.created_at),
    updatedAt: order.updated_at ? new Date(order.updated_at) : undefined,
    rawPlatform: order as unknown as Record<string, unknown>,
    rawShopify: order as unknown as Record<string, unknown>,
    items,
  };
}

export const shopifyNumber = toNumber;
