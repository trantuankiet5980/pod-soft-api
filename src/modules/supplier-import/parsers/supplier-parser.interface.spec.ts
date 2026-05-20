import type { SupplierParserResult } from "./supplier-parser.interface";

describe("SupplierParser interface", () => {
  it("accepts normalized parser result shape", () => {
    const result: SupplierParserResult = { rows: [], errors: [] };

    expect(result.rows).toHaveLength(0);
    expect(result.errors).toHaveLength(0);
  });
});
