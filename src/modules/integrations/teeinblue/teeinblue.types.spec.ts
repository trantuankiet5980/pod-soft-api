import type { TeeinblueOrder } from "./teeinblue.types";

describe("Teeinblue types", () => {
  it("accepts a partial order shape for compile-time checks", () => {
    const order: Partial<TeeinblueOrder> = { id: 123 };

    expect(order.id).toBe(123);
  });
});
