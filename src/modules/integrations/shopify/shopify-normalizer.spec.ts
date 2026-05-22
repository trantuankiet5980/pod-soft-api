import { normalizeShopifyOrder } from "./shopify-normalizer";

describe("normalizeShopifyOrder", () => {
  it("normalizes totals, line item discounts, refunds, and raw payload", () => {
    const normalized = normalizeShopifyOrder({
      id: 123,
      name: "#1001",
      order_number: 1001,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-02T00:00:00Z",
      financial_status: "paid",
      fulfillment_status: "fulfilled",
      currency: "USD",
      subtotal_price: "40.00",
      total_price: "45.00",
      total_discounts: "5.00",
      total_tax: "0.00",
      customer: { first_name: "Anna", last_name: "Nguyen" },
      shipping_address: {
        address1: "123 Main",
        city: "Austin",
        province_code: "TX",
        zip: "78701",
        country_code: "US",
      },
      shipping_lines: [{ price: "10.00" }],
      refunds: [
        {
          refund_line_items: [
            { line_item_id: 555, subtotal: "3.00", total_tax: "0.00" },
          ],
        },
      ],
      line_items: [
        {
          id: 555,
          sku: "PLATFORM-SKU",
          title: "Shirt",
          variant_title: "Black / M",
          quantity: 2,
          price: "20.00",
          variant_id: 999,
          properties: [
            { name: "_preview", value: "https://cdn.example/item.png" },
          ],
          discount_allocations: [{ amount: "5.00" }],
        },
      ],
    });

    expect(normalized.platformCode).toBe("shopify");
    expect(normalized.platformOrderId).toBe("123");
    expect(normalized.platformOrderName).toBe("#1001");
    expect(normalized.shopifyOrderId).toBe("123");
    expect(normalized.orderName).toBe("#1001");
    expect(normalized.customerName).toBe("Anna Nguyen");
    expect(normalized.shippingAddress).toContain("123 Main");
    expect(normalized.shippingPrice).toBe(10);
    expect(normalized.discountTotal).toBe(5);
    expect(normalized.refundTotal).toBe(3);
    expect(normalized.items[0]).toMatchObject({
      platformLineItemId: "555",
      shopifyLineItemId: "555",
      shopifySku: "PLATFORM-SKU",
      platformSku: "PLATFORM-SKU",
      productImageUrl: "https://cdn.example/item.png",
      quantity: 2,
      price: 20,
      discountAllocated: 5,
      refundAllocated: 3,
    });
  });
});
