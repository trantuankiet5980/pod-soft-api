import { FalconprintParser } from "./falconprint.parser";

describe("FalconprintParser", () => {
  it("exposes supplier identity", () => {
    const parser = new FalconprintParser();

    expect(parser.supplierCode).toBe("falconprint");
    expect(parser.supplierName).toBe("FalconPrint-Fulfillment");
  });
});
