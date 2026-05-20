import { UpdateSupplierSkuCostDto } from "./update-supplier-sku-cost.dto";

describe("UpdateSupplierSkuCostDto", () => {
  it("can be instantiated", () => {
    expect(new UpdateSupplierSkuCostDto()).toBeInstanceOf(
      UpdateSupplierSkuCostDto,
    );
  });
});
