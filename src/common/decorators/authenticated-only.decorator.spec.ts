import { Reflector } from "@nestjs/core";
import {
  AUTHENTICATED_ONLY_KEY,
  AuthenticatedOnly,
} from "./authenticated-only.decorator";

describe("AuthenticatedOnly", () => {
  it("sets authenticated-only metadata on the decorated handler", () => {
    class TestController {
      @AuthenticatedOnly()
      getProfile() {
        return null;
      }
    }

    const reflector = new Reflector();

    expect(
      reflector.get(AUTHENTICATED_ONLY_KEY, TestController.prototype.getProfile),
    ).toBe(true);
  });
});
