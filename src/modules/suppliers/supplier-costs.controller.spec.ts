import { SupplierCostsController } from "./supplier-costs.controller";

describe("SupplierCostsController", () => {
  it("can be constructed with its service dependency", () => {
    const controller = new SupplierCostsController({} as never);

    expect(controller).toBeInstanceOf(SupplierCostsController);
  });
});
