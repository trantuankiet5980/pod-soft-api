import { mapWithConcurrency } from "./concurrency-limit.util";

describe("mapWithConcurrency", () => {
  it("maps items in input order", async () => {
    const result = await mapWithConcurrency(
      [1, 2, 3],
      2,
      async (item) => item * 2,
    );

    expect(result).toEqual([2, 4, 6]);
  });
});
