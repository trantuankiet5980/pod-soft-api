import { UpdateCompanyOverheadDto } from "./update-company-overhead.dto";

describe("UpdateCompanyOverheadDto", () => {
  it("can be instantiated", () => {
    expect(new UpdateCompanyOverheadDto()).toBeInstanceOf(
      UpdateCompanyOverheadDto,
    );
  });
});
