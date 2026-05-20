import { SyncCronService } from "./sync-cron.service";

describe("SyncCronService", () => {
  it("can be constructed with sync and config dependencies", () => {
    const service = new SyncCronService({} as never, {} as never);

    expect(service).toBeInstanceOf(SyncCronService);
  });
});
