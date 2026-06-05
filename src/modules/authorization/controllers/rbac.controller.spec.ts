import { RbacController } from "./rbac.controller";

describe("RbacController", () => {
  it("delegates metadata lookup to service", async () => {
    const service = {
      getMetadata: jest.fn().mockResolvedValue({ modules: [] }),
    };
    const controller = new RbacController(service as any);

    await expect(controller.getMetadata()).resolves.toEqual({ modules: [] });
  });

  it("passes audit request metadata when changing resolver mode", async () => {
    const service = {
      setResolverMode: jest.fn().mockResolvedValue({ mode: "dynamic" }),
    };
    const controller = new RbacController(service as any);

    await controller.setResolverMode("dynamic", "test", {
      user: { id: 1 },
      headers: { "user-agent": "jest" },
      ip: "127.0.0.1",
    });

    expect(service.setResolverMode).toHaveBeenCalledWith(
      "dynamic",
      "test",
      expect.objectContaining({ userId: 1 }),
    );
  });

  it("delegates group permission preview to service", async () => {
    const service = {
      previewGroupPermissions: jest.fn().mockResolvedValue({ groupId: 7, permissions: [] }),
    };
    const controller = new RbacController(service as any);

    await expect(controller.previewGroupPermissions(7)).resolves.toEqual({
      groupId: 7,
      permissions: [],
    });
    expect(service.previewGroupPermissions).toHaveBeenCalledWith(7);
  });
});
