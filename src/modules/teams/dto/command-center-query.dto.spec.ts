import { CommandCenterQueryDto } from "./command-center-query.dto";

describe("CommandCenterQueryDto", () => {
  it("can be instantiated", () => {
    const dto = new CommandCenterQueryDto();
    expect(dto).toBeInstanceOf(CommandCenterQueryDto);
  });
});
