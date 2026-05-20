import { MerchizeParser } from "./merchize.parser";

describe("MerchizeParser", () => {
  it("exposes supplier identity", () => {
    const parser = new MerchizeParser();

    expect(parser.supplierCode).toBe("merchize");
    expect(parser.supplierName).toBe("Merchize");
  });
});
