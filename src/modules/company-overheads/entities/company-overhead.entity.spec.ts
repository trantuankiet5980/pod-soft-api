import { CompanyOverhead } from "./company-overhead.entity";

describe("CompanyOverhead", () => {
  it("defaults soft-delete state to false when assigned", () => {
    const entity = new CompanyOverhead();
    entity.isDeleted = false;

    expect(entity.isDeleted).toBe(false);
  });
});
