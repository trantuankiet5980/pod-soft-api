import { FixSeededPrimaryKeySequences20260605160000 } from "./20260605160000-FixSeededPrimaryKeySequences";

describe("FixSeededPrimaryKeySequences20260605160000", () => {
  it("keeps the migration name stable", () => {
    const migration = new FixSeededPrimaryKeySequences20260605160000();

    expect(migration.name).toBe("FixSeededPrimaryKeySequences20260605160000");
  });

  it("realigns users and roles sequences", async () => {
    const migration = new FixSeededPrimaryKeySequences20260605160000();
    const queryRunner = {
      query: jest.fn().mockResolvedValue(undefined),
    };

    await migration.up(queryRunner as any);

    expect(queryRunner.query).toHaveBeenCalledTimes(2);
    expect(queryRunner.query).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining("pg_get_serial_sequence"),
      ["users", "id"],
    );
    expect(queryRunner.query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("pg_get_serial_sequence"),
      ["roles", "id"],
    );
  });
});
