import { SeedWalmartPlatform20260527153000 } from "./20260527153000-SeedWalmartPlatform";

describe("SeedWalmartPlatform20260527153000", () => {
  it("exposes the migration name", () => {
    expect(new SeedWalmartPlatform20260527153000().name).toBe(
      "SeedWalmartPlatform20260527153000",
    );
  });
});
