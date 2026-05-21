import { CompanyOverheadService } from "./company-overhead.service";

describe("CompanyOverheadService", () => {
  it("can be constructed with repository dependencies", () => {
    const service = new CompanyOverheadService(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    expect(service).toBeInstanceOf(CompanyOverheadService);
  });
});
