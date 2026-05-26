import { LayoutComponentConfigDto } from "./layout-component-config.dto";

describe("LayoutComponentConfigDto", () => {
  it("stores a dashboard component override", () => {
    const dto = new LayoutComponentConfigDto();
    dto.id = "revenue";
    dto.visible = true;
    dto.order = 1;
    dto.config = { span: "half" };

    expect(dto).toMatchObject({
      id: "revenue",
      visible: true,
      order: 1,
      config: { span: "half" },
    });
  });
});
