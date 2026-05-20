import { LenfulParser } from "./lenful.parser";

describe("LenfulParser", () => {
  it("exposes supplier identity", () => {
    const parser = new LenfulParser();

    expect(parser.supplierCode).toBe("lenful");
    expect(parser.supplierName).toBe("LENFUL");
  });
});
