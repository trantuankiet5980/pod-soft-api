import { AdSpendService } from "./ad-spend.service";

describe("AdSpendService", () => {
  it("can be constructed with repository dependencies", () => {
    const service = new AdSpendService(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    expect(service).toBeInstanceOf(AdSpendService);
  });
});
