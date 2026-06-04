import { SystemConfigService } from "./system-config.service";

describe("SystemConfigService", () => {
  it("returns fallback when config is missing", async () => {
    const repo = { find: jest.fn().mockResolvedValue([]) };
    const service = new SystemConfigService(repo as any);

    await expect(service.get("missing", "legacy")).resolves.toBe("legacy");
  });

  it("saves and invalidates config values", async () => {
    const repo = {
      find: jest
        .fn()
        .mockResolvedValue([{ key: "rbac_resolver_mode", value: "legacy" }]),
      save: jest.fn().mockImplementation(async (value) => value),
    };
    const service = new SystemConfigService(repo as any);

    await service.set("rbac_resolver_mode", "dual");

    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({ key: "rbac_resolver_mode", value: "dual" }),
    );
  });
});
