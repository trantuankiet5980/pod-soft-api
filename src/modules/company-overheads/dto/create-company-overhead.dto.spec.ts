import { CreateCompanyOverheadDto } from "./create-company-overhead.dto";

describe("CreateCompanyOverheadDto", () => {
  it("can be instantiated", () => {
    expect(new CreateCompanyOverheadDto()).toBeInstanceOf(
      CreateCompanyOverheadDto,
    );
  });
});
