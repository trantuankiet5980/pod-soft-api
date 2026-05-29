import { SyncService } from "./sync.service";

function normalizedOrder(
  financialStatus: string,
  refundTotal: number,
  totalPrice = 20,
) {
  return {
    platformCode: "shopify",
    platformName: "Shopify",
    platformOrderId: "100",
    platformOrderName: "#100",
    shopifyOrderId: "100",
    orderName: "#100",
    financialStatus,
    currency: "USD",
    subtotalPrice: totalPrice,
    totalPrice,
    shippingPrice: 0,
    discountTotal: 0,
    refundTotal,
    taxTotal: 0,
    createdAt: new Date("2026-05-26T00:00:00Z"),
    rawShopify: {
      total_price: String(totalPrice),
      line_items: [{ id: 1 }],
      refunds:
        refundTotal > 0
          ? [{ transactions: [{ amount: String(refundTotal) }] }]
          : [],
    },
    items: [{ quantity: 1, price: totalPrice }],
  };
}

function createService(order = normalizedOrder("paid", 0)) {
  const shopifyService = {
    getOrderDetail: jest.fn().mockResolvedValue({ id: "100" }),
    normalizeOrder: jest.fn().mockReturnValue(order),
  };
  const ordersService = {
    upsertShopifyOrder: jest.fn().mockResolvedValue({ id: 11 }),
  };
  const pnlService = {
    recalculateOrder: jest.fn().mockResolvedValue(undefined),
  };
  const syncRequestRepository = {
    findOne: jest.fn().mockResolvedValue(null),
    create: jest.fn((value) => value),
    save: jest.fn().mockResolvedValue(undefined),
  };
  const service = new SyncService(
    shopifyService as never,
    {} as never,
    ordersService as never,
    pnlService as never,
    {} as never,
    {} as never,
    syncRequestRepository as never,
  );

  return {
    service,
    ordersService,
    pnlService,
    syncRequestRepository,
  };
}

describe("SyncService", () => {
  it("can be constructed with integration and repository dependencies", () => {
    const service = new SyncService(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    expect(service).toBeInstanceOf(SyncService);
  });

  it("persists a fully refunded order without sending it into P&L fulfillment", async () => {
    const { service, ordersService, pnlService, syncRequestRepository } =
      createService(normalizedOrder("refunded", 20));

    await expect(service.syncShopifyOrder("100")).resolves.toEqual({
      orderId: 11,
      synced: true,
      enqueuedTeeinblue: false,
      skippedReason: "financial_refunded",
    });

    expect(ordersService.upsertShopifyOrder).toHaveBeenCalled();
    expect(pnlService.recalculateOrder).not.toHaveBeenCalled();
    expect(syncRequestRepository.save).not.toHaveBeenCalled();
  });

  it("persists and recalculates a partially refunded settled order", async () => {
    const { service, ordersService, pnlService, syncRequestRepository } =
      createService(normalizedOrder("partially_refunded", 5));

    await expect(service.syncShopifyOrder("100")).resolves.toEqual({
      orderId: 11,
      synced: true,
      enqueuedTeeinblue: true,
    });

    expect(ordersService.upsertShopifyOrder).toHaveBeenCalled();
    expect(pnlService.recalculateOrder).toHaveBeenCalledWith(11);
    expect(syncRequestRepository.save).toHaveBeenCalled();
  });
});
