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
        shopifyLineItemId: lineItemId,
        title: [lineItem.title, lineItem.variant_title]
          .filter(Boolean)
          .join(" - "),
        quantity: lineItem.quantity ?? 0,
        price: toNumber(lineItem.price),
        shopifySku: lineItem.sku || undefined,
        platformSku: lineItem.sku || undefined,
        variantId: toStringId(lineItem.variant_id),
        discountAllocated: sumLineDiscounts(lineItem),
        refundAllocated: lineItemId ? (refundByLine.get(lineItemId) ?? 0) : 0,
        rawShopify: lineItem as unknown as Record<string, unknown>,
      };
    },
  );

  return {
    shopifyOrderId: String(order.id),
    orderName: order.name ?? String(order.id),
    financialStatus: order.financial_status,
    fulfillmentStatus: order.fulfillment_status ?? undefined,
    currency: order.currency,
    subtotalPrice: toNumber(order.subtotal_price),
    totalPrice: toNumber(order.total_price),
    shippingPrice,
    discountTotal: toNumber(order.total_discounts),
    refundTotal: getRefundTotal(order),
    taxTotal: toNumber(order.total_tax),
    createdAt: parseDate(order.created_at),
    updatedAt: order.updated_at ? new Date(order.updated_at) : undefined,
    rawShopify: order as unknown as Record<string, unknown>,
    items,
  };
}

export const shopifyNumber = toNumber;
