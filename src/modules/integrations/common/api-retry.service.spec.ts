import { ApiRetryService } from "./api-retry.service";

describe("ApiRetryService", () => {
  it("returns the handler result", async () => {
    const service = new ApiRetryService();

    await expect(service.execute("unit", async () => "ok")).resolves.toBe("ok");
  });

  it("retries failed attempts before succeeding", async () => {
    const service = new ApiRetryService();
    const handler = jest
      .fn<Promise<string>, []>()
      .mockRejectedValueOnce(new Error("temporary"))
      .mockResolvedValueOnce("ok");

    await expect(
      service.execute("unit", handler, { baseDelayMs: 0 }),
    ).resolves.toBe("ok");
    expect(handler).toHaveBeenCalledTimes(2);
  });
});
