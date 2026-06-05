import { NavItemsController } from "./nav-items.controller";
import {
  AUTHENTICATED_ONLY_KEY,
} from "../../common/decorators/authenticated-only.decorator";

describe("NavItemsController", () => {
  it("can be constructed with its service dependency", () => {
    const controller = new NavItemsController({} as never);

    expect(controller).toBeInstanceOf(NavItemsController);
  });

  it("allows authenticated users to read navigation metadata", () => {
    const metadata = Reflect.getMetadata(
      AUTHENTICATED_ONLY_KEY,
      NavItemsController.prototype.findAll,
    );

    expect(metadata).toBe(true);
  });
});
