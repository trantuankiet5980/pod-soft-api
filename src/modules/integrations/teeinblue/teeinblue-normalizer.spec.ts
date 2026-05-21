import {
  getSupplierSku,
  normalizeTeeinblueOrder,
} from "./teeinblue-normalizer";

describe("normalizeTeeinblueOrder", () => {
  it("uses variant SKU as supplier SKU before fallbacks", () => {
    const normalized = normalizeTeeinblueOrder({
      id: 987,
      order_name: "#1001",
      platform_order_id: 123,
      total_price: "45.00",
      currency: "USD",
      fulfillment_status: "in_production",
      created_at: "2026-01-01T00:00:00Z",
      line_items: [
        {
          id: 1,
          platform_linked_id: 555,
          campaign_id: 77,
          customization_id: 88,
          title: "Shirt",
          quantity: 2,
          platform_sku: "wfu_905940_7613088",
          sku: "wfu_905940_7613088",
          variant: { id: 99, sku: "BCCS3W0XS", color: "Black", size: "XS" },
          print_areas: [
            {
              url: "https://design.example/file.png",
              thumbnail: "https://design.example/thumb.png",
            },
          ],
        },
      ],
    });

    expect(normalized.platformCode).toBe("teeinblue");
    expect(normalized.platformOrderId).toBe("987");
    expect(normalized.platformOrderName).toBe("#1001");
    expect(normalized.shopifyOrderId).toBe("123");
    expect(normalized.teeinblueOrderId).toBe("987");
    expect(normalized.items[0]).toMatchObject({
      platformLineItemId: "555",
      shopifyLineItemId: "555",
      supplierSku: "BCCS3W0XS",
      platformSku: "wfu_905940_7613088",
      productImageUrl: "https://design.example/thumb.png",
      designUrl: "https://design.example/file.png",
      thumbnailUrl: "https://design.example/thumb.png",
    });
  });

  it("falls back to _tib_fulfilled_sku then line item SKU", () => {
    expect(
      getSupplierSku({
        id: 1,
        sku: "LINE-SKU",
        properties: [{ name: "_tib_fulfilled_sku", value: "FULFILLED-SKU" }],
      }),
    ).toBe("FULFILLED-SKU");

    expect(
      getSupplierSku({
        id: 2,
        sku: "LINE-SKU",
      }),
    ).toBe("LINE-SKU");
  });
});
