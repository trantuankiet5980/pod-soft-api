import { PrintwayParser } from "./printway.parser";

describe("PrintwayParser", () => {
  it("exposes supplier identity", () => {
    const parser = new PrintwayParser();

    expect(parser.supplierCode).toBe("printway");
    expect(parser.supplierName).toBe("Printway");
  });
});
