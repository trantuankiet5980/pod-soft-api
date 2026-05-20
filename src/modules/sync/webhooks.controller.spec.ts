import { WebhooksController } from "./webhooks.controller";

describe("WebhooksController", () => {
  it("can be constructed with sync and config dependencies", () => {
    const controller = new WebhooksController({} as never, {} as never);

    expect(controller).toBeInstanceOf(WebhooksController);
  });
});
