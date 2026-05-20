import { PnlService } from "./pnl.service";

describe("PnlService", () => {
  it("recalculates item profit from revenue, shipping, discounts, refunds, and supplier costs", async () => {
    const saved: Record<string, unknown>[] = [];
    const service = new PnlService(
      {
        findOne: jest.fn().mockResolvedValue({
          id: 1,
          isDeleted: false,
          orderDate: "2026-04-15",
          shippingPrice: 10,
          discountTotal: 5,
          refundTotal: 2,
          items: [
            {
              id: 10,
              price: 20,
              quantity: 2,
              supplierSku: "BCCS3W0XS",
              discountAllocated: 5,
              refundAllocated: 2,
            },
          ],
        }),
      } as never,
      {} as never,
      {
        findOne: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation((value) => value),
        save: jest.fn().mockImplementation(async (value) => {
          saved.push(value);
          return value;
        }),
      } as never,
      {
        createQueryBuilder: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnThis(),
          andWhere: jest.fn().mockReturnThis(),
          orderBy: jest.fn().mockReturnThis(),
          addOrderBy: jest.fn().mockReturnThis(),
          getOne: jest.fn().mockResolvedValue({
            id: 99,
            supplierSku: "BCCS3W0XS",
            baseCost: 8,
            shippingCost: 4,
            additionalShippingCost: 1,
            active: true,
          }),
        }),
      } as never,
    );

    await service.recalculateOrder(1);

    expect(saved[0]).toMatchObject({
      orderItemId: 10,
      revenue: 40,
      shippingRevenue: 10,
      discountAllocated: 5,
      refundAllocated: 2,
      productCost: 16,
      shippingCost: 5,
      profit: 22,
      missingCost: false,
      supplierCostId: 99,
    });
  });

  it("charges supplier first shipping once per order and additional shipping for later units", async () => {
    const saved: Record<string, unknown>[] = [];
    const createQueryBuilder = jest
      .fn()
      .mockReturnValueOnce({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        setParameters: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          supplierName: "SwiftPOD",
          supplierSku: "TEE-S",
          baseCost: 7,
          shippingCost: 4.75,
          additionalShippingCost: 2.4,
          currency: "USD",
          active: true,
        }),
      })
      .mockReturnValueOnce({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        setParameters: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          supplierName: "SwiftPOD",
          supplierSku: "FLEECE-M",
          baseCost: 12,
          shippingCost: 8.5,
          additionalShippingCost: 3,
          currency: "USD",
          active: true,
        }),
      });

    const service = new PnlService(
      {
        findOne: jest.fn().mockResolvedValue({
          id: 1,
          isDeleted: false,
          orderDate: "2026-04-15",
          shippingPrice: 0,
          discountTotal: 0,
          refundTotal: 0,
          items: [
            {
              id: 10,
              price: 20,
              quantity: 2,
              supplierSku: "TEE-S",
              discountAllocated: 0,
              refundAllocated: 0,
            },
            {
              id: 11,
              price: 30,
              quantity: 1,
              supplierSku: "FLEECE-M",
              discountAllocated: 0,
              refundAllocated: 0,
            },
          ],
        }),
      } as never,
      {} as never,
      {
        findOne: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation((value) => value),
        save: jest.fn().mockImplementation(async (value) => {
          saved.push(value);
          return value;
        }),
      } as never,
      { createQueryBuilder } as never,
    );

    await service.recalculateOrder(1);

    expect(saved.find((row) => row.orderItemId === 11)).toMatchObject({
      shippingCost: 8.5,
    });
    expect(saved.find((row) => row.orderItemId === 10)).toMatchObject({
      shippingCost: 4.8,
    });
  });

  it("resolves supplier cost by the order date effective range", async () => {
    const saved: Record<string, unknown>[] = [];
    const andWhere = jest.fn().mockReturnThis();
    const service = new PnlService(
      {
        findOne: jest.fn().mockResolvedValue({
          id: 1,
          isDeleted: false,
          orderDate: new Date("2026-03-10T00:00:00"),
          shippingPrice: 0,
          discountTotal: 0,
          refundTotal: 0,
          items: [
            {
              id: 10,
              price: 20,
              quantity: 1,
              supplierSku: "TEE-S",
              discountAllocated: 0,
              refundAllocated: 0,
            },
          ],
        }),
      } as never,
      {} as never,
      {
        findOne: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockImplementation((value) => value),
        save: jest.fn().mockImplementation(async (value) => {
          saved.push(value);
          return value;
        }),
      } as never,
      {
        createQueryBuilder: jest.fn().mockReturnValue({
          where: jest.fn().mockReturnThis(),
          andWhere,
          orderBy: jest.fn().mockReturnThis(),
          addOrderBy: jest.fn().mockReturnThis(),
          getOne: jest.fn().mockResolvedValue({
            id: 12,
            supplierName: "SwiftPOD",
            supplierSku: "TEE-S",
            baseCost: 7,
            shippingCost: 4,
            additionalShippingCost: 2,
            currency: "USD",
            effectiveFrom: "2026-03-01",
            effectiveTo: "2026-03-31",
          }),
        }),
      } as never,
    );

    await service.recalculateOrder(1);

    expect(andWhere).toHaveBeenCalledWith("cost.effectiveFrom <= :orderDate", {
      orderDate: "2026-03-10",
    });
    expect(andWhere).toHaveBeenCalledWith(
      "(cost.effectiveTo IS NULL OR cost.effectiveTo >= :orderDate)",
      { orderDate: "2026-03-10" },
    );
    expect(saved[0]).toMatchObject({
      supplierCostId: 12,
      productCost: 7,
      shippingCost: 4,
    });
  });
});
