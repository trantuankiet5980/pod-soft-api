import { AdSpendsController } from "./ad-spends.controller";

describe("AdSpendsController", () => {
  it("can be constructed with its service dependency", () => {
    const controller = new AdSpendsController({} as never);

    expect(controller).toBeInstanceOf(AdSpendsController);
  });
});
