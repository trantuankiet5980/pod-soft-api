import { CompanyOverheadsController } from "./company-overheads.controller";

describe("CompanyOverheadsController", () => {
  it("can be constructed with its service dependency", () => {
    const controller = new CompanyOverheadsController({} as never);

    expect(controller).toBeInstanceOf(CompanyOverheadsController);
  });
});
