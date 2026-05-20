import { ZootpopParser } from "./zootpop.parser";

describe("ZootpopParser", () => {
  it("exposes supplier identity", () => {
    const parser = new ZootpopParser();

    expect(parser.supplierCode).toBe("zootpop");
    expect(parser.supplierName).toBe("Zootpop");
  });
});
