import { AddDynamicRbacSchema20260604103000 } from "./20260604103000-AddDynamicRbacSchema";

describe("AddDynamicRbacSchema20260604103000", () => {
  it("defines reversible migration hooks", () => {
    const migration = new AddDynamicRbacSchema20260604103000();

    expect(migration.name).toBe("AddDynamicRbacSchema20260604103000");
    expect(typeof migration.up).toBe("function");
    expect(typeof migration.down).toBe("function");
  });
});
