import { BadRequestException } from "@nestjs/common";
import { LayoutConfigService } from "./layout-config.service";

function createService() {
  const configRepository = {
    findOne: jest.fn(),
    create: jest.fn((value) => value),
    save: jest.fn(async (value) => value),
  };
  const historyRepository = {
    create: jest.fn((value) => value),
    save: jest.fn(async (value) => value),
  };

  return {
    service: new LayoutConfigService(
      configRepository as never,
      historyRepository as never,
    ),
    configRepository,
    historyRepository,
  };
}

describe("LayoutConfigService", () => {
  it("returns an empty override when the user has no saved layout", async () => {
    const { service, configRepository } = createService();
    configRepository.findOne.mockResolvedValue(null);

    await expect(service.getConfig(1, "dashboard")).resolves.toEqual([]);
    expect(configRepository.findOne).toHaveBeenCalledWith({
      where: {
        userId: 1,
        screenKey: "dashboard",
        scopeKey: "default",
        isDeleted: false,
      },
    });
  });

  it("creates a layout override and history snapshot", async () => {
    const { service, configRepository, historyRepository } = createService();
    configRepository.findOne.mockResolvedValue(null);

    await expect(
      service.save(1, {
        screenKey: "dashboard",
        scopeKey: "default",
        layout: [{ id: "revenue", visible: true, order: 0 }],
      }),
    ).resolves.toEqual([{ id: "revenue", visible: true, order: 0 }]);

    expect(historyRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 1,
        screenKey: "dashboard",
        scopeKey: "default",
        changedBy: "user",
      }),
    );
    expect(configRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 1,
        screenKey: "dashboard",
        scopeKey: "default",
      }),
    );
  });

  it("soft deletes an existing layout override on reset", async () => {
    const { service, configRepository } = createService();
    const saved = {
      id: "layout-id",
      userId: 1,
      screenKey: "dashboard",
      scopeKey: "default",
      layout: [{ id: "orders", visible: true, order: 0 }],
      isDeleted: false,
      deletedAt: null,
    };
    configRepository.findOne.mockResolvedValue(saved);

    await expect(service.reset(1, "dashboard")).resolves.toEqual([]);

    expect(configRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        isDeleted: true,
        deletedAt: expect.any(Date),
      }),
    );
  });

  it("rejects an empty screen key", async () => {
    const { service } = createService();

    await expect(service.getConfig(1, " ")).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
