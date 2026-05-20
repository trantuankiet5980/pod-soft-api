import { SyncController } from "./sync.controller";

describe("SyncController", () => {
  it("can be constructed with its service dependency", () => {
    const controller = new SyncController({} as never);

    expect(controller).toBeInstanceOf(SyncController);
  });
});
