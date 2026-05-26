import { LayoutComponentConfigDto } from "./layout-component-config.dto";
import { SaveLayoutDto } from "./save-layout.dto";

describe("SaveLayoutDto", () => {
  it("stores a screen layout payload", () => {
    const item = new LayoutComponentConfigDto();
    item.id = "profit";
    item.visible = false;
    item.order = 2;

    const dto = new SaveLayoutDto();
    dto.screenKey = "dashboard";
    dto.scopeKey = "default";
    dto.layout = [item];
    dto.meta = { source: "settings" };

    expect(dto.layout).toHaveLength(1);
    expect(dto).toMatchObject({
      screenKey: "dashboard",
      scopeKey: "default",
      meta: { source: "settings" },
    });
  });
});
