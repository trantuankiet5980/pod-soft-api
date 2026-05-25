import { NavItemsController } from "./nav-items.controller";

describe("NavItemsController", () => {
  it("can be constructed with its service dependency", () => {
    const controller = new NavItemsController({} as never);

    expect(controller).toBeInstanceOf(NavItemsController);
  });
});
