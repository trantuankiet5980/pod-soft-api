import { ShopifyService } from "./shopify.service";

describe("ShopifyService", () => {
  it("can be constructed with config and retry dependencies", () => {
    const configService = { get: jest.fn() };
    const retryService = { execute: jest.fn() };

    const service = new ShopifyService(
      configService as never,
      retryService as never,
    );

    expect(service).toBeInstanceOf(ShopifyService);
  });
});
