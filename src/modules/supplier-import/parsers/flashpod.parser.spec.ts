import { FlashpodParser } from "./flashpod.parser";

describe("FlashpodParser", () => {
  it("exposes supplier identity", () => {
    const parser = new FlashpodParser();

    expect(parser.supplierCode).toBe("flashpod");
    expect(parser.supplierName).toBe("FlashPOD");
  });
});
