import { SupplierCostService } from "./supplier-cost.service";

describe("SupplierCostService", () => {
  it("can be constructed with repository and service dependencies", () => {
    const service = new SupplierCostService(
      {} as never,
      {} as never,
      {} as never,
    );

    expect(service).toBeInstanceOf(SupplierCostService);
  });
});
