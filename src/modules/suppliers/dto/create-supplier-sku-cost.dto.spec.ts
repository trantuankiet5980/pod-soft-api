import { CreateSupplierSkuCostDto } from "./create-supplier-sku-cost.dto";

describe("CreateSupplierSkuCostDto", () => {
  it("can be instantiated", () => {
    expect(new CreateSupplierSkuCostDto()).toBeInstanceOf(
      CreateSupplierSkuCostDto,
    );
  });
});
