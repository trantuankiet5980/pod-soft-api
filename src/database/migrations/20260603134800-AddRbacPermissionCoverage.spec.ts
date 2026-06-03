import { QueryRunner } from "typeorm";
import { STAFF_ROLE_ID } from "../../common/constants/roles.constant";
import { SystemSite } from "../../modules/authorization/entities/permission.entity";
import { AddRbacPermissionCoverage20260603134800 } from "./20260603134800-AddRbacPermissionCoverage";

describe("AddRbacPermissionCoverage20260603134800", () => {
  it("seeds permissions, maps admin permissions, and keeps staff permissions scoped to staff site", async () => {
    const migration = new AddRbacPermissionCoverage20260603134800();
    const queryRunner = {
      query: jest.fn().mockResolvedValue(undefined),
    } as unknown as QueryRunner;

    await migration.up(queryRunner);

    expect(queryRunner.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO "permissions"'),
      expect.any(Array),
    );
    expect(queryRunner.query).toHaveBeenCalledWith(
      expect.stringContaining('DELETE FROM "role_permissions"'),
      [STAFF_ROLE_ID, SystemSite.STAFF],
    );
    expect(queryRunner.query).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO "role_permissions"'),
      [STAFF_ROLE_ID, SystemSite.STAFF],
    );
  });

  it("does not roll back seeded permission data in production", async () => {
    const migration = new AddRbacPermissionCoverage20260603134800();

    await expect(migration.down()).resolves.toBeUndefined();
  });
});
