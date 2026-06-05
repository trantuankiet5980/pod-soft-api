import { AddSoftDeleteToDynamicRbacTables20260605103000 } from "./20260605103000-AddSoftDeleteToDynamicRbacTables";

describe("AddSoftDeleteToDynamicRbacTables20260605103000", () => {
  it("defines reversible migration hooks", () => {
    const migration = new AddSoftDeleteToDynamicRbacTables20260605103000();

    expect(migration.name).toBe("AddSoftDeleteToDynamicRbacTables20260605103000");
    expect(typeof migration.up).toBe("function");
    expect(typeof migration.down).toBe("function");
  });
});
