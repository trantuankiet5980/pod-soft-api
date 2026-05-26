import { LayoutConfigController } from "./layout-config.controller";

describe("LayoutConfigController", () => {
  it("delegates get, save, and reset to the service", async () => {
    const service = {
      getConfig: jest.fn().mockResolvedValue([]),
      save: jest.fn().mockResolvedValue([{ id: "revenue", visible: true, order: 0 }]),
      reset: jest.fn().mockResolvedValue([]),
    };
    const controller = new LayoutConfigController(service as never);

    await expect(
      controller.getConfig({ screen: "dashboard", scope: "default" }, 1),
    ).resolves.toEqual([]);
    await expect(
      controller.saveConfig(
        {
          screenKey: "dashboard",
          scopeKey: "default",
          layout: [{ id: "revenue", visible: true, order: 0 }],
        },
        1,
      ),
    ).resolves.toEqual([{ id: "revenue", visible: true, order: 0 }]);
    await expect(
      controller.reset({ screen: "dashboard", scope: "default" }, 1),
    ).resolves.toEqual([]);

    expect(service.getConfig).toHaveBeenCalledWith(1, "dashboard", "default");
    expect(service.save).toHaveBeenCalled();
    expect(service.reset).toHaveBeenCalledWith(1, "dashboard", "default");
  });
});
