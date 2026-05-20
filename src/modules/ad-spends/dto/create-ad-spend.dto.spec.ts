import { CreateAdSpendDto } from "./create-ad-spend.dto";

describe("CreateAdSpendDto", () => {
  it("can be instantiated", () => {
    expect(new CreateAdSpendDto()).toBeInstanceOf(CreateAdSpendDto);
  });
});
