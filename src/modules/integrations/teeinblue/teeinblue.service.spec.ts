import { TeeinblueService } from "./teeinblue.service";

describe("TeeinblueService", () => {
  it("can be constructed with config and retry dependencies", () => {
    const configService = { get: jest.fn() };
    const retryService = { execute: jest.fn() };

    const service = new TeeinblueService(
      configService as never,
      retryService as never,
    );

    expect(service).toBeInstanceOf(TeeinblueService);
  });
});
