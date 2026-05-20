import { PnlController } from "./pnl.controller";

describe("PnlController", () => {
  it("can be constructed with its service dependency", () => {
    const controller = new PnlController({} as never);

    expect(controller).toBeInstanceOf(PnlController);
  });
});
