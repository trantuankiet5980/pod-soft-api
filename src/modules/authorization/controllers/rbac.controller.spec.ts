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
      setResolverMode: jest.fn().mockResolvedValue({ mode: "dual" }),
    };
    const controller = new RbacController(service as any);

    await controller.setResolverMode("dual", "test", {
      user: { id: 1 },
      headers: { "user-agent": "jest" },
      ip: "127.0.0.1",
    });

    expect(service.setResolverMode).toHaveBeenCalledWith(
      "dual",
      "test",
      expect.objectContaining({ userId: 1 }),
    );
  });
});
