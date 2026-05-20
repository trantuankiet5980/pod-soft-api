import { PnlItem } from "./pnl-item.entity";

describe("PnlItem", () => {
  it("can store calculated profit values", () => {
    const entity = new PnlItem();
    entity.profit = 12.34;
    entity.isDeleted = false;

    expect(entity.profit).toBe(12.34);
    expect(entity.isDeleted).toBe(false);
  });
});
