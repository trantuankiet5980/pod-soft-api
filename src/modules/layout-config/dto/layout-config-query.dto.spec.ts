import { LayoutConfigQueryDto } from "./layout-config-query.dto";

describe("LayoutConfigQueryDto", () => {
  it("stores screen and scope query values", () => {
    const dto = new LayoutConfigQueryDto();
    dto.screen = "dashboard";
    dto.scope = "default";

    expect(dto.screen).toBe("dashboard");
    expect(dto.scope).toBe("default");
  });
});
