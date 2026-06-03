import { QueryRunner } from "typeorm";
import { AddSystemLogRequestMetadata20260603135200 } from "./20260603135200-AddSystemLogRequestMetadata";

describe("AddSystemLogRequestMetadata20260603135200", () => {
  it("adds request metadata columns to system logs", async () => {
    const migration = new AddSystemLogRequestMetadata20260603135200();
    const queryRunner = {
      query: jest.fn().mockResolvedValue(undefined),
    } as unknown as QueryRunner;

    await migration.up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledWith(
      expect.stringContaining('"ip_address"'),
    );
    expect(queryRunner.query).toHaveBeenCalledWith(
      expect.stringContaining('"user_agent"'),
    );
  });

  it("drops request metadata columns on rollback", async () => {
    const migration = new AddSystemLogRequestMetadata20260603135200();
    const queryRunner = {
      query: jest.fn().mockResolvedValue(undefined),
    } as unknown as QueryRunner;

    await migration.down(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledWith(
      expect.stringContaining('DROP COLUMN IF EXISTS "user_agent"'),
    );
    expect(queryRunner.query).toHaveBeenCalledWith(
      expect.stringContaining('DROP COLUMN IF EXISTS "ip_address"'),
    );
  });
});
