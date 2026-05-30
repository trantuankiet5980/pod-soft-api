import { NavItemsService } from "./nav-items.service";

describe("NavItemsService", () => {
  it("can be constructed with its repository dependency", () => {
    const service = new NavItemsService({} as never, {} as never);

    expect(service).toBeInstanceOf(NavItemsService);
  });
});
