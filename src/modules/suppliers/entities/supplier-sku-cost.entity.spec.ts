import { SupplierSkuCost } from "./supplier-sku-cost.entity";

describe("SupplierSkuCost", () => {
  it("can store effective cost version data", () => {
    const entity = new SupplierSkuCost();
    entity.supplierSku = "BCCS3W0XS";
    entity.effectiveFrom = "2026-05-01";
    entity.isDeleted = false;

    expect(entity.supplierSku).toBe("BCCS3W0XS");
    expect(entity.effectiveFrom).toBe("2026-05-01");
    expect(entity.isDeleted).toBe(false);
  });
});
